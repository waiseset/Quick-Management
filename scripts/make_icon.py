"""生成快捷管理的黑白应用图标（简洁四宫格）。"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src-tauri" / "icons"
SCALE = 4


def render(size: int) -> Image.Image:
    s = size * SCALE
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pad = round(s * 0.055)
    radius = round(s * 0.24)
    d.rounded_rectangle((pad, pad, s - pad, s - pad), radius=radius, fill=(255, 255, 255, 255))
    # 顶部一圈极细高光，保持黑白但不显得死板
    d.rounded_rectangle(
        (pad + s * 0.018, pad + s * 0.018, s - pad - s * 0.018, s - pad - s * 0.018),
        radius=radius - s * 0.015,
        outline=(214, 214, 218, 255),
        width=max(1, round(s * 0.012)),
    )
    cell = round(s * 0.19)
    gap = round(s * 0.085)
    total = cell * 2 + gap
    start = (s - total) // 2
    for row in range(2):
        for col in range(2):
            x = start + col * (cell + gap)
            y = start + row * (cell + gap)
            d.rounded_rectangle((x, y, x + cell, y + cell), radius=round(cell * 0.3), fill=(12, 12, 14, 255))
    return im.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    targets = {
        "32x32.png": 32,
        "128x128.png": 128,
        "128x128@2x.png": 256,
        "icon.png": 256,
        "Square30x30Logo.png": 30,
        "Square44x44Logo.png": 44,
        "Square71x71Logo.png": 71,
        "Square89x89Logo.png": 89,
        "Square107x107Logo.png": 107,
        "Square142x142Logo.png": 142,
        "Square150x150Logo.png": 150,
        "Square284x284Logo.png": 284,
        "Square310x310Logo.png": 310,
        "StoreLogo.png": 50,
    }
    for name, size in targets.items():
        render(size).save(OUT / name)

    big = render(256)
    big.save(OUT / "icon.ico", format="ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print("generated icons:", len(targets) + 1)


if __name__ == "__main__":
    main()
