# 使用 Kiln UI 开发 WordPress 插件后台 — AI Agent 严格执行指南

> **适用场景**：当前为 **2.0.0-dev.4**。先核对安装版本。普通 Web 从[接入指南](INTEGRATION.md)选择公共核心，跳过 WP 专用操作。WP 插件还需加载适配层。通用控件复用和样式禁令适用于两端。
> **文档分工**：
> - 本文档（`docs/AI-DEVELOPMENT-GUIDE.md`）：定义**必须遵守的强制约束、组件选型映射、标准执行流程与交付验收清单**。
> - [接入步骤与 PHP 挂载](INTEGRATION.md) / [最小可运行插件示例](examples/kiln-example.php) / [PHP 助手类](wp-helper.php)：资源拷贝、WordPress Hook 精确匹配、Settings API 与嵌入原生页面写法。
> - [全组件代码与 API 手册](SPEC.md)：逐组件 HTML 标记、49 个图标白名单、自定义事件与 TypeScript API 签名。
> - `index.html` 与 `docs/templates/*.html`：仅供人类在浏览器中预览外观与交互，**禁止**将其中的模拟导航 `wp-sim.js`、示例定时器或硬编码假数据复制到真实插件中。

---

### 先确认导航归属

普通 Web 新建后台直接复用 [App Shell](SPEC.md#app-shell) 和[可运行示例](examples/web.php)的结构，项目提供路由、权限与账户动作。已有后台和 WordPress 只接内容区，避免重复主导航、账户入口或标题。不要手写侧栏样式、复制第二份手机导航或引入 `wp-sim.js`。缺少可复用能力时先向 Kiln UI 提出组件需求，极少数业务专有细节才用局部 Token 样式。三个入口的边界见[接入指南](INTEGRATION.md)。

### 订单、用户与其他数据表

先查[自适应数据表格](SPEC.md#adaptive-table)。逐条操作默认用 `data-kiln-table="adaptive"`，把可打开详情的标识、状态、金额留在主记录，低优先级字段在详情提供完整值。逐列核对用 `data-kiln-table="compare"`，短表可叠加紧凑密度。禁止另写移动端表格 CSS、复制两套复选框，或隐藏唯一操作入口。参考[订单示例](examples/orders.php)，业务项目负责真实权限、分页、持久化和错误回读。不能将演练接口、复位动作或合成数据接到生产。

## 1. 核心禁令（严格使用 Kiln UI，违反即返工）

在目标 WordPress 插件中开发后台界面时，以下规则为**不可违背的硬约束**：

1. **禁止引入任何外部 UI 框架或图标库**：
   - 不得引入 Tailwind CSS、Bootstrap、Element、Ant Design、jQuery UI、Dashicons 替代品或 FontAwesome。
   - 不得手写自定义的按钮、输入框、开关、下拉、表格、弹窗、抽屉、Toast、Tab 样式去覆盖或替代 Kiln UI。
2. **禁止自造已有样式、重复造轮子或滥用内联 `style`**：
   - 凡是 [组件映射表](#3-业务需求--kiln-组件强制映射表) 与 [禁止自造样式对照表](#4-禁止自造已有样式ai-高频违例黑名单) 中已存在的控件、布局、文字色与间距类，**必须直接使用 `.kiln-*` 类名**，做到**常规后台页面零自定义 CSS**。
   - **禁止写内联样式 `style="..."` 拼装布局或视觉**（如 `style="margin-top: 20px; display: flex; gap: 12px; color: #666;"`）；仅允许纯动态运行时数值（如进度条 `width`、动态色块 `background`）。
   - **写任何一条自定义 CSS 前的 3 步强制自检**：
     1. 先查 [`docs/SPEC.md`](SPEC.md) 的组件与工具类——已有则直接复用，放弃手写；
     2. 确认是否只是缺少正确的布局原语（`.kiln-stack` / `.kiln-cluster` / `.kiln-grid` / `.kiln-split` / `.kiln-section`）；
     3. 确属 Kiln 未覆盖的极少数业务专属微调时，挂在插件专属命名空间（如 `.my-plugin-admin`）下，且 **100% 复用** `--kiln-space-*`、`--kiln-bg-*`、`--kiln-border*`、`--kiln-radius-*`、`--kiln-text-*` Token，**严禁**硬编码新色值、新圆角、新阴影、任意像素间距或 `.5px` 字号。
   - 宿主插件专属样式表（`my-plugin-admin.css`）的理想状态是**只有 `--kiln-primary*` 主题色覆盖**，不应出现 `.my-card`、`.my-badge`、`.my-toolbar`、`.my-form-row` 等重复组件类。
   - **严禁**写 `.kiln-admin a { color: ... }` 覆盖 `<a class="kiln-btn kiln-btn--primary">` 的文字颜色（确有需要只能用 `:where(.kiln-admin a)`）。
3. **禁止脱离根作用域与污染 WordPress 原生后台**：
   - 独立后台页必须包裹 `<div class="wrap kiln-admin <plugin-slug>-admin"><div class="kiln-shell">...</div></div>`。
   - 文章元框、文章列表列、分类编辑字段必须包裹 `<div class="kiln-admin kiln-admin--embedded <plugin-slug>-admin">...</div>`。
   - `admin_enqueue_scripts` 必须精确匹配插件页面 `$hook_suffix`（嵌入页还需匹配 `get_current_screen()->post_type`），**严禁全局后台加载**。
4. **禁止杜撰类名、图标名或 JS API**：
   - 所有组件类名、属性（`data-kiln-*`）与事件必须来自 [`docs/SPEC.md`](SPEC.md)。
   - 所有 SVG `<use href=".../kiln-ui.svg#<name>">` 必须严格限定在 [`docs/SPEC.md` 第 3 节](SPEC.md#3-图标系统49-个内置-lucide-图标白名单) 的 **49 个白名单图标**内。
5. **禁止使用原生弹窗与静默失败**：
   - 禁止 `window.alert()`、`window.confirm()`、`window.prompt()`；统一使用 `await KilnUI.confirm(...)` 与 `KilnUI.toast.show(...)`。
   - 禁止不经服务端校验或忽略错误直接弹成功 Toast；保存/请求失败必须保留用户输入并提供重试入口。
6. **禁止改写为深色模式或破坏亮色基调**：
   - Kiln UI 面向亮色 WordPress 后台（冷雾底 `#f4f7f7` + 纯白卡片 `#ffffff`），不得擅自给后台增加深色主题或霓虹/玻璃拟态特效。

---

## 2. 标准接入执行流程（按顺序做，不要跳步）

### 第一步：审计目标插件现状（先读再写）
先读取目标 WordPress 插件的主文件、菜单注册代码、现有页面渲染回调、资源挂载与数据保存逻辑（Settings API / AJAX / REST）：
- 保留插件原有的菜单 slug、权限能力（capability）、option 键名、字段 `name`、nonce 与后端回调，不破坏已有数据契约。
- 识别页面属于**独立插件后台页**还是**嵌入 WordPress 原生页面**（元框 / 列表列 / 分类表单）。

### 第二步：将 `dist/` 完整拷贝进目标插件
不要复制 `src/`、`docs/` 或 `index.html`，只拷贝构建好的静态产物，并保持 `css/`、`js/`、`icons/` 相对目录结构不变：

```sh
mkdir -p "<plugin-dir>/assets/kiln-ui"
cp -R "<kiln-ui-dir>/dist/css" "<kiln-ui-dir>/dist/js" "<kiln-ui-dir>/dist/icons" "<kiln-ui-dir>/dist/manifest.json" "<plugin-dir>/assets/kiln-ui/"
```

> 保持相对路径不变后，`kiln-ui.min.js` 会自动定位 `../icons/kiln-ui.svg`。如目标插件使用自定义目录或 CDN 重写，必须在库脚本加载后、组件交互前调用 `KilnUI.configure({ spriteUrl })`。

### 第三步：精确注册资源与 PHP 渲染外壳
- 参照 [最小插件示例](examples/kiln-example.php) 或复制并按插件命名空间改写 [PHP 助手类](wp-helper.php)（**必须更改类名或放入插件命名空间，核心和适配共享同构建 handle，业务脚本使用插件专属 handle**，避免多插件类名冲突）。
- 业务脚本必须声明依赖 Kiln JS handle，业务样式依赖 Kiln CSS handle；用到媒体选择器（`data-kiln-media-picker`）的页面额外调用 `wp_enqueue_media()`。
- 服务端输出严格遵循 WordPress 转义规范（`esc_html`、`esc_attr`、`esc_url`、`wp_nonce_field`）。

### 第四步：选定整页骨架与组件组合
禁止从零拼装随意布局，优先直接套用 4 套标准页面骨架：

| 目标插件页面类型 | 必选骨架 | 参考模板（只参考结构，不抄假数据） |
| --- | --- | --- |
| 概览 / 仪表盘 | `.kiln-shell.kiln-shell--dashboard` + `.kiln-card` 内 `.kiln-stat-grid--grouped` + `.kiln-split`（`.kiln-card-list` / `.kiln-empty`）+ 近期记录表 | [dashboard.html](templates/dashboard.html) |
| 数据列表 / 规则管理 / 日志 | `.kiln-shell` + `.kiln-page-header` + `.kiln-stat-grid` + `.kiln-card`（`.kiln-filter-bar` + `.kiln-bulk-bar` + `.kiln-table` + `.kiln-pagination`）+ Modal/Drawer | [list-page.html](templates/list-page.html) |
| 插件设置 / API 凭证 / 策略 | `.kiln-shell` + `.kiln-split`（左栏 `form[data-kiln-unsaved-guard]` 分组 `.kiln-card` + `.kiln-save-bar`；右栏 `.kiln-kv--stacked` 状态卡 + 提示） | [settings-page.html](templates/settings-page.html) |
| 任务详情 / 审计单 / 抽屉协作 | `.kiln-shell` + `.kiln-breadcrumb` + `.kiln-split`（左栏进度/键值/时间线，右栏 `.kiln-kv--stacked` 摘要）+ 右编辑/大日志/左筛选 `.kiln-drawer` | [detail-drawer.html](templates/detail-drawer.html) |

### 第五步：正确接管动态 DOM 与异步生命周期
- **AJAX / REST 局部重绘**：替换旧 DOM 前调用 `KilnUI.destroy(oldNode)`，插入新 DOM 后对父容器调用 `KilnUI.init(host)`（幂等，自动绑定新控件并清理断连 Portal）。
- **弹窗 / 抽屉复用**：将弹窗与抽屉节点声明在局部刷新区域**外部**并复用同一实例；打开时传入触发按钮以保证关闭后焦点回退。
- **保存中防误关**：异步提交期间在弹窗根节点设置 `aria-busy="true"`，结束后清除；保存成功后先 `KilnUI.forms.markClean(form)` 再 `KilnUI.modal.close()`。
- **表单提交安全**：所有非提交按钮**必须显式写 `type="button"`**，防止放在 `<form>` 内时点击误提交。

---

## 3. 业务需求 → Kiln 组件强制映射表

遇到以下任意 UI 需求，**直接选用对应 Kiln 组件，禁止自行发明替代写法**：

| 业务需求 | 必须使用的 Kiln 组件 / 类名 | 手册入口 |
| --- | --- | --- |
| 页面标题、副标题、右上角主次操作、面包屑、二级导航 | `.kiln-page-header`、`.kiln-breadcrumb`、`.kiln-section-nav` | [SPEC §4.1](SPEC.md#41-布局与导航) |
| 多步初始化向导 | `.kiln-stepper` | [SPEC §4.1](SPEC.md#41-布局与导航) |
| 面板切换 / 视图切换 | `.kiln-tabs[data-kiln-tabs]`（或 `.kiln-tabs--pills`）、`.kiln-card__tabs[data-kiln-card-tabs]`（列表卡顶部一体化状态栏）、`.kiln-segmented[data-kiln-segmented]` | [SPEC §4.1](SPEC.md#41-布局与导航) |
| 折叠高级设置 / FAQ | `.kiln-disclosure-group` + `<details class="kiln-disclosure">` | [SPEC §4.1](SPEC.md#41-布局与导航) |
| 按钮、异步加载钮、拼接组、行级「⋯」菜单 | `.kiln-btn`（`--primary/secondary/ghost/danger/danger-solid/link`）、`.kiln-dropdown[data-kiln-dropdown]` | [SPEC §4.2](SPEC.md#42-操作与菜单) |
| 文本输入、前后缀单位、搜索框、密码显隐、只读一键复制 | `.kiln-input`、`.kiln-input-group`、`.kiln-search`、`.kiln-secret`、`.kiln-copyable` | [SPEC §4.3](SPEC.md#43-表单控件) |
| 增强下拉选择器 | `<select class="kiln-select" data-kiln-listbox>` | [SPEC §4.3](SPEC.md#43-表单控件) |
| 开关、复选、单选、选择卡片、设置项行、文件拖拽上传 | `.kiln-switch`、`.kiln-checkbox`、`.kiln-radio`、`.kiln-choice-cards`、`.kiln-setting-row`、`.kiln-dropzone` | [SPEC §4.3](SPEC.md#43-表单控件) |
| 指标卡、键值列表、无横线摘要卡、表格（排序/勾选/批量栏/分页/整行点击）、徽章、状态点、时间线、空状态 | `.kiln-stat-grid`、`.kiln-kv`、`.kiln-summary-grid`、`.kiln-section`、`.kiln-table`（`.kiln-table--clickable`）、`.kiln-badge`、`.kiln-status`、`.kiln-timeline`、`.kiln-empty` | [SPEC §4.4](SPEC.md#44-数据展示与表格) |
| 首次加载骨架、局部刷新遮罩、行内等待点、进度条 | `.kiln-loading-region`、`.kiln-skeleton`、`.kiln-loading-overlay`、`.kiln-loading-dots`、`.kiln-progress` | [SPEC 加载选型](SPEC.md#loading-patterns) |
| 页面提醒横幅、全局轻提示、弹窗、确认框、侧滑抽屉、气泡、提示 | `.kiln-notice`、`KilnUI.toast`、`.kiln-modal`、`KilnUI.confirm()`、`.kiln-drawer`、`.kiln-popover`、`data-kiln-tooltip` | [SPEC §4.5](SPEC.md#45-反馈与浮层) |
| 长表单脏改动吸底保存条 | `form[data-kiln-unsaved-guard]` + `.kiln-save-bar[data-kiln-save-bar]` | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |
| 关键词/排除规则多标签输入 | `.kiln-tag-input[data-kiln-tag-input]` | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |
| 301 重定向 / 固定术语表等动态映射行 | `.kiln-repeater[data-kiln-repeater]`（`--2col` / `--3col`） | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |
| 社交分享图 / Logo 选择槽、取色器、SERP 预览与字符计量条 | `.kiln-media-picker`、`.kiln-color`、`.kiln-serp`、`.kiln-meter` | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |

---

## 4. 禁止自造已有样式（AI 高频违例黑名单）

AI 在使用组件库时最常见的失控行为，是**跳过内置工具类与组件，随手写内联 `style` 或新建 `.my-plugin-*` 样式类重造轮子**。以下高频场景一律**严禁自造**，必须直接使用右侧 Kiln 类名：

| AI 常见自造写法（严禁出现） | 必须直接使用的 Kiln 内置写法 |
| --- | --- |
| 自定义纵向间距容器 / `style="margin-top: 16px"` / `margin-bottom: 24px` | `.kiln-stack`（`16px`）、`.kiln-stack--sm`（`8px`）、`.kiln-stack--lg`（`24px`） |
| 自定义横向 Flex 行 / 两端对齐 / 右对齐按钮行 / `style="display:flex;gap:8px"` | `.kiln-cluster`、`.kiln-cluster--between`、`.kiln-cluster--end`、`.kiln-btn-group`（`--end`） |
| 自定义多列网格 / 左右主从分栏 | `.kiln-grid`（2 列）、`.kiln-grid--3`、`.kiln-grid--4`、`.kiln-split`（右 `280px`）、`.kiln-split--sidebar-left`（左 `220px`） |
| 自定义白色容器 / 灰底次级面板 / 边框盒 | `.kiln-card`、`.kiln-card--subtle`、`.kiln-summary-grid` |
| 自定义页面标题栏 / 眉标 / 副标题 / 分节小标题 | `.kiln-page-header`（`__copy` + `.kiln-page-actions`）、`.kiln-kicker`、`.kiln-title`、`.kiln-subtitle`、`.kiln-section` + `.kiln-section__title` |
| 自定义状态胶囊 / 计数角标 / 状态圆点 | `.kiln-badge`（`--success/warning/danger/info/primary`）、`.kiln-card__tab-count`、`.kiln-status` |
| 自定义 KPI 数字卡 / 键值信息表 | `.kiln-stat-grid`（`--grouped`）、`.kiln-kv`（`--stacked`）、`.kiln-summary-grid` |
| 自定义表格筛选栏 / 批量操作栏 / 空状态 / 分页条 | `.kiln-filter-bar`、`.kiln-bulk-bar`、`.kiln-empty`、`.kiln-pagination` |
| 自定义表单行间距 / 左右开关设置行 / 字段错误红字 | `.kiln-field-group`、`.kiln-field`、`.kiln-setting-row`、`.kiln-hint`、`.kiln-error` |
| 自定义提示色文字 / 次要灰字 / `style="color:#666"` | `.kiln-text-muted`、`.kiln-text-subtle`、`.kiln-text-success`、`.kiln-text-warning`、`.kiln-text-danger` |
| 自定义等宽数字 / 代码字体 / 单行省略 / 屏幕阅读器隐藏 | `.kiln-num`、`.kiln-mono`、`.kiln-truncate`、`.kiln-sr-only` |
| 自定义代码展示块 / 密码显隐 / 一键复制只读框 | `.kiln-code-block`、`.kiln-secret`、`.kiln-copyable` |
| 自定义加载转圈 / 骨架屏 / 遮罩层 | `.kiln-btn.is-loading`、`.kiln-loading-region` + `.kiln-skeleton`、`.kiln-loading-overlay`、`.kiln-loading-dots` |
| 自定义横分割线 / `style="border-top:1px solid #eee"` | 优先用 `.kiln-section`（`24px` 留白）代替横线；确需分隔时只用 `<hr class="kiln-divider">` |

> **零自定义 CSS 原则**：标准设置页、列表页、概览页、详情抽屉页**完全不需要**额外编写布局或控件 CSS。若插件专属 CSS 文件超过 30 行（不含 `--kiln-primary*` 主题变量），必须逐行复查是否重复造了 Kiln 已有样式。

---

## 5. 视觉呼吸感、留白节奏与层级规范

Kiln UI 的克制与高级感来自**稳定的留白节奏、明确的表面层级与严格的信息密度上限**。AI 生成页面时必须守住以下 5 条视觉设计准则：

### 5.1 选对画幅宽度（拒绝把简单页面拉满全屏）
不要把所有页面一律塞进最宽容器，按信息宽度严格选用 `.kiln-shell` 变体：
- **单栏表单 / 向导 / 轻量配置**：`.kiln-shell--narrow`（`780px`）——防止输入框横贯整屏、视线扫读过长。
- **经营概览 / 仪表盘**：`.kiln-shell--dashboard`（`920px`）——指标卡与双栏摘要视觉最紧凑均衡。
- **标准列表 / 常规双栏设置 / 详情页**：`.kiln-shell`（`1040px`）——默认主力画幅。
- **多列宽表 / 对比管理页**：`.kiln-shell--wide`（`1280px`）——仅当表格确实需要 6 列左右宽展空间时启用。
- 说明文字保持短行宽（`.kiln-subtitle` 已内置 `max-width: 68ch`），禁止把大段说明写成横贯全屏的单行长句。

### 5.2 四级纵向呼吸节奏（遵循 4px 网格，禁止压扁内边距）
所有留白由 Kiln 布局类与组件自身承载，**禁止覆盖压扁默认 padding/gap**：
1. **微观内距（`4px ~ 8px`）**：标签与输入控件之间、图标与文案之间、按钮组相邻按钮之间（`.kiln-stack--sm`、`--kiln-space-1` ~ `--kiln-space-2`）。
2. **组件内节奏（`12px ~ 20px`）**：
   - 卡片内边距固定为 `.kiln-card__head`（`16px 20px`）与 `.kiln-card__body`（`20px`），**严禁**改小为 `8px/12px` 造成逼仄感。
   - 表单项间距使用 `.kiln-field-group`（`16px`），同级常规卡片堆叠使用 `.kiln-stack`（`16px`）。
3. **区块与分节呼吸（`24px`）**：
   - 页头到底部首个主区块（`.kiln-page-header` 自带 `24px` 下边距）。
   - 页面大区块之间使用 `.kiln-stack--lg`（`24px`）；抽屉/详情页各分节必须使用 `.kiln-section`（相邻分节自动保留 `24px` 留白）。
4. **画布外框呼吸（`32px ~ 40px`）**：
   - `.kiln-shell` 自带顶部 `32px`、底部 `40px`、左右最小 `20px` 边距，确保纯白卡片稳稳浮在冷雾底画布（`#f4f7f7`）之上，**严禁**手写 `margin: 0` 贴边铺满。

### 5.3 用留白和表面层级代替横线（去噪原则）
- **三级表面层级**：冷雾画布 `--kiln-bg-canvas`（`#f4f7f7`）→ 主卡片纯白 `--kiln-bg-surface`（`#ffffff`）→ 次级摘要/底栏微灰 `--kiln-bg-subtle`（`#f8fafa`）。不要随意叠加额外背景色块或重阴影。
- **少画分割线**：优先通过 `24px` 留白（`.kiln-section` / `.kiln-stack--lg`）或微灰底摘要卡（`.kiln-summary-grid`）划分逻辑组，**禁止**在每个表单项下方画 `<hr>` 或在抽屉里堆满贯穿横线。
- **三级圆角与边框**：严格保持控件 `6px` / 嵌套块与浮层 `8px` / 主卡片与弹窗 `10px`，不混用随意圆角。

### 5.4 信息密度上限与焦点克制（拒绝拥挤与视觉噪音）
- **一屏一主按钮**：同一操作区域（页头 `.kiln-page-actions`、卡片头、弹窗/抽屉底栏）**最多 1 个 `.kiln-btn--primary`**；其余动作降级为 `--secondary` / `--ghost`，3 个以上低频操作收进 `.kiln-dropdown`。
- **单卡字段上限**：每张设置卡片只聚焦 1 个业务主题，控制在 **3 ~ 6 个表单项**；超过 2 张配置卡的长设置页必须切分为 `.kiln-tabs--vertical.kiln-tabs--pills` 分组，防止超长滚动与左长右空。
- **单行指标上限**：`.kiln-stat-grid` 一行放 **3 ~ 4 个**核心指标，禁止硬塞 5 ~ 6 个导致大号数字换行折断。
- **表格列数上限**：主表格控制在 **4 ~ 6 列**（概览页/窄栏 ≤ 4 列）；次要字段（如更新时间、副说明、ID）合并进主副双行 `.kiln-table__cell-main` + `.kiln-table__cell-sub` 或收入点击整行（`.kiln-table--clickable`）打开的详情抽屉，避免表格横向溢出或单元格文字竖排挤压。

### 5.5 排版层级与数据对齐
- **六档整数字号**：页标题 `24px`（`.kiln-title`）→ 卡片标题 `16px`（`.kiln-card__title`）→ 正文/控件 `14px` → 表格/标签/小按钮 `13px` → 眉标/辅助说明/徽章 `12px`。**严禁**出现 `.5px` 字号或自造字号。
- **主次文字拉差**：主要信息用 `--kiln-text`，说明与辅助信息必须使用 `.kiln-text-muted` / `.kiln-text-subtle` / `.kiln-hint` 降噪，避免整屏全黑文字失去层次。
- **语义色克制**：绿/黄/红/蓝语义色仅用于 `.kiln-badge`、`.kiln-status`、`.kiln-notice` 与校验错误，禁止给整张普通卡片或整行表格铺高饱和彩色底。
- **等宽对齐**：数字/金额/计数/日期一律加 `.kiln-num`；Slug/ID/URL/API Key/钩子名一律加 `.kiln-mono`；可能超长的单行值加 `.kiln-truncate`。

---

## 6. 结构减法与零 CLS 质量红线（防止 AI 堆砌味）

AI 生成后台页面时最容易出现「盒子套盒子、控件重复、页面跳动」。所有产出页面必须满足以下 9 条红线：

1. **禁止盒中套盒**：
   - `.kiln-notice`、`.kiln-disclosure-group`、`.kiln-code-block`、`.kiln-serp`、`.kiln-stat-grid` 自带外框或表面层级，直接放在 `.kiln-shell` / `.kiln-stack` 画布上，**不得**再外包 `.kiln-card`。
2. **禁止重复操作入口**：
   - 长设置表单使用 `.kiln-save-bar` 吸底保存条时，**删除**卡片底部另一套「保存 / 还原」按钮。
   - 页头右上角（`.kiln-page-actions`）已有主操作时，侧栏不再堆叠同功能的「快捷操作」按钮卡。
3. **禁止空状态假按钮**：
   - 纯「无待办 / 无异常」空状态只放图标与简短说明，不塞无实际动作的按钮；仅当确实存在「新建」或「重置筛选」真实动作时才渲染 `.kiln-empty__actions`。
4. **避免内部滚动条**：
   - 弹窗与抽屉内展示日志、对照表或明细表时默认加 `data-density="compact"`，控制单屏高度，避免在常见笔记本高度（`~700px`）出现轻微溢出的嵌套滚动条。
5. **保持低层级与单职责卡片**：
   - 同一业务主题的表单控件归入同一张带清晰 `.kiln-card__head` 的卡片，不要为单个开关或小变体拆出碎片卡片，也不要把完全不相关的两块内容用硬分割线挤进同一张无头卡片。
6. **零布局抖动（Zero CLS）**：
   - 存在首次加载骨架切换的表格，必须给 `<table>` 加 `.kiln-table--fixed` 并用 `<colgroup>` 固定列宽，防止骨架与真实数据切换时表头左右横跳、行高塌陷。
   - `.kiln-tag-input` 若有服务端已有标签，优先由 PHP 在 `.kiln-tag-input__list` 中直出 `.kiln-tag[data-tag-val]`（`KilnUI` 初始化会自动接管，不重复渲染也不撑高输入框）。
7. **一体化列表卡优先，禁止状态条与卡片断层**：
   - 列表页按状态/类目筛选表格数据时，必须使用卡片顶部一体化 `.kiln-card__tabs[data-kiln-card-tabs]`（带计数微标）紧接 `.kiln-filter-bar` + `.kiln-table-wrap`，禁止把 `.kiln-segmented` 悬空飘在 `.kiln-card` 外侧。
   - 列表行进入详情/抽屉时，优先加 `.kiln-table--clickable` 与主副双行 `.kiln-table__cell-main` + `.kiln-table__cell-sub`，不要强迫运营只能点最右小按钮。
8. **抽屉与详情页降噪 + 底栏收口红线**：
   - 抽屉与弹窗内的主保存/提交按钮**必须统一收口到 `.kiln-drawer__foot` / `.kiln-modal__foot` 右侧**（取消/关闭在左，主操作在右），严禁把蓝色保存按钮孤零零飘在正文里而底栏只留一个「关闭」。`<form>` 可直接作为 `.kiln-drawer__panel` / `.kiln-modal__dialog` 的直接子元素包裹 `__body` 与 `__foot`。
   - 抽屉内基础元信息（4~8 项）优先使用无横线微灰底双列 `.kiln-summary-grid`，禁止堆砌满屏贯穿横线的 `.kiln-kv`；各分节使用 `.kiln-section`（自带 `24px` 呼吸留白与 `.kiln-section__title` 眉标层级），不要手写硬分割线。
9. **真实 WordPress 表单与通知防污染红线**：
   - 插件必须加载 `dist/css/kiln-ui.min.css` 和 `dist/css/kiln-ui-wp.min.css`（后者包含 `.wp-core-ui` 输入/搜索/文本域接管与状态保护），严禁在插件业务 CSS 中重新覆盖 `.kiln-input` 边框或圆角；表格行内紧凑输入使用 `.kiln-input--inline` / `.kiln-input-group--inline`。
   - 920px `.kiln-shell--dashboard` 的 `.kiln-split` 左栏禁止硬塞 5 列以上含长单号的宽表；多于 2 张配置卡的长设置页必须使用 `.kiln-tabs--vertical.kiln-tabs--pills` 分组，禁止造成左长右空。

---

## 7. 状态完整性、交互反馈与 WordPress 视口底线

避免只交付“有数据的理想态”或塞爆窄屏，所有后台页面必须守住以下精炼底线：

- **四态完整覆盖**：
  - **首次空态**：无数据时用 `.kiln-empty` 引导真实新建/配置动作，不放假按钮；
  - **筛选无结果态**：区别于首次空态，必须提供「重置筛选」动作；
  - **加载与防连点**：首屏读取用 `.kiln-skeleton`（表格必配 `.kiln-table--fixed`），局部刷新用 `.kiln-loading-overlay`，异步提交按钮加 `.is-loading` + `disabled`；
  - **错误与降级态**：给出明确原因与「重试」入口，表单失败必须保留用户输入。
- **表单校验与操作分级**：
  - 校验失败必须同步设置 `aria-invalid="true"` + `.kiln-error`，并将焦点移至首个出错控件；
  - 低风险改动直接生效 + `KilnUI.toast`；不可逆/破坏性操作（删除、清空、重置密钥）必须走 `await KilnUI.confirm({ danger: true })`；
  - Settings API 整页刷新后用 `.kiln-notice` 反馈；AJAX/REST 成功后用 `KilnUI.toast` + `KilnUI.forms.markClean(form)`。
- **WordPress 真实视口防撑爆**：
  - WP 后台在 `1280px` 屏幕扣掉 `160px` 侧栏后可用宽仅约 `1080px`；**禁止**给输入框、筛选器、卡片写死大固定像素宽（如 `width: 420px`），优先弹性列与 `min-width: 0`；
  - 长 URL、长订单号、API Key、邮箱必须配 `.kiln-truncate` 或 `overflow-wrap: anywhere`，防止顶破表格与双栏布局。
- **后台微文案 3 条硬规则**：
  - 按钮用简短动宾短语（≤ 4~6 字，如「保存设置」「新建规则」），禁止营销口吻；
  - 危险确认框写清受影响对象与是否可撤销，确认按钮用具体动词（「删除规则」而非笼统的「确定」）；
  - `.kiln-hint` 只说明格式、默认值或副作用，不复述字段标签本身。

---

## 8. 可直接复制到新 WordPress 插件的 AI 提示词模板

将下面这段规则直接粘贴到目标 WordPress 插件的 `AGENTS.md` 或你的首条开发指令中（把路径替换为本仓库实际位置）：

```markdown
## 后台 UI 严格规范（Kiln UI）

本插件所有 WordPress 后台界面必须严格使用 Kiln UI（路径：`/Users/xinxin/Dev/Projects/kiln-ui`）：
1. 开发前先按顺序阅读 Kiln UI 仓库的 `docs/AI-DEVELOPMENT-GUIDE.md`、`docs/INTEGRATION.md` 与 `docs/SPEC.md`。
2. 直接拷贝 `dist/css/`、`dist/js/`、`dist/icons/` 到本插件 `assets/kiln-ui/`，仅在插件专属后台页面按 hook 加载，禁止引入 Tailwind / Bootstrap / React / Vue / jQuery UI。
3. **禁止自造已有样式与内联 `style`**：布局、间距、卡片、徽章、表单、表格、空状态、文字色、等宽数字全部直接用 `.kiln-*` 内置类名，插件专属 CSS 仅覆盖 `--kiln-primary*`（确需极少数微调也必须 100% 复用 `--kiln-*` Token，禁止硬编码色值/圆角/像素间距）。
4. **保持视觉呼吸感与克制密度**：按页面内容选对 `.kiln-shell--narrow/dashboard/default/wide`，用 `.kiln-stack` / `.kiln-stack--lg` / `.kiln-section` 留白代替多余横线，禁止压扁卡片内边距；同一操作区最多 1 个 `.kiln-btn--primary`，单卡 3~6 个字段，主表 4~6 列，数字加 `.kiln-num`、代码加 `.kiln-mono`。
5. 独立后台页用 `.wrap.kiln-admin` + `.kiln-shell`，元框/列表列/分类表单用 `.kiln-admin.kiln-admin--embedded`；禁止杜撰类名与 49 个白名单之外的图标名；禁止使用原生 `alert()`/`confirm()`，统一使用 `KilnUI.confirm()` 与 `KilnUI.toast`。
6. AJAX 局部刷新前调用 `KilnUI.destroy()`、渲染后调用 `KilnUI.init()`；弹窗保存中设 `aria-busy="true"`；补齐空态/筛选无结果/加载/报错四态，遵守无盒中套盒、无重复保存栏、带骨架表格用 `.kiln-table--fixed` 等红线。
7. 交付前运行静态巡检：`node /Users/xinxin/Dev/Projects/kiln-ui/scripts/audit-plugin.mjs <本插件目录>`，确保 0 error 并逐条核对 warning。
```

---

## 9. 交付前 AI 自检清单（全部通过才能交付）

- [ ] **静态巡检通过**：已对目标插件目录执行 `node <kiln-ui-dir>/scripts/audit-plugin.mjs <plugin-dir>`，确保 **0 error**，且所有 warning 已逐条核对处理（严格模式可加 `--strict`）。
- [ ] **资源精确加载**：仅目标插件后台页加载核心、WP 适配和图标，其他 WordPress 原生后台页零加载、零样式污染。
- [ ] **零自造已有样式**：页面内所有按钮、输入框、下拉、开关、表格、提示、弹窗、抽屉、布局间距与文字色均为 `.kiln-*` 内置类名；未引入外部 UI 框架；未滥用内联 `style="..."` 拼布局；插件专属 CSS 无重复造轮子且未硬编码新色值/圆角/字号。
- [ ] **呼吸感与密度合规**：已按页面类型选用合适的 `.kiln-shell*` 宽度；未压扁卡片默认内边距；区块间通过 `.kiln-stack` / `.kiln-stack--lg` / `.kiln-section` 留白而非堆满横线；单操作区仅 1 个主按钮；指标卡每行 3~4 个、主表 4~6 列、数字已加 `.kiln-num`、代码已加 `.kiln-mono`。
- [ ] **四态与视口底线**：首次空态、筛选无结果（含重置）、加载防连点、报错重试均已覆盖；校验失败聚焦首个出错字段；窄屏与长字段无横向撑爆。
- [ ] **图标白名单校验**：页面所有 `#symbol` 均存在于 49 个内置图标白名单，无空白图标。
- [ ] **表单与交互完整**：非提交按钮全部写了 `type="button"`；真实保存、刷新读回、校验失败保留输入、AJAX 局部刷新后 `KilnUI.init()` 正常工作。
- [ ] **结构与布局整洁**：无盒中套盒、无重复保存入口、无空状态假按钮、弹窗明细表使用紧凑密度无多余内部滚动条、骨架切换与首屏加载无明显 CLS 抖动。
- [ ] **可访问与兼容**：弹窗/抽屉关闭后焦点回到触发按钮；键盘 `Escape` 逐层关闭浮层；未破坏 WordPress 原生复选框、下拉或管理员顶栏层级。
