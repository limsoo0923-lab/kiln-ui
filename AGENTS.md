# Kiln UI — AI 编码助手唯一总入口（v2.1.0）

Kiln UI 是**面向现代 Web Admin 的轻量级、零依赖后台 UI 组件库，深度适配 WordPress**（线上仓库：`https://github.com/limsoo0923-lab/kiln-ui`）。

- **人类直观预览**：`index.html`（官网首页）、`docs.html`（组件画廊，点击组件页右上角「HTML」可在侧栏查看高亮标记并一键复制）与 [`docs/templates/dashboard.html`](docs/templates/dashboard.html)（12 页完整商城后台 Demo）。**严禁**将文档外壳 `docs/wp-sim.js`、`docs/docs.*`、`docs/home.*` 或演示数据库 `docs/templates/suite-store.js` 引入真实业务项目。
- **AI 极简阅读链路（无需全仓扫读，忽略 `docs/_archive/`）**：
  1. **读本页（`AGENTS.md`）**：确认自动拉取引导、宿主路径、一键初始化命令、10 条红线与 12 页样板骨架。
  2. **查选型与切片读字典**：按 [`docs/ai/registry.md`](docs/ai/registry.md) 反查组件、43 个易混变体及对应行号；打开 [`docs/SPEC.md`](docs/SPEC.md) 顶部的**行号导航表**，只读取目标组件对应的 30~60 行（勿一次性吞入整份文件）。[`docs/ai/public.json`](docs/ai/public.json) 仅在静态审计报未知类名/属性时按需核对，不必每次前置全量通读；复杂宿主细节查 [`docs/INTEGRATION.md`](docs/INTEGRATION.md)。

## 0. Agent 一键自动接入引导（收到单句提示词时按此执行）

当用户在业务项目（记为 `<PROJECT_DIR>`）中发送一句在线提示词让你阅读本文件并接入/升级 Kiln UI 时，**禁止仅抓取网页硬写代码**，请按以下 4 步自动完成本地准备、只读体检、分流确认与交付：

1. **本地就绪并保鲜 `<KILN_DIR>`**：先检查当前工作区、同级目录或 `/tmp/kiln-ui` 是否已有完整 Kiln UI 仓库（含 `dist/manifest.json` 与 `scripts/init-project.mjs`）：
   - 若 `/tmp/kiln-ui` 已存在且是 git 仓库，**先运行 `git -C /tmp/kiln-ui pull --ff-only`** 同步到最新提交（断网或拉取失败时再提示用户并回退本地副本）；
   - 若尚未就绪，直接运行 `git clone --depth 1 https://github.com/limsoo0923-lab/kiln-ui.git /tmp/kiln-ui`。
2. **只读识别宿主与已有安装状态**：
   - **宿主识别**：扫描 `<PROJECT_DIR>`，含 WordPress 插件头（`Plugin Name:`）、`wp-content`、`add_menu_page` 或 `admin_enqueue_scripts` 时设为 `--host wp`；否则设为 `--host web`。
   - **一行命令只读体检**：运行 `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <已有资源相对路径>] --check`，自动识别状态（`fresh` 未安装 / `legacy-1x` 旧版 1.x / `outdated` 过期 `buildId` / `up-to-date` 最新）以及多副本、WP `KilnAssets.php` 版本漂移和 `.kiln/private-styles.json` 旧 `buildId` 风险。
3. **4 态精准分流（先确认再动旧代码）**：
   - **新建接入（`fresh` + 新项目/新页面）**：简要确认拟选宿主壳层与样板骨架后，执行 §1 初始化并按 §3~§5 开发交付。
   - **改造已有非 Kiln 后台（`fresh` + 旧后台）**：只读盘点全部后台页面、路由/菜单入口、权限与 nonce、表单字段 `name`、异步局部渲染点及需排除的前台/邮件目录，输出精简的「旧页面 → Kiln 骨架映射表」与分批计划，**经用户确认后再动手改代码**。
   - **升级过期 Kiln UI（`legacy-1x` / `outdated`）**：先汇报「旧→新 `version`/`buildId`、资源目录、是否有多副本 / `includes/KilnAssets.php` 需同步 / `.kiln/private-styles.json` 需复查」，**经用户确认后再按以下 5 步原地升级**：
     1. 用原资源目录参数重跑 `init-project.mjs`（`--assets-dir <原路径>`）原子覆盖 `css/`、`js/`、`icons/`、`manifest.json`，并清理重复旧副本与旧手写入队代码；
     2. **WordPress 宿主**：核对 `includes/KilnAssets.php` 的 `VERSION` 常量与新版方法（`VERSION` 不匹配会导致 `enqueue()` 静默失效），按 [`docs/wp-helper.php`](docs/wp-helper.php) 做最小合并（保留自定义代码，确认无自定义时可加 `--force`）；**Web 宿主**：刷新静态资源引用防缓存（如 `?v=<buildId前8位>`）；
     3. 若存在 `.kiln/private-styles.json`，先删除已被新版内置组件覆盖的 `temporary` 条目，仍需保留的 `domain` 条目同步更新为新版 `buildId`；
     4. 运行 §6 的 `audit-plugin.mjs --strict` 全量回归，修复旧代码中的违例直至 **`static-pass`（0 错误、0 警告）**；
     5. 收尾时可附带简短的「可选焕新建议」（如手写日期区间/上传框/行内编辑可按需换用新版内置组件），由用户决定是否另起一轮替换，不擅自扩大改动面。
   - **已是最新（`up-to-date`）**：跳过重装资源，直接进入 §3 选型与增量开发。
4. **严格静态审计与实测交付**：所有模式交付前必跑 §6 严格静态审计达 `static-pass`，并完成窄屏、键盘 `Esc` 焦点归还、保存回读与失败重试核验。

## 1. 三秒初始化与诊断目标项目（推荐首选）

无需手工拼凑 `cp` 命令或手改 PHP 命名空间，直接运行一键脚手架（自定义静态路径可传 `--assets-dir <rel-dir>`，默认 `assets/kiln-ui`）：

```sh
# 0) 只读诊断当前项目安装状态 / 过期版本 / WP 助手漂移 / 私有样式旧 buildId（零写入）
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel-dir>] --check

# 1) 现代 Web Admin：拷贝精简核心至 <PROJECT_DIR>/assets/kiln-ui（全新项目加 --starter 生成起始页）
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host web --starter

# 2) WordPress 插件：拷贝核心 + WP 适配层并生成定制命名空间的 includes/KilnAssets.php（已存在默认跳过并检测版本漂移，需覆盖加 --force）
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix my_shop
```

WordPress 已有插件接入三要素：① 在插件入口 `require_once __DIR__ . '/includes/KilnAssets.php'`；② 在 `admin_enqueue_scripts` 仅匹配目标 `hook_suffix` 时调用 `KilnAssets::enqueue(...)`；③ 使用选图器 `[data-kiln-media-picker]` 的页面额外调用 `wp_enqueue_media()`。完整保留原有路由、权限、nonce、字段 `name` 与后端保存契约（在线一键与离线分场景提示词见 [`docs/ai/prompts.md`](docs/ai/prompts.md)）。

## 2. 双宿主标准挂载矩阵

| 宿主场景 | 加载资源（保持 `css/` `js/` `icons/` 相对目录） | 页面根容器写法 | 导航与登录归属 |
| --- | --- | --- | --- |
| **现代 Web Admin（从零新建）** | `kiln-ui.min.css` + `kiln-ui.min.js` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | 使用内置 [App Shell](docs/SPEC.md#app-shell) 侧栏/顶栏与 `.kiln-entry` 登录/异常页 |
| **现代 Web Admin（嵌入已有系统）** | 同上（固定顶栏遮挡时设 `--kiln-host-top`） | 在业务主内容区内包裹 `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | 复用宿主已有顶栏、侧栏、路由与权限 |
| **WordPress 插件整页** | 核心 + `kiln-ui-wp.min.css`（后） & `kiln-ui-wp.min.js`（前），仅在目标 `hook_suffix` 入队 | `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>` | 复用 WP 原生菜单、权限与 nonce（见 [`docs/wp-helper.php`](docs/wp-helper.php)），严禁套 `.kiln-app` |
| **WordPress 元框 / 列表列 / 分类项** | 同上（同时匹配 hook + `post_type`） | `<div class="kiln-admin kiln-admin--embedded my-plugin">…</div>` | 嵌入宿主原生 `<form>` 内，严禁嵌套第二个 `<form>` |

> **React / Vue / Svelte 等前端框架**：组件根包裹 `.kiln-admin`，局部 DOM 变更遵循 `KilnUI.destroy` / `KilnUI.init`，并在 `.kiln/audit.json` 合理配置 `include`/`exclude`。

## 3. AI 编码前 4 步强制选型流程与高频二选一速判

写任何页面前必须按序完成 **4 步**，**严禁凭记忆猜类名、属性或图标名**：
1. **定壳与画幅**：按 §2 定根容器，按密度定画幅（`--narrow` 780 / `--dashboard` 920 / 默认 1040 / `--wide` 1280）。
2. **定骨架**：先对照 §5 的 12 页官方样板定页面骨架，不自创嵌套结构。
3. **必读完整 [`docs/ai/registry.md`](docs/ai/registry.md)**（仅 ~100 行）：按业务意图查 31 个主题与 43 个易混变体，结合下表速判。
4. **切片核对 [`docs/SPEC.md`](docs/SPEC.md)**：按顶部行号目录只读取目标组件对应的 30~60 行确认精确 HTML/JS 契约与图标白名单。

### 高频组件二选一速判表（单一真相源）

| 选型场景 | 首选方案 | 严禁混用 / 换方案信号 |
| --- | --- | --- |
| 短确认 / 行尾轻确认 / 列表上下文查改 / 多组关联编辑+预览 | `Modal` / `Popconfirm` / `Drawer` / `.kiln-workbench` | 破坏性重确认用 Modal；表格行尾删/停用 Popconfirm；对照列表用 Drawer；复杂多组+预览转 Workbench |
| 数量步进 / 连续参数 / 验证码 / 检索单多选 / 自由词条 | `.kiln-number` / `.kiln-slider` / `.kiln-otp` / `Combobox` / `Tag Input` | 库存排序用步进数字；阈值/质量用滑块；2FA·短信·激活码用 `.kiln-otp`；选项多需检索改 Combobox；自由新增词条改 Tag Input |
| 固定少项单选 / 少量互斥切态 | `Listbox` / `Segmented` | 选项少且不需搜索用 Listbox；2–4 互斥切态用 Segmented |
| 操作结果·403·404·503 / 轻量空态 | `.kiln-result` / `.kiln-empty` | 提交完成或异常结果页用 Result；无数据列表占位用 Empty |
| 逐行管理表 / 横向配额角色矩阵 / 待办状态清单 | `table="adaptive"` / `table="compare"` / `.kiln-card-list` | 勿用 compare 做逐行增删；待办清单直放 `.kiln-card` 下，禁套 `__body` |
| 持续阻塞异常 / 短暂操作回执 / 字段校验失败 | `.kiln-notice` / `KilnUI.toast` / `.kiln-error` | 严重异常持续用 Notice；字段错贴字段；失败禁先弹成功 Toast |
| 多分组设置页保存 / 双栏编辑工作台保存 | `.kiln-save-bar` / `.kiln-editor-bar` | 已有其一时严禁在页面底部再放第二个主保存按钮 |
| 独立布尔开关 / 互斥策略选项 / 带说明方案卡 | `.kiln-switch` / `.kiln-radio` / `.kiln-choice-cards` | 互斥多选一勿用 Switch |
| 整页冷启动·切工作区 / 已知骨架首屏 / 已有数据局部刷新 | `.kiln-loading-screen`（`KilnUI.loading`） / `.kiln-skeleton` / `.kiln-loading-overlay` | 独立后台冷启动先 `configure({ brand })`；WP·嵌入外壳改用 `--contained`；白底/浅色 Logo 加 `__brand--card`；局部刷新保留原内容不闪白 |
| 纯文字简短提示 / 含按钮或结构的轻量浮层 | `data-kiln-tooltip` / `.kiln-popover` | 必读关键信息直接露出，不藏进 Tooltip |
| 单图横条·Logo·头像·封面 / 多图拖拽排序 | `.kiln-media-picker`（4 态）/ `[data-kiln-gallery]` | 透明 Logo 加 `--checker`，头图加 `--cover`，多图排序用 gallery |
| 区间日期 / AI 辅助输入 / 表格行内安静改值 | `.kiln-date-range` / `.kiln-ai-field` / `.kiln-quiet-group` | 优先用内置组件，勿退回手写原生拼装 |
| AI 装饰流光 / 思考与流式输出 / 整页构建揭幕 | `.kiln-border-beam` / `.kiln-ai-shimmer` + `.kiln-ai-thought` + `.kiln-ai-flash` + `KilnUI.aiStream()` / `KilnUI.aiStage.mount` | 轻装饰用边框流光或呼吸光标（`.kiln-ai-cursor--dot`）；思考折叠用 `.kiln-ai-thought`，局部改写柔光用 `.kiln-ai-flash`，SSE 流式回复用 `aiStream`（支持行内 `` `code` ``）；重整页生成用 `aiStage`（默认浅瓷 `light`，内置降级） |

**能力边界与兜底策略**：遇到组件库未覆盖的需求，能用现有组件合理组合解决就直接落地；**仅当必须引入第三方纯功能库（如 Chart.js/ECharts 图表、富文本）或写领域私有 CSS 时，先停手征求用户确认**——确认后外框仍套 `.kiln-card`、内部 100% 读 `--kiln-*` Token、私有样式按 [`docs/ai/feedback.md`](docs/ai/feedback.md) 在 `.kiln/private-styles.json` 精确登记，严禁引入外部 CSS 框架或杜撰 `.kiln-*` 类。

## 4. 十大开发与视觉铁律（违反即静态审计拦截）

1. **严守根作用域 `.kiln-admin`**：所有组件位于 `.kiln-admin` 内（浮层自动移入 `.kiln-portal`）；若 CDN 改变了脚本相对路径，初始化前调用 `KilnUI.configure({ spriteUrl })`。
2. **零外部 UI 框架、零自造通用 CSS**：禁止引入 Tailwind / Bootstrap / AntD / FontAwesome；间距一律用 `.kiln-stack`（16px, `--sm` 8px / `--lg` 24px）、`.kiln-cluster`（`--between` / `--end`）、`.kiln-grid`（`--3` / `--4`）、`.kiln-split`；数字金额加 `.kiln-num`，单号代码加 `.kiln-mono`，超长文本加 `.kiln-truncate`。
3. **禁止内联排版 `style="..."`**：仅允许进度条动态 `width` 或色块变量；确需极少数领域专属图形样式时，必须按 [`docs/ai/feedback.md`](docs/ai/feedback.md) 在 `.kiln/private-styles.json` 登记并 100% 引用 `--kiln-*` Token。
4. **零幻觉类名、属性与图标**：严禁手写 `public.json` 中标记为 `internal` 的运行时私有类（如 `.kiln-toast--success`）；SVG 图标严格限定在 [`docs/SPEC.md` §3](docs/SPEC.md) 的 **152 个 UI 图标 + 8 个品牌图标**白名单内。
5. **必填结构与按钮契约**：所有非提交 `<button>` 必须显式写 `type="button"`；`[data-kiln-repeater]` 内部**必须包含** `<template data-kiln-repeater-template>`；`[data-kiln-tag-input]` 必须包含 `input[type="hidden"][data-kiln-tag-value]`；`[data-kiln-otp]` 必须包含 `input[type="hidden"][data-kiln-otp-value]`。
6. **禁止原生弹窗与假成功**：严禁用 `alert()` / `confirm()` / `prompt()`，统一用 `await KilnUI.confirm({ title, body, confirmLabel, danger }, trigger)`、`KilnUI.prompt(...)` 与 `KilnUI.toast.show(...)`；请求失败须保留用户输入并提供重试。
7. **动态 DOM 生命周期**：AJAX/局部重绘替换前调用 `KilnUI.destroy(oldNode)`，挂载后调用 `KilnUI.init(host)`；保存成功后调用 `KilnUI.forms.markClean(form)`。弹窗与抽屉声明在局部刷新区外复用，关闭自动归还焦点。
8. **品牌主色与亮色基调**：保持清爽现代亮色基调（`#f4f7f7` 画布 + `#ffffff` 卡片），仅在业务复合根类（`.my-app.kiln-admin`）覆写 `--kiln-primary*`（动态切换后调 `KilnUI.syncTheme()`）；严禁写高优先级 `.kiln-admin a { color:... }`。
9. **防 AI 堆砌与禁盒中套盒**：
   - `.kiln-notice`、`.kiln-disclosure-group`、`.kiln-code-block`、`.kiln-serp`、`.kiln-stat-grid` 自带外框，直接放在 `.kiln-shell` / `.kiln-stack` 下，严禁外包 `.kiln-card`。
   - `.kiln-card` 内的 `.kiln-card__tabs`、`.kiln-filter-bar`、`.kiln-table-wrap`、`.kiln-card-list` 直接作为 `.kiln-card` 子节点（或套 `.kiln-card__body--flush`），严禁套普通 `.kiln-card__body`；`.kiln-drawer__body` 内严禁套 `.kiln-card`（改用 `.kiln-section` + `.kiln-summary-grid`）。
   - 同一操作区最多 **1 个** `.kiln-btn--primary`；已用 `.kiln-save-bar` 或 `.kiln-editor-bar` 时严禁重复放底部保存按钮；弹窗/抽屉主按钮统一收口至 `__foot`；无待办空状态不塞假按钮。
10. **选对画幅、表格模式与四态**：单栏轻量设置用 `.kiln-shell--narrow`（780px）、概览看板用 `.kiln-shell--dashboard`（920px）、常规页用 `.kiln-shell`（1040px）、多列宽表用 `.kiln-shell--wide`（1280px）；逐行管理表配 `data-kiln-table="adaptive"`，横向多列对比配 `data-kiln-table="compare"`；完整覆盖空态、筛选无结果（带重置）、骨架/加载防连点与错误重试四态。

## 5. 完整商城后台 12 页官方样板（写代码前先对照骨架）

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

## 6. 交付前强制静态审计（必跑）

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <后台目录或文件> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --expect <关键入口文件> --strict
```

支持同时传入多个后台目录/文件；前后台混仓或分批改造时，可用 `--exclude <目录或模式>` 或目标项目根目录的 `.kiln/audit.json`（`{ "include": [...], "exclude": [...] }`）排除前台、邮件模板或未改造旧目录。

必须达到 **`static-pass`（0 错误、0 待复核警告）**，并完成浏览器窄屏重排、键盘 `Esc` 关闭浮层与焦点归还、保存回读及失败重试核验后方可交付（规则详见 [`docs/ai/audit.md`](docs/ai/audit.md)；维护本库源码时运行 `npm run build && npm run check && npm test`）。
