# 快捷管理 3.4.10

Windows 桌面端的本地快捷方式管理器：把常用的**应用**、**网址**和**文件**分门别类收进一个窗口，  
单击看描述、双击直接打开。所有数据都存在本地 JSON 里，不联网也能用。

界面严格按 `参考文档.xlsx` 的页面结构实现（主页面 / 提醒页 / 数据管理页 / 详情页），  
左上角标题、右上角窗口按钮、A 列分类栏、椭圆二级分类、条目网格的位置均与文档一致。

## 技术栈

| 层  | 选型                                                                          |
| -- | --------------------------------------------------------------------------- |
| 外壳 | Tauri 2（`decorations: false` 自绘标题栏，NSIS 打包）                                 |
| 前端 | React 19 + TypeScript + Vite                                                |
| 后端 | Rust：系统调用、本地文件读写、图标处理、密码哈希                                                  |
| 存储 | 单个 JSON 文件 `%APPDATA%\com.waiseset.quickmanage\data.json`（便携版在程序旁的 `data\`） |

## 主题

左上角「快捷管理 → 主题」可切换 12 套外观，弹窗左侧一竖列浅色、右侧一竖列深色；选择后写入 `settings.theme`，重启和导出/导入都会保留：

- **浅色**：晨雾、暖杏、青芽、墨韵、星云、纸白、霜灰
- **深色**：夜深、霓虹、炭墨、玄灰、苔影

所有主题共用同一套布局、拖拽、右键菜单和数据交互，主题只覆盖 CSS 变量。新增的「苔影」采用深色石墨底与灰绿色 `#727B6E` 强调色。

- **命令面板（Ctrl+K）**：参考 DawnUI 的 Command Search，可直接搜索并打开条目，或切换到全部 / 收藏 / 主题 / 提醒 / 隐藏元素 / 数据管理 / 关于。
- **筛选计数**：主视图头部提供「全部 / 收藏」两枚计数筛选，数据与侧栏保持一致，点击直接切换集合。
- **收藏反馈**：收藏星使用 DawnUI 风格的弹入动画，所有主题下统一适配。
- **柔和黑白**：3.4.4 起筛选计数、标题小标、新建分类按钮等强调色统一为灰白/灰黑；卡片背景和选中侧栏项降低纯白/纯黑对比度。
- **筛选胶囊修复**：3.4.5 补齐子分类「全部」等激活胶囊的 `--active-bg` 中性灰覆盖，浅色主题为浅灰底，深色主题为深灰底，不再残留蓝色底。
- **主题整理**：3.4.6 移除「AI 对话」主题，主题按浅色 / 深色两大类重新整理并改名；新增深色「苔影」主题（`#727B6E` 灰绿色强调）。
- **主题弹窗布局**：3.4.7 主题选择改为左侧一竖列浅色主题、右侧一竖列深色主题，卡片尺寸压缩，一屏内可选完。
- **白底黑图标**：应用图标为白底黑色 2×2 圆角格；标题栏品牌标志按主题反转（浅色白底黑图案，深色黑底白图案）；条目图标不再带底板；选中的侧栏项也按主题反差（浅色黑底白字，深色白底黑字）。
- 参考 DawnUI 的模式与配色，见 `THIRD_PARTY_NOTICES.md`。

## 目录结构

```
.
├─ index.html / package.json / tsconfig.json / vite.config.ts
├─ src/                        前端
│  ├─ main.tsx / App.tsx       挂载、整体骨架、拖入文件处理、Esc 返回
│  ├─ styles.css               设计令牌 + 12 套主题（7 套浅色 + 5 套深色）
│  ├─ types.ts                 与 Rust 侧一一对应的数据结构
│  ├─ api.ts                   全部 Tauri 命令的封装（含浏览器降级）
│  ├─ store.tsx                全局状态 reducer + 防抖自动保存 + 空子分类清理
│  ├─ ui.tsx                   全局弹窗宿主（输入 / 确认 / 选择）
│  ├─ drag.ts                  指针事件实现的排序拖拽
│  ├─ util.ts / demo.ts        常量与工具函数 / 浏览器预览用演示数据
│  └─ components/
│     ├─ TitleBar.tsx          左上角菜单 + 描述区 + 搜索框 + 窗口按钮 + 命令面板入口
│     ├─ CommandPalette.tsx    DawnUI 风格命令面板（Ctrl+K：命令与条目搜索）
│     ├─ ContentHeader.tsx     主视图标题与「全部 / 收藏」筛选计数
│     ├─ ThemeDialog.tsx       主题选择（浅色 / 深色 + 6 套模板 + 2 套 Unslop + 2 套平台）
│     ├─ Sidebar.tsx           A 列：收藏夹 / 全部 / 一级分类
│     ├─ SubCategoryBar.tsx    椭圆二级分类（自动换行、只显示当前一级分类的）
│     ├─ ItemGrid.tsx          条目网格（单击 / 双击 / 右键 / 拖拽 / 多选）
│     ├─ ItemEditor.tsx        条目编辑（类型 / 图标 / 分类）与「更改图标」
│     ├─ AddToDialog.tsx       「添加到…」：复制一份到指定分类
│     ├─ ContextMenu.tsx       全局右键菜单（支持分隔线）
│     ├─ Modal.tsx             弹窗基座（Esc 关闭 / Enter 确定 / Shift+Enter 换行）
│     ├─ VaultView.tsx         隐藏的元素：设置 / 解锁 / 管理
│     ├─ PatternLock.tsx       3×3 图案锁
│     ├─ NumberPad.tsx         手机锁屏样式的数字键盘
│     └─ ReminderView.tsx / DataView.tsx / AboutView.tsx
├─ Github/                     要上传到仓库的内容（源码副本 + 发布物 + Pages）
└─ src-tauri/                  Rust 后端
   ├─ tauri.conf.json / capabilities/default.json
   ├─ icons/                   应用图标（含多尺寸 icon.ico）
   └─ src/
      ├─ main.rs / lib.rs      入口、命令注册、窗口拖放事件
      ├─ model.rs              数据结构（含旧数据兼容）
      ├─ storage.rs            JSON 读写、导入导出、便携模式判定
      ├─ shortcut.rs           .lnk / .url 解析
      ├─ winapi.rs             ShellExecuteW / explorer /select / 系统图标提取与裁边
      ├─ favicon.rs            抓取网页图标
      └─ commands.rs           暴露给前端的命令
```

## 运行与打包

> **重要**：这台机器的系统 npm（`D:\app\nodejs`）是坏的 —— `npm` 会抛  
> `Class extends value undefined is not a constructor or null`。原因是 npm 自带的  
> `minipass-flush` 目录下残留了旧版 `minipass@3.3.6`（它需要 `^7`），  
> 而当前用户对 `D:\app\nodejs` 只有读取权限，改不动。
>
> 所以下面的命令都**直接调用 node 执行 Vite / Tauri CLI**，不经过 npm。  
> 想彻底修好 npm，见文末「修复系统 npm」。

### 1. 安装依赖（只需一次）

```powershell
# 用 Node 自带的 corepack 拉一个干净的 npm 来装依赖
node "D:\app\nodejs\node_modules\corepack\dist\corepack.js" npm install
```

### 2. 开发模式（热更新）

```powershell
# 终端 A：前端 dev server（1420 端口）
node .\node_modules\vite\bin\vite.js dev

# 终端 B：启动 Tauri 窗口（会自动连上 1420）
node .\node_modules\@tauri-apps\cli\tauri.js dev
```

只想看界面（不进 Tauri、不读本地数据）时，可以在浏览器里打开  
`http://localhost:1420/?demo=1`，会用内置演示数据渲染完整界面。

### 3. 打包成 .exe

```powershell
node .\node_modules\@tauri-apps\cli\tauri.js build
```

产物位置：

- 安装包：`src-tauri\target\release\bundle\nsis\快捷管理_3.3.1_x64-setup.exe`
- 免安装可执行文件：`src-tauri\target\release\quick-manage.exe`

**自制便携版**：把 `quick-manage.exe` 与一个 `portable.txt` 放进同一个目录即可 ——  
程序检测到该标记后会把数据写到旁边的 `data\` 里，不再使用 `%APPDATA%`。

### 关于 Cargo 镜像

仓库里有**两份** `.cargo/config.toml`（根目录与 `src-tauri/`，内容相同），把 crates.io 指向  
[rsproxy](https://rsproxy.cn) 稀疏镜像：本机直连 crates.io 索引单次请求要 5–11 秒，  
换镜像后约 200 ms。如果所在网络访问官方源正常，删掉这两个文件即可回到 crates.io。

### 打包相关的两个小设定

- `productName` 是中文「快捷管理」，而 `mainBinaryName` 保持 ASCII 的 `quick-manage`：  
  这样安装包与快捷方式显示中文名，同时不依赖 cargo 处理非 ASCII 的二进制名。
- `beforeDevCommand` / `beforeBuildCommand` 直接调 `node ./node_modules/vite/bin/vite.js`，  
  而不是 `npm run dev` —— 原因见上面那段 npm 损坏说明。
- **版本号**：`tauri.conf.json` / `Cargo.toml` 必须是三段式 semver（Tauri 会校验，  
  写 `3.3.1` 会直接构建失败），所以构建产物默认是 `快捷管理_3.3.1_x64-setup.exe`；  
  **发布物与 tag 里的版本号统一用 X.X（补丁版用 X.X.Y）**（`快捷管理_3.3.1_x64-setup.exe`、`快捷管理-便携版-3.3.1.zip`），  
  界面上显示的是 `3.3.1`（`util.ts` 的 `APP_VERSION`）。

## 数据与导入导出

数据只有一个 JSON 文件，图标以 base64 内嵌：

```jsonc
{
  "version": 1,
  "categories": [                      // 分类结构 + 排序
    { "id": "...", "name": "开发工具", "order": 0,
      "subcategories": [ { "id": "...", "name": "编辑器", "order": 0 } ] }
  ],
  "items": [                           // 条目
    {
      "id": "...", "name": "VS Code", "description": "……",
      "kind": "app",                   // app | url | file
      "target": "C:\\...\\Code.exe",   // 应用的路径 / 网址 / 文件路径
      "categoryId": "...",
      "subcategoryIds": ["..."],       // 可同时属于多个二级分类
      "favorite": true,
      "hidden": false,                 // 隐藏后只出现在「隐藏的元素」
      "icon": { "mime": "image/png", "data": "<base64>" },
      "order": 0, "createdAt": 1700000000000
    }
  ],
  "settings": {
    "theme": "light",                  // light | dark
    "permanentlyIgnored": ["..."],     // 路径检查里永久忽略的条目 id
    "vault": null                      // 隐藏区密码：{ kind, hash, salt }，只存哈希
  }
}
```

- 旧数据能直接读：早期版本一个条目只有一个 `subcategoryId`（字符串），  
  加载时会自动归一成 `subcategoryIds` 数组。
- 「备份 → 导出」「恢复 → 导入」都会自动弹出系统文件对话框，导出的就是上面这份 JSON。
- 「清空 → 清空所有数据」会删除全部分类、子分类、条目、忽略记录**以及隐藏区密码**，执行前有二次确认。
- 所有会用到本地文件/目录的操作（选 exe、选文件、选图片、导入、导出）都走系统原生对话框。
- 数据文件损坏时不会被静默覆盖，而是留档为 `data.corrupt-<时间戳>.json`。

## 功能对照

| 功能                                  | 实现位置                                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| 单击显示描述、双击打开、点空白取消选中                 | `ItemCard.tsx`、`TitleBar.tsx`（主视图与隐藏页共用同一张卡片）                                     |
| 三种条目：应用 / 网址 / 文件                   | `ItemEditor.tsx`、`model.rs` 的 `ItemKind`                                            |
| 收藏夹只显示已收藏、右上角小星星                    | `store.tsx` 的 `visibleItems` / `ItemGrid.tsx`                                       |
| 多选：Ctrl+左键切换、Shift+左键范围             | `store.tsx` 的 `selectItem`、`ItemGrid.tsx`                                           |
| 左上角菜单：提醒 / 隐藏的元素 / 数据管理 / 主题 / 关于 | `TitleBar.tsx`、`ThemeDialog.tsx`                                                                      |
| 搜索名称或描述（跨分类，`Ctrl+F` 聚焦）                        | `TitleBar.tsx`、`store.tsx`                                                          |
| 二级分类只属于其一级分类，空的不显示、重启清理              | `App.tsx`、`SubCategoryBar.tsx`、`store.tsx`                                          |
| 「全部」「收藏夹」不显示二级分类，胶囊不跨分类合并（按 id 筛选）                 | `SubCategoryBar.tsx`                                                                |
| 右键菜单（仿 Windows 顺序，含分隔线）             | `ItemCard.tsx`                                                                      |
| 「添加到…」复制一份到指定分类（可多选二级分类）            | `AddToDialog.tsx`                                                                   |
| 「重命名」只改名、「属性」改全部                    | `ItemCard.tsx`、`ItemEditor.tsx`                                                     |
| 隐藏元素 + 密码保护（图案 / 数字 / 混合）           | `VaultView.tsx`、`PatternLock.tsx`、`NumberPad.tsx`（解锁后与主视图一致）                     |
| 添加重名条目时弹窗对比（可显示详情）                | `addItem.tsx`、`NameConflictDialog.tsx`                                             |
| 隐藏页 / 收藏夹就地添加（右键、拖入、粘贴）            | `VaultView.tsx`、`ItemCard.tsx`、`App.tsx`                                           |
| 数字键盘为手机锁屏样式                         | `NumberPad.tsx`                                                                     |
| 拖入文件添加条目、.lnk 定位真实目标、.url 转网址       | `App.tsx`、`shortcut.rs`                                                             |
| 拖拽排序（条目 / 分类 / 子分类，指针事件实现）          | `drag.ts`                                                                           |
| 系统调用                                | `winapi.rs`（ShellExecuteW、`explorer /select`、`IShellItemImageFactory`）、`favicon.rs` |
| 图标透明留白自动裁剪                          | `winapi.rs` 的 `trim_transparent`                                                    |
| Esc 返回主视图、Enter 确定、Shift+Enter 换行   | `App.tsx`、`Modal.tsx`                                                               |
| 数据管理：导出 / 导入 / 清空所有数据               | `DataView.tsx`                                                                      |
| 路径检查（本次忽略 / 永久忽略）                   | `ReminderView.tsx` → `check_paths`                                                  |
| 10 套主题（浅色/深色 + 6 套模板 + 2 套 Unslop）与持久化        | `styles.css` 主题变量、`ThemeDialog.tsx`、`store.tsx` + `settings.theme`                                                      |
| 内容区滚动条、窗口最小尺寸                       | `styles.css`、`tauri.conf.json`（最小 900×600）                                          |
| 版本号与项目主页                            | `util.ts` 的 `APP_VERSION` / `PROJECT_URL`                                           |

## 修复系统 npm（可选，需要管理员）

```powershell
# 管理员身份打开 PowerShell 后执行：清掉三处残留的旧版 minipass
foreach ($p in @("minipass-flush","minipass-pipeline","minipass-sized")) {
  Remove-Item -Recurse -Force "D:\app\nodejs\node_modules\npm\node_modules\$p\node_modules\minipass"
}
npm --version   # 正常应输出 11.x
```

修好后即可改用常规命令：`npm install`、`npm run dev`、`npm run tauri build`。

## 已知限制

- 路径检查只针对「应用」与「文件」条目，网址条目不做连通性检查。
- 网页图标取的是站点声明的图标（优先 apple-touch-icon），少数只提供 SVG 的站点会直接保存 SVG。
- 浏览器预览模式（`?demo=1`）下无法读写本地文件、提取图标与校验密码。
- 隐藏区密码只保存哈希与随机盐，**忘记后无法找回**，只能删数据文件重来。
- 从资源管理器拖入文件依赖 Tauri 的系统拖放（`dragDropEnabled: true`），  
  因此排序拖拽是自实现的指针事件版本，而非 HTML5 drag & drop。

- **3.4.10 关闭确认窗**：关闭主窗口的确认弹窗改为横向两选项（左：最小化到系统托盘，右：关闭应用），支持「不再提示」，配色跟随当前主题。
- **3.4.9 设置中心与托盘**：左上角菜单原来的提醒/数据管理/主题/命令面板合并进「设置」弹窗，顶部保留「命令面板 Ctrl+K」；关闭主窗口时会弹出选择「彻底关闭 / 隐藏到托盘」，可勾选不再询问，并可在设置中修改；系统托盘支持显示主窗口与退出。
- **3.4.8 性能优化**：图标地址缓存、卡片懒加载与记忆化、侧栏/筛选统计缓存、读取后不再立即重复保存、存储读写改为后台阻塞任务；功能和主题外观保持不变。
