[English](README.md) · [简体中文](README.zh-CN.md)

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-mark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-mark.svg">
    <img src="docs/assets/logo-mark.svg" alt="Kiln UI" width="44" height="44">
  </picture>
</p>

# Kiln UI

**为 AI Agent 设计的轻量级后台 UI 组件库，原生适配现代 Web Admin 与 WordPress**（当前版本 `2.2.0`）。

零前端框架依赖，一套纯原生 CSS + JavaScript + SVG 核心（Gzip 后约 **35 KB CSS + 67 KB JS**；可选轻量核 **`kiln-admin-ui/core`** 仅约 **54 KB JS**）同时驱动独立现代管理后台与 WordPress 插件后台；WordPress 仅按需叠加一层轻量适配资源（`kiln-ui-wp.min.*`）。

- **看组件与抄代码**：启动预览后打开 `index.html`（英文默认官网首页）或 `zh/index.html`（简体中文官网首页，含真实可交互后台画布、Agent 协议与 GitHub 入口），也可以打开 `docs.html`（组件画廊，每个组件页右上角点击「HTML」即可在侧栏查看并复制干净代码），或体验 [12 页完整商城后台 Demo（Looma Living，英文版）](docs/templates/dashboard.html)（顶栏一键切换「Modern Admin / WordPress Shell」外壳）。
- **让 AI 极速开发**：直接把 [`AGENTS.md`](AGENTS.md) 交给编码助手（整项目改造 / 新建 / 局部接入 3 套标准派活词见 [`docs/ai/prompts.md`](docs/ai/prompts.md)），一行命令初始化项目资源，交付前由 `node <KILN_DIR>/scripts/audit-plugin.mjs <后台目录> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` 自动拦截越界类名与结构漏写。

## 快速上手

```sh
# 1. 本地预览组件画廊与 12 页商城后台 Demo（默认 http://127.0.0.1:4182/）
npm run preview

# 2. 一行命令将 Kiln UI 初始化到你的新项目（自动拷贝 dist/ 并生成挂载脚手架）
node scripts/init-project.mjs ../my-web-admin --host web --starter
node scripts/init-project.mjs ../my-wp-plugin --host wp --prefix my_shop

# 3. 业务项目交付前运行零违例静态审计（支持自愈建议与候选提示）
node scripts/audit-plugin.mjs ../my-web-admin --host web --assets ../my-web-admin/assets/kiln-ui --strict
node scripts/audit-plugin.mjs ../my-wp-plugin --host wp --assets ../my-wp-plugin/assets/kiln-ui --strict

# 4. 免 Git / 免 npm 账号直跑官方高速直链（附校验：https://kilnui.r-66.cn/cli.sha256）
npx -y https://kilnui.r-66.cn/cli.tgz spec 抽屉
npx -y https://kilnui.r-66.cn/cli.tgz mcp
npx skills add limsoo0923-lab/kiln-ui
# GitHub 备用源：npx github:limsoo0923-lab/kiln-ui mcp

# 5. 重新构建、运行单测与零依赖真机 Chromium 冒烟测试，或打包离线接入包
npm run build && npm test && npm run test:browser
npm run kit
```

## Web 后台与 WordPress 挂载速查

完整生命周期、局部嵌入与排障对照见 [`docs/INTEGRATION.md`](docs/INTEGRATION.md)。

### 1. 现代 Web Admin

拷贝 `dist/` 下的 `css/kiln-ui.min.css`、`js/kiln-ui.min.js`、`icons/` 与 `manifest.json`（保持相对目录）：

```html
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
```

- **从零搭建独立后台**：`body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]`（自带折叠侧栏与移动抽屉，详见 [`docs/SPEC.md`](docs/SPEC.md#app-shell)）。
- **ESM / 打包器按需导入**：`import KilnUI, { toast, modal } from 'kiln-admin-ui'`（完整版约 67 KB JS gz，SSR 安全）或 `import KilnUI, { toast, modal } from 'kiln-admin-ui/core'`（轻量核约 54 KB JS gz，剔除 `aiStage`/`aiStream`/`watermark`/`countUp`）。
- **接入已有后台框架**：保留原有导航，仅在业务内容区包裹 `<div class="kiln-admin"><div class="kiln-shell">…</div></div>`。

### 2. WordPress 插件后台

使用 `init-project.mjs --host wp` 生成的 `KilnAssets.php`（或改写 [`docs/wp-helper.php`](docs/wp-helper.php) 命名空间），仅在目标插件页面 `$hook_suffix` 按顺序入队：

1. 样式：`kiln-ui.min.css` → `kiln-ui-wp.min.css`
2. 脚本：`kiln-ui-wp.min.js` → `kiln-ui.min.js` → 业务脚本
3. 容器：整页使用 `<div class="wrap kiln-admin"><div class="kiln-shell">…</div></div>`；元框与分类字段使用 `<div class="kiln-admin kiln-admin--embedded">…</div>`。

### 3. 自定义品牌主色

```css
.my-console.kiln-admin {
  --kiln-primary: #3b5bdb;
  --kiln-primary-hover: #2f4cc4;
  --kiln-primary-active: #2640ab;
  --kiln-primary-soft: rgba(59, 91, 219, 0.08);
  --kiln-primary-border: rgba(59, 91, 219, 0.24);
}
```

## 核心 JavaScript API

完整 DOM 结构、152 个 UI 图标 + 8 个品牌图标白名单与事件签名见 [`docs/SPEC.md`](docs/SPEC.md)。

| 接口 | 说明 |
| --- | --- |
| `KilnUI.init(root = document)` / `destroy(root)` | 幂等初始化容器内交互控件 / 局部替换 DOM 前释放浮层与观察器 |
| `KilnUI.configure({ spriteUrl, toastPosition, i18n })` | 配置自定义 SVG 路径、轻提示位置（`'top'` / `'bottom-right'`）或文案 |
| `KilnUI.syncTheme(sourceEl)` | 运行时动态换肤后将主色变量同步至 `.kiln-portal` 浮层 |
| `KilnUI.toast.show(options)` / `update` / `dismiss` / `clear` | 全局轻提示与异步加载态原位更新 |
| `KilnUI.modal.open(id, trigger)` / `requestClose()` / `close()` | 居中弹窗打开、带未保存拦截的请求关闭与强制关闭 |
| `KilnUI.drawer.open(id, trigger)` / `requestClose()` / `close()` | 侧滑详情与筛选抽屉（380 / 540 / 640px）控制 |
| `KilnUI.confirm(options, trigger)` / `prompt(options, trigger)` | 返回 `Promise` 的异步确认框（支持高危校验码）与单字段输入弹窗 |
| `KilnUI.copy(text, options)` | 剪贴板复制与自动轻提示反馈 |
| `KilnUI.forms.markClean(form)` / `isDirty(form)` | 配合 `form[data-kiln-unsaved-guard]` 管理未保存脏状态 |

## 跨模型盲考成绩单 (v2.2.0)

基于 3 道标准考题（`web-orders`、`react-coupons`、`wp-sync`）的单轮隔离沙箱盲考：仅读 `AGENTS.md` 与 `kiln-ui` CLI，首轮报告原样锁盘，最终经独立裁判复跑并在真机 Chromium 上验货 `web-orders`。样本规模有限，仅作工具链与真实失败模式核验，不作榜单排行。完整协议、逐题明细与发现见 [`docs/ai/eval-report.md`](docs/ai/eval-report.md)。

| 厂商 / 型号 | 首轮双过 | 平均自愈 | 最终双门禁 | 真机 Chromium (`web-orders`) |
| --- | --- | --- | --- | --- |
| Anthropic `Claude Sonnet 5.5 (High)` | `1/3` (`33.3%`) | `0.67` | `3/3` (`static-pass`, `100/100`) | 通过（`0` JS 错、`0` 业务 404、无溢出） |
| Google `Gemini Helium (High)` | `3/3` (`100%`) | `0.33` | `3/3` (`static-pass`, `100/100`) | 通过（`0` JS 错、`0` 业务 404、无溢出） |
| OpenAI `gpt-6.2-sol` (`codex-cli 0.177.4`, `ultra`) | `2/3` (`66.7%`) | `0.33` | `3/3` (`static-pass`, `100/100`) | 通过（`0` JS 错、`0` 业务 404、无溢出） |

合计：首轮双过 **`6/9` (`66.7%`)**，平均自愈 **`0.44`** 轮（均未使用 `--fix`），独立复跑 **`9/9`** 全过，最终产物 **`0`** 个臆造 `kiln-*` CSS 类（Codex 总计消耗 `126,313` tokens）。报告如实记录了发现的规则误报（TS 接口 `confirm(...)` 触发 `native-dialog`）、审计盲区（JS 对象字面量里的 `kiln-status--primary`）及 WP 题未查 `spec` 时的惯性幻觉（`.kiln-switch__track`、`.kiln-help`）。

## 目录结构

```text
kiln-ui/
├── AGENTS.md                 # AI 编码助手唯一总入口（一键初始化、双端规范、十大铁律与 12 页样板映射）
├── llms.txt                  # 遵循 llmstxt.org 的 AI 发现索引页（随官网发布至 /llms.txt）
├── bin/kiln-ui.mjs           # 统一 CLI 入口（check / init / spec / audit / mcp）
├── skills/kiln-ui/SKILL.md   # 标准 Agent Skill（兼容 Claude Code / Cursor / Codex / Antigravity）
├── index.html                # 英文默认官网首页（实时主题工坊、Web 与 WordPress 对照、AI 接入与 GitHub 入口）
├── zh/index.html             # 简体中文官网首页
├── docs.html                 # 组件视觉目录站（点击组件页右上角「HTML」在侧栏查看并复制标记）
├── dist/                     # 静态运行产物（核心 CSS/JS、WP 轻量适配层、SVG 图标集与 manifest.json）
├── docs/
│   ├── ai/                   # AI 选型表 registry.md、机器白名单 public.json、提示词 prompts.md 与审计规则
│   ├── assets/               # 品牌矢量 Logo 与自适应 Favicon（不进入 dist/ 核心产物）
│   ├── templates/            # 12 页全模块联动商城后台 Demo（Looma Living 英文版，支持现代 / WP 外壳切换）
│   ├── SPEC.md               # 全组件 HTML/JS 字典（顶部含行号切片导航目录）
│   ├── INTEGRATION.md        # 现代 Web Admin 与 WordPress 挂载与动态生命周期指南
│   ├── wp-helper.php         # WordPress 资源完整性校验与按页入队 PHP 助手
└── scripts/
    ├── init-project.mjs      # 新项目一键拷贝 dist/ 与生成挂载代码脚手架
    ├── audit-plugin.mjs      # 业务项目零违例静态审计器（含自愈修复建议与模糊候选）
    ├── spec-lookup.mjs       # 面向 AI 的中英文按需 SPEC.md 切片检索
    ├── mcp-server.mjs        # 零依赖本地 stdio MCP 服务
    ├── build.mjs             # 零依赖打包与压缩脚本
    └── pack-ai.mjs           # 自包含离线接入包生成脚本
```
