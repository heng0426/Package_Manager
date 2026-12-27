# Package Manager（软件仓库管理工具）

> 当前版本：**V1.3.0**

一款面向 **Windows 重装系统快速部署** 场景的现代化本地安装包管理工具，基于 **Tauri 2（Rust + React / TypeScript）** 构建，内置 **HeroUI 精密控制台** 与 **液态玻璃（经典版）** 双界面风格并支持在设置中一键切换。编译后为约 **5–7 MB 绿色便携单文件 `.exe`**，可直接放进本地软件仓库目录中，重装 Windows 10/11 后双击零依赖运行。

---

## 核心特性

- **真实目录即分类**：自动扫描仓库下的分类子目录（如 `01_系统工具` ~ `09_其他`），支持 `.exe` / `.msi` / `.msix` / `.zip` / `.rar` / `.7z` / `.reg`，自动忽略清单与杂项配置文件，外部文件变动实时自动刷新。
- **批量队列与同时启动**：
  - 默认**队列顺序安装**：基于 Win32 `ShellExecuteExW` 兼容 UAC 提权并等待上一个安装包退出后自动拉起下一个，支持暂停、继续、跳过当前与终止。
  - 支持一键切换**全部同时打开**。
  - 支持按单个软件配置可选**静默安装参数**（如 `/S`、`/VERYSILENT`、`/qn`）与管理员运行。
- **便携压缩包一键解压**：压缩包既可调用系统默认程序打开，也支持一键解压到指定绿色软件目录（如 `D:\Portable\<软件名>`，原生处理中文文件名并自动去除多余单层嵌套目录），解压后自动打开目录。
- **装机方案 & 随盘便携配置**：支持自定义有序装机方案（如「重装必装」「开发环境」），支持拖拽调整安装顺序、一键部署并自动跳过已安装软件。所有配置以相对路径保存在 `<仓库>\.pkgmanager\config.json`，重装系统清空 C 盘或更换盘符后配置零丢失。
- **Windows 已安装识别 & 重复包清理**：
  - 自动读取 Windows 卸载注册表标记当前系统已装/未装状态，并在每项安装完成后自动复检。
  - 自动识别同名与跨中英文多版本重复包，在「重复检测」视图中推荐保留最新包并支持一键移入回收站。
- **双界面主题与原生桌面体验**：
  - 默认采用基于 HeroUI v3（`DESIGN.md` Precision Console UI）全新设计的精密控制台界面：固定 `216px` 侧栏与仓库覆盖率遥测 Dock、顶栏状态筛选页签、主列表 + 右侧内联检视面板（静默参数/管理员/解压策略免弹窗即改即存）、独立安装队列工作台、重复包一键清理审计与全页应用设置。
  - 完整保留原版液态玻璃（经典版）主题，支持在设置中一键切换，并支持浅色/深色自动跟随系统、拖拽文件导入分类、移动分类、重命名、定位资源管理器以及安全移入 Windows 回收站。

---

## 快速使用

### 方式一：直接下载便携版（推荐）

1. 从 [Releases](https://github.com/heng0426/Package_Manager/releases) 下载 `package-manager.exe`（V1.3.0）。
2. 将其直接放入你的本地软件仓库根目录（例如 `E:\软件仓库\`），双击运行即可自动识别当前仓库目录。
   - 若放在其他位置，程序也会自动尝试打开 `E:\软件仓库`，或在「设置」中手动切换仓库目录。

### 方式二：本地开发与构建

#### 环境要求

- Node.js 20+
- Rust `stable` 工具链（`>= 1.94`）+ MSVC Build Tools（Windows 10/11）
- Microsoft Edge WebView2 Runtime（Windows 10/11 系统自带）

#### 常用命令

```powershell
# 安装前端依赖
npm.cmd install

# 启动本地开发模式
npm.cmd run tauri:dev

# 运行 Rust 后端测试
cargo +stable test --manifest-path src-tauri\Cargo.toml

# 构建便携单文件 Release（产物位于 D:\Develop\Build\cargo-target\Package_Manager\release\package-manager.exe）
npm.cmd run tauri:build
```

> 本项目通过 [.cargo/config.toml](./.cargo/config.toml) 将 Rust 编译产物隔离至 `D:\Develop\Build\cargo-target\Package_Manager\`，`scripts/run-tauri.mjs` 会自动使用 `stable` 工具链，不影响本机其他 Rust 项目配置。

---

## 目录结构

```text
Package_Manager/
├─ .cargo/               # Rust 编译产物隔离配置
├─ src/                  # React 19 + TypeScript + Tailwind v4 + Motion 前端界面
├─ src-tauri/            # Tauri 2 + Rust 后端（扫描、注册表识别、图标提取、队列安装、解压、文件操作）
├─ scripts/              # Tauri 构建隔离脚本
└─ package.json
```

---

## License

[MIT](./LICENSE)
