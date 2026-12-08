# Kiln UI — AI 开发者使用规范

本仓库是轻量级、零依赖的 **WordPress 插件后台 UI 组件库（v1.3.0）**。文档职责严格分工：
- **面向 AI Agent 执行**：[`docs/AI-DEVELOPMENT-GUIDE.md`](docs/AI-DEVELOPMENT-GUIDE.md)（严格开发规范与禁令）、[WordPress 插件接入指南](docs/INTEGRATION.md) 与 [`docs/SPEC.md`](docs/SPEC.md) 是机器可执行的唯一事实源。在外部 WordPress 插件中接入 Kiln UI 时，按顺序读取 `docs/AI-DEVELOPMENT-GUIDE.md` → `docs/INTEGRATION.md` → `docs/SPEC.md`。
- **面向人类视觉预览**：`index.html` 与 `docs/templates/*.html` 是给人类在浏览器中直观查看外观与交互的静态示例站，不是接入指令本身。

---

## 1. 快速导航（先看哪里）

| 你的目标 | 必读文件 |
| --- | --- |
| 让 AI 在其他 WordPress 插件中严格使用 Kiln UI 开发后台 | [`docs/AI-DEVELOPMENT-GUIDE.md`](docs/AI-DEVELOPMENT-GUIDE.md)（强制禁令、组件映射、Prompt 模板与自检表） |
| 接入现有插件或验证最小安装 | [接入指南](docs/INTEGRATION.md) 与 [可运行的设置页插件](docs/examples/kiln-example.php) |
| 在 WordPress 插件中引入并使用所有组件 | [`docs/SPEC.md`](docs/SPEC.md)（全组件 HTML/JS 速查手册 + 49 图标白名单 + 完整 API） |
| 在插件 PHP 中注册资源与输出 SVG 图标 | [`docs/wp-helper.php`](docs/wp-helper.php)（可直接拷贝的 PHP 助手类） |
| 查看摘要指标、业务状态与近期记录 | [概览页模板](docs/templates/dashboard.html) |
| 整页搭建「列表管理页 / 设置表单页 / 详情抽屉页」 | [`docs/templates/list-page.html`](docs/templates/list-page.html)、[`settings-page.html`](docs/templates/settings-page.html)、[`detail-drawer.html`](docs/templates/detail-drawer.html) |
| 拷贝构建好的静态产物进目标插件 | `dist/css/kiln-ui.min.css`、`dist/js/kiln-ui.min.js`、`dist/icons/kiln-ui.svg` |
| 修改本组件库源码并重新构建 | `src/css/*.css`、`src/js/*.js` → 执行 `npm run build && npm run check && npm test` |

---

## 2. 铁律（使用 Kiln UI 编写插件后台时必须遵守）

1. **必须包裹根容器 `.kiln-admin`**：
   - 插件整页使用 `<div class="wrap kiln-admin"><div class="kiln-shell">...</div></div>`。元框、列表单元格和分类表单内使用 `.kiln-admin.kiln-admin--embedded`，根节点只包裹插件输出。
   - 组件主题变量和基础样式定义在 `.kiln-admin` 与 `.kiln-portal` 内，切勿把 `.kiln-*` 组件放在 `.kiln-admin` 外部。
2. **保持 `dist/` 内部相对路径不变**：
   - 将 `dist/` 下的 `css/`、`js/`、`icons/` 一并拷入插件目录（如 `assets/kiln-ui/`），`kiln-ui.min.js` 会自动推导 `../icons/kiln-ui.svg` 路径；若目录结构自定义，在库加载后、使用组件前调用 `KilnUI.configure({ spriteUrl })`。
3. **禁止杜撰图标名**：
   - 本库仅内置 **49 个精选 Lucide 图标**（完整白名单见 [`docs/SPEC.md` 第 3 节](docs/SPEC.md#3-图标系统49-个内置-lucide-图标白名单)）。使用未列出的 `#symbol` 会导致图标空白。
4. **AJAX / 动态 DOM 渲染后必须调用 `KilnUI.init(container)`**：
   - 替换容器前可调用 `KilnUI.destroy(container)`（或在替换后直接 `KilnUI.init(container)`），`init()` 幂等且自动清理断连的 Portal 浮层。
5. **自定义品牌主色只覆盖 `--kiln-primary*`**：
   - 在插件专属根类（如 `.my-plugin.kiln-admin`）覆盖 `--kiln-primary*` 变量，运行时修改后调用 `KilnUI.syncTheme()`，浮层（`.kiln-portal`）会自动同步该主色。
   - **不要**擅自改成深色模式，Kiln UI 专为亮色 WordPress 后台打造（冷雾底 `#f4f7f7` + 纯白卡片 `#ffffff`）。
6. **避免引入外部 UI 框架**：
   - 不需要 Tailwind / Bootstrap / React / Vue / jQuery UI；优先复用 Kiln UI 内置布局类（`.kiln-shell`、`.kiln-grid`、`.kiln-split`、`.kiln-stack`、`.kiln-cluster`）与组件类。
7. **不要写死高优先级 `.kiln-admin a` 规则**：
   - 如需在插件里追加样式，切勿用 `.kiln-admin a { color: ... }` 覆盖 `<a class="kiln-btn kiln-btn--primary">` 的白色文字。
8. **禁止使用原生 `alert()` / `confirm()`**：
   - 确认操作统一使用 `await KilnUI.confirm({ title, body, confirmLabel, danger })`；操作反馈统一使用 `KilnUI.toast.show({ type, title, message })`。
   - 业务的取消操作用 `data-kiln-modal-close` 或 `KilnUI.modal.requestClose()`。保存期间在弹窗根节点设置 `aria-busy="true"`，请求结束时清除。
9. **克制布局与结构减法（防 AI 堆砌味）**：
   - **禁止盒中套盒**：`.kiln-notice`、`.kiln-disclosure-group`、`.kiln-code-block`、`.kiln-serp`、`.kiln-stat-grid` 自带外框或表面层级，直接置于画布（`.kiln-shell` / `.kiln-stack`）上，切勿再套一层 `.kiln-card`。
   - **禁止重复操作入口**：长设置表单若已使用吸底保存条（`.kiln-save-bar`），不得在卡片底部重复放置另一套「保存 / 还原」按钮；页头右上角已有主操作时，侧栏不再堆叠同功能「快捷操作」按钮卡。
   - **禁止空状态假控件**：当空状态代表「无待办 / 无异常」或无真实创建/重置动作时，只展示图标与简短说明，不要硬塞无实质动作的按钮。
   - **避免不必要的内部滚动条**：弹窗与抽屉内展示日志或明细表时优先加 `data-density="compact"`，控制单屏高度，避免出现轻微溢出的嵌套滚动条。
   - **合并碎片区块**：同一业务主题下的紧密相关控件放在同一 `.kiln-card` 内分区展示，不要为每个小变体单拆独立卡片与重复小标题。

---

## 3. 页面骨架选型指南

| 业务页面类型 | 推荐布局骨架 | 参考模板 |
| --- | --- | --- |
| 数据列表、规则管理、日志查询 | `.kiln-shell` + `.kiln-page-header` + `.kiln-stat-grid` + `.kiln-card`（`.kiln-filter-bar` + `.kiln-bulk-bar` + `.kiln-table` + `.kiln-pagination`）+ 编辑弹窗/详情抽屉 | [`docs/templates/list-page.html`](docs/templates/list-page.html) |
| 插件配置、API 凭证、开关策略 | `.kiln-shell` + `.kiln-split`（左栏 `form[data-kiln-unsaved-guard]` 分组 `.kiln-card` + `.kiln-btn--save-guard`，右栏 `.kiln-kv--stacked` 运行状态与提示） | [`docs/templates/settings-page.html`](docs/templates/settings-page.html) |
| 任务详情、审核单、日志审计 | `.kiln-shell` + `.kiln-breadcrumb` + `.kiln-split`（左栏进度/键值/时间线，右栏快捷操作）+ 右侧编辑/大号日志/左侧筛选 `.kiln-drawer` | [`docs/templates/detail-drawer.html`](docs/templates/detail-drawer.html) |

---

## 4. 维护本仓库本身的约定

- **单源码构建**：所有样式修改在 `src/css/`（按编号顺序合并），交互逻辑修改在 `src/js/`，图标修改在 `src/icons/kiln-ui.svg`；**不要**直接手改 `dist/` 产物，修改后统一执行：
  ```sh
  npm run build && npm run check && npm test
  ```
- **设计纪律**：
  - 字号严格使用整数像素（`12 / 13 / 14 / 16 / 18 / 24px`），禁止出现 `.5px` 字号。
  - 圆角严格遵守 3 级光学层级：控件 `6px`（`--kiln-radius-control`）、浮层与嵌套块 `8px`（`--kiln-radius-md`）、主卡片与弹窗 `10px`（`--kiln-radius-lg`）。
  - 所有组件必须尊重原生 HTML `hidden` 属性与 `prefers-reduced-motion: reduce`。
- **文档站结构**：`index.html` 与 4 套模板页共用 [`docs/wp-sim.js`](docs/wp-sim.js) 渲染的真·WordPress 后台顶栏与 `160px / 36px` 侧边栏；新增组件或图标后务必运行 `npm test` 验证所有 SVG 引用有效。
