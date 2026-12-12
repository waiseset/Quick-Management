//! 网页 favicon 抓取：拉取首页 HTML -> 找 <link rel="...icon..."> -> 下载并转成图标 data。
//! 位图转成 PNG base64，SVG 保留矢量。找不到声明时回退到站点根目录的 /favicon.ico。

use std::io::Read;
use std::time::Duration;

use base64::engine::general_purpose::STANDARD;
use base64::Engine as _;
use url::Url;

use crate::model::IconData;

const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const MAX_HTML: usize = 512 * 1024;
const MAX_IMAGE: usize = 4 * 1024 * 1024;
const ICON_MAX: u32 = 256;

fn agent() -> ureq::Agent {
    // 必须显式指定 TLS provider：ureq 的默认值是 Rustls，
    // 而本项目关掉了默认 features、改用 native-tls（走系统 SChannel），
    // 不显式设置运行时会 panic：provider is Rustls but feature is not enabled: rustls
    ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(12)))
        .user_agent(UA)
        .tls_config(
            ureq::tls::TlsConfig::builder()
                .provider(ureq::tls::TlsProvider::NativeTls)
                .build(),
        )
        .build()
        .into()
}

/// 把底层网络错误压成一句中文提示，不把内部的英文报错抛给用户。
/// 只说「图标取不到」，不判断网址本身是否可访问——站点可能只是拦截了抓取请求。
fn friendly_error(url: &str) -> String {
    let host = url.split("://").nth(1).and_then(|rest| rest.split('/').next());
    match host {
        Some(host) => format!("暂时无法获取 {host} 的网站图标"),
        None => "暂时无法获取该网站的图标".to_string(),
    }
}

fn http_get(url: &str, limit: usize) -> Result<(Vec<u8>, String, Option<String>), String> {
    let resp = agent()
        .get(url)
        .header("Accept", "text/html,image/*,*/*")
        .call()
        .map_err(|e| format!("请求 {url} 失败: {e}"))?;
    let headers = resp.headers();
    let mime = headers
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .map(|v| v.split(';').next().unwrap_or("").trim().to_ascii_lowercase());
    let base = headers
        .get("content-location")
        .and_then(|v| v.to_str().ok())
        .map(|v| v.to_string());
    let mut body = Vec::new();
    resp.into_body()
        .into_reader()
        .take(limit as u64)
        .read_to_end(&mut body)
        .map_err(|e| format!("读取响应失败: {e}"))?;
    Ok((body, mime.unwrap_or_default(), base))
}

/// 补全协议：用户可能只输入 example.com
fn normalize(input: &str) -> Result<Url, String> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Err("网址为空".into());
    }
    let with_scheme = if trimmed.contains("://") {
        trimmed.to_string()
    } else {
        format!("https://{trimmed}")
    };
    Url::parse(&with_scheme).map_err(|e| format!("网址格式不正确: {e}"))
}

pub fn fetch(input: &str) -> Result<IconData, String> {
    let page = normalize(input)?;
    let mut page_loaded = false;

    // 1) 解析首页声明的图标
    match http_get(page.as_str(), MAX_HTML) {
        Ok((html, _, _)) => {
            page_loaded = true;
            let text = String::from_utf8_lossy(&html).to_string();
            if let Some(href) = find_icon_href(&text) {
                if let Ok(icon_url) = page.join(href.trim()) {
                    if let Ok((bytes, mime, _)) = http_get(icon_url.as_str(), MAX_IMAGE) {
                        if let Ok(icon) = encode(&bytes, &mime, icon_url.as_str()) {
                            return Ok(icon);
                        }
                    }
                }
            }
        }
        Err(_) => {}
    }

    // 2) 回退到 /favicon.ico
    let fallback = page
        .join("/favicon.ico")
        .map_err(|e| format!("无法构造图标地址: {e}"))?;
    match http_get(fallback.as_str(), MAX_IMAGE) {
        Ok((bytes, mime, _)) => encode(&bytes, &mime, fallback.as_str()),
        // 首页已经能打开，只是没有可用图标或图标被拦截：绝不误报“网址无法访问”
        Err(_) if page_loaded => Err("未找到网站图标".into()),
        Err(_) => Err(friendly_error(page.as_str())),
    }
}

/// 把下载到的字节变成可直接放进 <img src> 的 data URL 内容
fn encode(bytes: &[u8], mime: &str, url: &str) -> Result<IconData, String> {
    if bytes.is_empty() {
        return Err("图标内容为空".into());
    }
    let is_svg = mime.contains("svg") || url.to_ascii_lowercase().ends_with(".svg");
    if is_svg {
        // SVG 交给浏览器渲染，不栅格化
        return Ok(IconData {
            mime: "image/svg+xml".into(),
            data: STANDARD.encode(bytes),
        });
    }
    let img = image::load_from_memory(bytes)
        .map_err(|e| format!("图标格式无法识别（{mime}）: {e}"))?;
    crate::winapi::rgba_to_png_icon(img.to_rgba8(), ICON_MAX)
}

/// 在一个 <link> 标签里取属性值
fn attr(tag: &str, name: &str) -> Option<String> {    let lower = tag.to_ascii_lowercase();
    let mut from = 0usize;
    while let Some(idx) = lower[from..].find(name) {
        let i = from + idx;
        let prev_ok = i == 0 || !lower.as_bytes()[i - 1].is_ascii_alphanumeric();
        let rest = lower[i + name.len()..].trim_start();
        if prev_ok {
            if let Some(after) = rest.strip_prefix('=') {
                let value = after.trim_start();
                let quote = value.chars().next()?;
                if quote == '"' || quote == '\'' {
                    let inner = &value[1..];
                    if let Some(end) = inner.find(quote) {
                        return Some(inner[..end].to_string());
                    }
                }
            }
        }
        from = i + name.len();
    }
    None
}

/// 在 HTML 中找图标地址：优先 apple-touch-icon，其次任意 rel 含 icon 的 link
fn find_icon_href(html: &str) -> Option<String> {
    let lower = html.to_ascii_lowercase();
    let mut best: Option<String> = None;
    let mut pos = 0usize;
    while let Some(idx) = lower[pos..].find("<link") {
        let start = pos + idx;
        let end = match lower[start..].find('>') {
            Some(e) => start + e,
            None => break,
        };
        let tag = &html[start..end];
        let tag_lower = &lower[start..end];
        if tag_lower.contains("icon") {
            if let Some(href) = attr(tag, "href") {
                if tag_lower.contains("apple-touch-icon") {
                    return Some(href);
                }
                if best.is_none() {
                    best = Some(href);
                }
            }
        }
        pos = end + 1;
    }
    best
}

#[cfg(test)]
mod tests {
    /// 需要联网。这条路径正是之前 panic 的地方：
    /// ureq 的 TlsProvider 默认是 Rustls，而项目用的是 native-tls，
    /// 不在 TlsConfig 里显式指定就会 panic（provider is Rustls but feature is not enabled）。
    #[test]
    #[ignore = "需要联网"]
    fn fetches_icon_over_https_without_panicking() {
        match super::fetch("https://github.com") {
            Ok(icon) => {
                assert!(!icon.data.is_empty(), "抓到的图标不应为空");
                assert!(icon.mime.starts_with("image/"));
            }
            // 站点抓不到图标可以接受，但绝不允许 panic
            Err(message) => assert!(!message.is_empty(), "失败时也应给出中文提示"),
        }
    }

    #[test]
    fn rejects_empty_input() {
        assert!(super::fetch("   ").is_err());
    }

    #[test]
    fn friendly_error_does_not_claim_site_is_unreachable() {
        let message = super::friendly_error("https://platform.deepseek.com/usage");
        assert!(message.contains("platform.deepseek.com"));
        assert!(!message.contains("无法访问"));
    }

    #[test]
    fn encodes_svg_without_rasterizing() {
        use base64::Engine as _;
        let svg = br#"<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16"/></svg>"#;
        let icon = super::encode(svg, "image/svg+xml", "https://example.com/icon.svg").unwrap();
        assert_eq!(icon.mime, "image/svg+xml");
        let decoded = base64::engine::general_purpose::STANDARD.decode(icon.data).unwrap();
        assert_eq!(decoded, svg);
    }
}
