# Kiln UI — AI 编码助手唯一总入口（v2.0.0）

Kiln UI 是**面向现代 Web Admin 的轻量级、零依赖后台 UI 组件库，深度适配 WordPress**（线上仓库：`https://github.com/limsoo0923-lab/kiln-ui`）。

- **人类直观预览**：`index.html`（组件画廊，点击组件页右上角「HTML」可在侧栏查看高亮标记并一键复制）与 [`docs/templates/dashboard.html`](docs/templates/dashboard.html)（12 页完整商城后台 Demo）。**严禁**将文档外壳 `docs/wp-sim.js`、`docs/docs.*` 或演示数据库 `docs/templates/suite-store.js` 引入真实业务项目。
- **AI 极简阅读链路（无需全仓扫读，忽略 `docs/_archive/`）**：
  1. **读本页（`AGENTS.md`）**：确认自动拉取引导、宿主路径、一键初始化命令、10 条红线与 12 页样板骨架。
  2. **查选型与切片读字典**：按 [`docs/ai/registry.md`](docs/ai/registry.md) 反查组件、43 个易混变体及对应行号；打开 [`docs/SPEC.md`](docs/SPEC.md) 顶部的**行号导航表**，只读取目标组件对应的 30~60 行（勿一次性吞入整份文件）。[`docs/ai/public.json`](docs/ai/public.json) 仅在静态审计报未知类名/属性时按需核对，不必每次前置全量通读；复杂宿主细节查 [`docs/INTEGRATION.md`](docs/INTEGRATION.md)。

## 0. Agent 一键自动接入引导（收到单句提示词时按此执行）

当用户在业务项目（记为 `<PROJECT_DIR>`）中发送一句在线提示词让你阅读本文件并接入 Kiln UI 时，请**自动完成环境准备与识别**，不要让用户手工填写目录占位符：

1. **自动准备本地 Kiln UI 资源包（`<KILN_DIR>`）**：先检查当前工作区、同级目录或 `/tmp/kiln-ui` 是否已有完整的 Kiln UI 仓库（含 `dist/manifest.json` 与 `scripts/init-project.mjs`）；若尚未就绪，直接运行 `git clone --depth 1 https://github.com/limsoo0923-lab/kiln-ui.git /tmp/kiln-ui` 拉取到本地。
2. **只读识别宿主与任务模式，先确认方案再改代码**：
   - **宿主自动识别**：扫描 `<PROJECT_DIR>`，若包含 WordPress 插件主文件头（`Plugin Name:`）、`wp-content`、`add_menu_page` 或 `admin_enqueue_scripts`，宿主设为 **WordPress 插件后台（`--host wp`）**；否则设为 **现代 Web Admin（`--host web`）**。
   - **模式自动分流**：若是新建项目/新建页面，简要告知用户拟选用的宿主挂载方式与样板骨架后直接初始化开发；若是**改造已有后台**，必须先只读盘点全部后台页面、路由/菜单入口、权限与 nonce、表单字段、异步局部渲染点及需排除的前台/邮件目录，输出精简的「旧页面 → Kiln 骨架映射表」与分批计划，经用户确认后再动手改代码。
3. **初始化、编码与严格静态审计**：运行下方 §1 的 `init-project.mjs` 安装静态资源，遵循 §2~§4 完成页面开发或迁移，交付前运行 §5 的 `audit-plugin.mjs --strict` 确保 **`static-pass`（0 错误、0 警告）**。

## 1. 三秒初始化目标项目（推荐首选）

无需手工拼凑 `cp` 命令或手改 PHP 命名空间，直接在组件库或离线包根目录运行一键脚手架：

```sh
# 现代 Web Admin：自动拷贝精简核心至 <PROJECT_DIR>/assets/kiln-ui（加 --starter 生成起始页）
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host web --starter

# WordPress 插件：自动拷贝核心 + WP 适配层，并生成定制命名空间的 includes/KilnAssets.php（已存在时默认跳过覆盖，加 --force 强制覆盖）
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix my_shop
```

改造已有项目时先核对已安装 `assets/kiln-ui/manifest.json` 的 `version` 与 `buildId`，完整保留原有路由、权限、nonce、字段 `name` 与后端保存契约（在线一键与离线分场景提示词见 [`docs/ai/prompts.md`](docs/ai/prompts.md)）。

## 2. 双宿主标准挂载矩阵

| 宿主场景 | 加载资源（保持 `css/` `js/` `icons/` 相对目录） | 页面根容器写法 | 导航与登录归属 |
| --- | --- | --- | --- |
| **现代 Web Admin（从零新建）** | `kiln-ui.min.css` + `kiln-ui.min.js` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | 使用内置 [App Shell](docs/SPEC.md#app-shell) 侧栏/顶栏与 `.kiln-entry` 登录/异常页 |
| **现代 Web Admin（嵌入已有系统）** | 同上（固定顶栏遮挡时设 `--kiln-host-top`） | 在业务主内容区内包裹 `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | 复用宿主已有顶栏、侧栏、路由与权限 |
| **WordPress 插件整页** | 核心 + `kiln-ui-wp.min.css`（后） & `kiln-ui-wp.min.js`（前），仅在目标 `hook_suffix` 入队 | `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>` | 复用 WP 原生菜单、权限与 nonce（见 [`docs/wp-helper.php`](docs/wp-helper.php)），严禁套 `.kiln-app` |
| **WordPress 元框 / 列表列 / 分类项** | 同上（同时匹配 hook + `post_type`） | `<div class="kiln-admin kiln-admin--embedded my-plugin">…</div>` | 嵌入宿主原生 `<form>` 内，严禁嵌套第二个 `<form>` |

## 3. 十大开发与视觉铁律（违反即静态审计拦截）

1. **严守根作用域 `.kiln-admin`**：所有组件位于 `.kiln-admin` 内（浮层自动移入 `.kiln-portal`）；若 CDN 改变了脚本相对路径，初始化前调用 `KilnUI.configure({ spriteUrl })`。
2. **零外部 UI 框架、零自造通用 CSS**：禁止引入 Tailwind / Bootstrap / AntD / FontAwesome；间距一律用 `.kiln-stack`（16px, `--sm` 8px / `--lg` 24px）、`.kiln-cluster`（`--between` / `--end`）、`.kiln-grid`（`--3` / `--4`）、`.kiln-split`；数字金额加 `.kiln-num`，单号代码加 `.kiln-mono`，超长文本加 `.kiln-truncate`。
3. **禁止内联排版 `style="..."`**：仅允许进度条动态 `width` 或色块变量；确需极少数领域专属图形样式时，必须按 [`docs/ai/feedback.md`](docs/ai/feedback.md) 在 `.kiln/private-styles.json` 登记并 100% 引用 `--kiln-*` Token。
4. **零幻觉类名、属性与图标**：严禁手写 `public.json` 中标记为 `internal` 的运行时私有类（如 `.kiln-toast--success`）；SVG 图标严格限定在 [`docs/SPEC.md` §3](docs/SPEC.md) 的 **152 个 UI 图标 + 8 个品牌图标**白名单内。
5. **必填结构与按钮契约**：所有非提交 `<button>` 必须显式写 `type="button"`；`[data-kiln-repeater]` 内部**必须包含** `<template data-kiln-repeater-template>`；`[data-kiln-tag-input]` 必须包含 `input[type="hidden"][data-kiln-tag-value]`。
6. **禁止原生弹窗与假成功**：严禁用 `alert()` / `confirm()` / `prompt()`，统一用 `await KilnUI.confirm({ title, body, confirmLabel, danger }, trigger)`、`KilnUI.prompt(...)` 与 `KilnUI.toast.show(...)`；请求失败须保留用户输入并提供重试。
7. **动态 DOM 生命周期**：AJAX/局部重绘替换前调用 `KilnUI.destroy(oldNode)`，挂载后调用 `KilnUI.init(host)`；保存成功后调用 `KilnUI.forms.markClean(form)`。弹窗与抽屉声明在局部刷新区外复用，关闭自动归还焦点。
8. **品牌主色与亮色基调**：保持清爽现代亮色基调（`#f4f7f7` 画布 + `#ffffff` 卡片），仅在业务复合根类（`.my-app.kiln-admin`）覆写 `--kiln-primary*`（动态切换后调 `KilnUI.syncTheme()`）；严禁写高优先级 `.kiln-admin a { color:... }`。
9. **防 AI 堆砌与禁盒中套盒**：
   - `.kiln-notice`、`.kiln-disclosure-group`、`.kiln-code-block`、`.kiln-serp`、`.kiln-stat-grid` 自带外框，直接放在 `.kiln-shell` / `.kiln-stack` 下，严禁外包 `.kiln-card`。
   - `.kiln-card` 内的 `.kiln-card__tabs`、`.kiln-filter-bar`、`.kiln-table-wrap`、`.kiln-card-list` 直接作为 `.kiln-card` 子节点（或套 `.kiln-card__body--flush`），严禁套普通 `.kiln-card__body`；`.kiln-drawer__body` 内严禁套 `.kiln-card`（改用 `.kiln-section` + `.kiln-summary-grid`）。
   - 同一操作区最多 **1 个** `.kiln-btn--primary`；已用 `.kiln-save-bar` 或 `.kiln-editor-bar` 时严禁重复放底部保存按钮；弹窗/抽屉主按钮统一收口至 `__foot`；无待办空状态不塞假按钮。
10. **选对画幅、表格模式与四态**：单栏轻量设置用 `.kiln-shell--narrow`（780px）、概览看板用 `.kiln-shell--dashboard`（920px）、常规页用 `.kiln-shell`（1040px）、多列宽表用 `.kiln-shell--wide`（1280px）；逐行管理表配 `data-kiln-table="adaptive"`，横向多列对比配 `data-kiln-table="compare"`；完整覆盖空态、筛选无结果（带重置）、骨架/加载防连点与错误重试四态。

## 4. 完整商城后台 12 页官方样板（写代码前先对照骨架）

| 业务页面场景 | 核心组件骨架组合 | 样板文件（只学结构，勿抄演示数据） |
| --- | --- | --- |
| **经营概览看板** | `.kiln-shell--dashboard` + `.kiln-segmented` + `.kiln-stat-grid` + `.kiln-split`（待办 `.kiln-card-list` + `.kiln-empty`） | [`docs/templates/dashboard.html`](docs/templates/dashboard.html) |
| **商品目录管理** | `data-kiln-table="adaptive"` + `data-kiln-table-select` + 状态页签 + 批量栏 + 方头像缩略图 + 调价抽屉 | [`docs/templates/products.html`](docs/templates/products.html) |
| **双栏发布工作台** | `.kiln-workbench[data-kiln-workbench]` + `data-kiln-unsaved-guard` + `.kiln-editor-bar` + 相册灯箱 + SKU Repeater + 手机实时预览 | [`docs/templates/workbench.html`](docs/templates/workbench.html) |
| **分类与库存盘点** | `.kiln-tabs` 双面板 + 分类表 + 低库存预警补货表 + 出入库变动流水表 + 分类 Modal | [`docs/templates/categories.html`](docs/templates/categories.html) |
| **订单列表与代客建单** | 订单五态页签 + 组合筛选分页表 + 发货录入 Modal + 多规格与优惠码算价建单 Modal + 速览 Drawer | [`docs/templates/list-page.html`](docs/templates/list-page.html) |
| **订单详情与装箱单** | `.kiln-breadcrumb` + `.kiln-stepper` + `.kiln-split`（结算表 + `.kiln-diff` 改址对比 + `.kiln-timeline` + `.kiln-kv--stacked`）+ 打印装箱单 Modal | [`docs/templates/detail-drawer.html`](docs/templates/detail-drawer.html) |
| **售后退款维权** | 售后指标卡 + 类型筛选表 + 右侧退货仓验货审批 Drawer（含回补库存勾选项） | [`docs/templates/refunds.html`](docs/templates/refunds.html) |
| **客户档案与 VIP 矩阵** | 会员指标卡 + 客户筛选表 + `data-kiln-table="compare"` 首列固定 VIP 对比矩阵 + 宽幅客户历史订单 Drawer | [`docs/templates/compare.html`](docs/templates/compare.html) |
| **优惠券与促销公告** | `.kiln-progress` 核销进度表 + 新建/编辑券码 Modal + 带 `.kiln-notice` 实时预览的前台公告表单 | [`docs/templates/marketing.html`](docs/templates/marketing.html) |
| **资金对账与提现** | 余额指标卡 + 支付渠道占比进度条 + 收支流水检索表 + 快捷预设金额提现 Modal | [`docs/templates/finance.html`](docs/templates/finance.html) |
| **店铺支付物流设置** | `.kiln-tabs--vertical.kiln-tabs--pills` + `.kiln-secret` + 区域运费 Repeater + `.kiln-save-bar` + 输入确认码危险重置 | [`docs/templates/settings-page.html`](docs/templates/settings-page.html) |
| **员工权限与登录态** | `data-kiln-tabs-hash` + 员工岗位切换与在职开关表 + 口令登录表单（字段级 `.kiln-error`）+ 打烊维护开关 | [`docs/templates/entry-states.html`](docs/templates/entry-states.html) |

## 5. 交付前强制静态审计（必跑）

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <后台目录或文件> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --expect <关键入口文件> --strict
```

支持同时传入多个后台目录/文件；前后台混仓或分批改造时，可用 `--exclude <目录或模式>` 或目标项目根目录的 `.kiln/audit.json`（`{ "include": [...], "exclude": [...] }`）排除前台、邮件模板或未改造旧目录。

必须达到 **`static-pass`（0 错误、0 待复核警告）**，并完成浏览器窄屏重排、键盘 `Esc` 关闭浮层与焦点归还、保存回读及失败重试核验后方可交付（规则详见 [`docs/ai/audit.md`](docs/ai/audit.md)；维护本库源码时运行 `npm run build && npm run check && npm test`）。
