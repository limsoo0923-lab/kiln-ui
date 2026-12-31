<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-mark-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-mark.svg">
  <img src="docs/assets/logo-mark.svg" alt="Kiln UI" width="56" height="56">
</picture>

# Kiln UI

**为 AI Agent 设计的轻量级后台 UI 组件库，原生适配现代 Web Admin 与 WordPress。**

<sub>`v2.4.5` &nbsp;·&nbsp; 49 KB CSS + 68 KB JS (gzip) &nbsp;·&nbsp; 44 + 58 KB 轻量核 &nbsp;·&nbsp; 零运行时依赖 &nbsp;·&nbsp; [MIT License](LICENSE)</sub>

<br>

[官网首页](https://kilnui.r-66.cn/zh/) &nbsp;·&nbsp; [组件画廊](https://kilnui.r-66.cn/zh/docs.html) &nbsp;·&nbsp; [12 页商城后台 Demo](https://kilnui.r-66.cn/docs/templates/dashboard.html) &nbsp;·&nbsp; [`AGENTS.md`](AGENTS.md) &nbsp;·&nbsp; [English](README.md)

</div>

---

一套纯原生 CSS、JavaScript 与 SVG 核心，同时驱动独立现代后台与 WordPress 插件页面；WordPress 仅在需要时按页叠加一层轻量适配资源（`kiln-ui-wp.min.*`）。

## 核心特性

| 维度 | 说明 |
| --- | --- |
| **轻量核心** | Gzip 后约 49 KB CSS + 68 KB JS（开发期 `esbuild` 真压缩，运行时零依赖）；配套轻量核 `kiln-admin-ui/core` + `core.css` 约 44 KB CSS + 58 KB JS（总计 ~102 KB gz，SSR 安全）。 |
| **双宿主原生** | 覆盖独立 Web 后台、现有框架嵌入（React / Vue / Svelte）与 WordPress 插件后台。 |
| **AI 原生协议** | 唯一总入口 [`AGENTS.md`](AGENTS.md)，配套按需 `spec` / `template` 查询 CLI、Agent Skill 与零依赖本地 MCP 服务。 |
| **交付双门禁** | `audit --strict` 拦截臆造类名与结构漏写；`verify --strict` 校验运行时契约与加载顺序。 |

## 适用边界与明确不做

- **产品定位**：克制、浅色基线、系统字体、零运行时依赖的通用后台与 WordPress 插件 UI；构建产物可直接静态拷贝进业务仓自持，无外部依赖链锁定。
- **明确不做**：不内置暗色模式 token 体系、不自带 Web 字体，也不做强风格化的消费级或营销页视觉。
- **框架集成方式**：刻意不提供 React / Vue / Svelte 组件封装，统一通过原生 DOM 与 `KilnUI.init()` / `destroy()` 接入单一核心（参考 `docs/examples/`）。
- **图表与富文本**：仅内置轻量 CSS 进度与条形原语；复杂图表（如 ECharts / Chart.js）或富文本编辑器按 [`docs/ai/feedback.md`](docs/ai/feedback.md) 规范挂入 `.kiln-card`。

---

## 快速上手

### A. 交给 AI Agent 接入

直接将 [`AGENTS.md`](AGENTS.md) 交给编码助手（新建、改造、局部接入 3 套标准派活词见 [`docs/ai/prompts.md`](docs/ai/prompts.md)）。免 Git、免 npm 账号即可直跑官方 CLI：

```sh
# 官方高速直链（校验：https://kilnui.r-66.cn/cli.sha256）
npx -y https://kilnui.r-66.cn/cli.tgz spec 抽屉
npx -y https://kilnui.r-66.cn/cli.tgz mcp
npx skills add limsoo0923-lab/kiln-ui

# GitHub 备用源
npx github:limsoo0923-lab/kiln-ui mcp
```

> [!TIP]
> 交付前同时运行 `audit --strict` 与 `verify --strict`，可提前拦截臆造的 `.kiln-*` 类名、缺失的组件结构与 WordPress 资源加载顺序错误。

### B. 在项目中一键初始化

```sh
# 自动拷贝 dist/ 资源并生成宿主脚手架
node scripts/init-project.mjs ../my-web-admin --host web --starter
node scripts/init-project.mjs ../my-wp-plugin --host wp --prefix my_shop

# 交付前严格审计（统一命令：kiln-ui check / init / spec / template / audit / verify / mcp）
node scripts/audit-plugin.mjs ../my-web-admin --host web --assets ../my-web-admin/assets/kiln-ui --strict
node scripts/audit-plugin.mjs ../my-wp-plugin --host wp --assets ../my-wp-plugin/assets/kiln-ui --strict
```

---

## 双宿主挂载速查

完整生命周期、局部嵌入与排障对照见 [`docs/INTEGRATION.md`](docs/INTEGRATION.md)。

| 宿主场景 | 静态资源 | 根容器 | 加载顺序 |
| --- | --- | --- | --- |
| **现代 Web Admin** | `kiln-ui.min.css`、`kiln-ui.min.js`、`icons/`、`manifest.json` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | 常规顺序（或嵌入 `.kiln-admin > .kiln-shell`） |
| **WordPress 后台** | 核心 + `kiln-ui-wp.min.*`，通过 [`docs/wp-helper.php`](docs/wp-helper.php) 入队 | `<div class="wrap kiln-admin"><div class="kiln-shell">…</div></div>` | CSS：核心 → wp &nbsp;·&nbsp; JS：wp → 核心 → 插件 |

```html
<!-- 现代 Web Admin（保留 icons/ 与 manifest.json 的相对目录结构） -->
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
```

- **ESM / 打包器导入**：通过版本化归档包安装 `npm i https://kilnui.r-66.cn/releases/kiln-admin-ui-2.4.5.tgz`（请勿安装 npm 上无关的第三方同名旧包 `kiln-ui`），随后 `import KilnUI, { toast, modal } from 'kiln-admin-ui'`（完整版约 68 KB JS gz）或 `'kiln-admin-ui/core'` + `'kiln-admin-ui/core.css'`（约 58 KB JS + 44 KB CSS gz，剔除 `aiStage`、`aiStream`、`watermark`、`countUp`、`affix`、`border-beam` 与手机预览框）。
- **WordPress 元框与分类字段**：在原有 WP `<form>` 内使用 `<div class="kiln-admin kiln-admin--embedded">…</div>`；使用 `[data-kiln-media-picker]` 时需调用 `wp_enqueue_media()`。

### 自定义品牌主色

```css
.my-console.kiln-admin {
  --kiln-primary: #3b5bdb;
  --kiln-primary-hover: #2f4cc4;
  --kiln-primary-active: #2640ab;
  --kiln-primary-soft: rgba(59, 91, 219, 0.08);
  --kiln-primary-border: rgba(59, 91, 219, 0.24);
}
```

---

## 核心 JavaScript API

完整 DOM 契约、160 枚 SVG 图标白名单（152 UI + 8 品牌）与事件签名见 [`docs/SPEC.md`](docs/SPEC.md)。

| 接口 | 说明 |
| --- | --- |
| `KilnUI.init(root = document)` / `destroy(root)` | 幂等初始化容器内交互控件；局部替换 DOM 前释放浮层与观察器 |
| `KilnUI.configure({ spriteUrl, toastPosition, i18n })` | 配置 SVG 精灵图路径、轻提示位置（`'top'` / `'bottom-right'`）或文案 |
| `KilnUI.syncTheme(sourceEl)` | 运行时动态换肤后将主色变量同步至 `.kiln-portal` 浮层 |
| `KilnUI.toast.show(options)` / `update` / `dismiss` / `clear` | 全局轻提示与异步加载态原位更新 |
| `KilnUI.modal.open(id, trigger)` / `requestClose()` / `close()` | 居中弹窗打开、带未保存拦截的请求关闭与强制关闭 |
| `KilnUI.drawer.open(id, trigger)` / `requestClose()` / `close()` | 侧滑详情与筛选抽屉（380 / 540 / 640 px） |
| `KilnUI.confirm(options, trigger)` / `prompt(options, trigger)` | 返回 `Promise` 的确认框（支持高危校验码）与单字段输入弹窗 |
| `KilnUI.copy(text, options)` | 剪贴板复制与自动轻提示反馈 |
| `KilnUI.forms.markClean(form)` / `isDirty(form)` | 配合 `form[data-kiln-unsaved-guard]` 管理未保存脏状态 |

---

## 跨模型盲考成绩单 (v2.2.0)

基于 3 道考题（`web-orders`、`react-coupons`、`wp-sync`）的单轮隔离沙箱盲考：仅读 `AGENTS.md` 与 `kiln-ui` CLI，首轮报告原样锁盘，经独立复跑并在真机 Chromium 验收 `web-orders`。样本规模有限，仅作工具链与失败模式核验，不作榜单排行。完整报告见 [`docs/ai/eval-report.md`](docs/ai/eval-report.md)。

| 厂商 / 型号 | 首轮双过 | 平均自愈 | 最终双门禁 | 真机 Chromium (`web-orders`) |
| --- | :---: | :---: | :---: | --- |
| Anthropic `Claude Sonnet 5.5 (High)` | `1/3` (`33.3%`) | `0.67` | `3/3` (`100/100`) | 通过（`0` JS 错、`0` 业务 404、无溢出） |
| Google `Gemini Helium (High)` | `3/3` (`100%`) | `0.33` | `3/3` (`100/100`) | 通过（`0` JS 错、`0` 业务 404、无溢出） |
| OpenAI `gpt-6.2-sol` (`codex-cli 0.177.4`, `ultra`) | `2/3` (`66.7%`) | `0.33` | `3/3` (`100/100`) | 通过（`0` JS 错、`0` 业务 404、无溢出） |

**合计：** 首轮双过 `6/9`（`66.7%`）· 平均自愈 `0.44` 轮（均未使用 `--fix`）· 独立复跑 `9/9` 全过 · `0` 个臆造 `kiln-*` 类名（Codex 共消耗 `126,313` tokens）。

- **已在盲考后修复并补回归单测**（见 [`docs/ai/eval-report.md`](docs/ai/eval-report.md)）：TS 接口方法签名 `confirm(...)` 触发的 `native-dialog` 误报，以及 JS/TS 字符串字面量中显式 `kiln-*--*` BEM 修饰符（如 `kiln-status--primary`）的静态扫描漏报。
- **静态审计真实边界**：任意运行时字符串拼接（如模板插值动态拼类名）无法在静态阶段完全证明，需配合 `verify --strict` 防护。
- **工作流纪律仍重要**：WordPress 题跳过 `spec` 查询时偶现惯性幻觉（`.kiln-switch__track`、`.kiln-help`）。

---

<details>
<summary><strong>本地开发、测试与离线接入包</strong></summary>

<br>

```sh
# 预览组件画廊与 12 页商城后台 Demo（默认 http://127.0.0.1:4182/）
npm run preview

# 重新构建、编译双语文档、运行单测与零依赖 Chromium 冒烟测试
npm run build && npm test && npm run test:browser

# 打包自包含离线 AI 接入包
npm run kit
```

本地可打开 `index.html`（英文默认官网首页）、`zh/index.html`（简体中文官网首页）、`docs.html`（每个组件页右上角点击「HTML」即可复制干净代码），或 [12 页完整商城后台 Demo](docs/templates/dashboard.html)（顶栏可一键切换 Modern Admin / WordPress 外壳）。

</details>

<details>
<summary><strong>目录结构</strong></summary>

<br>

```text
kiln-ui/
├── AGENTS.md                 # AI 编码助手唯一总入口（初始化、双端规范、十大铁律与 12 页样板映射）
├── llms.txt                  # 遵循 llmstxt.org 的 AI 发现索引页（随官网发布至 /llms.txt）
├── bin/kiln-ui.mjs           # 统一 CLI 入口（check / init / update / spec / template / audit / verify / inspect / mcp）
├── skills/kiln-ui/           # 统一单入口 Agent Skill 路由 + 按需子手册 references/{check,update}.md
├── index.html                # 英文默认官网首页（实时主题工坊、双宿主对照、AI 接入）
├── zh/index.html             # 简体中文官网首页
├── docs.html                 # 组件视觉目录站（右上角「HTML」一键复制干净标记）
├── dist/                     # 静态运行产物（核心 CSS/JS、WP 适配层、SVG 图标集与 manifest.json）
├── docs/
│   ├── ai/                   # registry.md、public.json、prompts.md、audit.md、feedback.md、eval-report.md
│   ├── assets/               # 品牌矢量 Logo 与自适应 Favicon（不进入 dist/ 核心产物）
│   ├── templates/            # 12 页全模块联动商城后台 Demo（支持现代 / WP 外壳切换）
│   ├── SPEC.md               # 全组件 HTML/JS 字典（顶部含行号切片索引）
│   ├── INTEGRATION.md        # 现代 Web Admin 与 WordPress 挂载与生命周期指南
│   └── wp-helper.php         # WordPress 资源完整性校验与按页入队 PHP 助手
└── scripts/
    ├── init-project.mjs      # 新项目一键拷贝 dist/ 与生成挂载脚手架
    ├── audit-plugin.mjs      # 业务项目静态审计器（含自愈修复建议与模糊候选）
    ├── spec-lookup.mjs       # 面向 AI 的中英文按需 SPEC.md 切片检索
    ├── mcp-server.mjs        # 零依赖本地 stdio MCP 服务
    ├── build.mjs             # 零依赖打包与压缩脚本
    └── pack-ai.mjs           # 自包含离线接入包生成脚本
```

</details>

---

## 开源协议

基于 [MIT License](LICENSE) 开源发布。第三方图标与字体声明见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
