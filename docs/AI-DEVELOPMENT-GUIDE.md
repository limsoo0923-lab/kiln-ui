# 使用 Kiln UI 开发 WordPress 插件后台 — AI Agent 严格执行指南

> **适用场景**：当你在任意 WordPress 插件仓库中开发或改造后台管理界面，且要求采用 **Kiln UI（v1.3.0）** 时，**必须严格遵循本指南**。
> **文档分工**：
> - 本文档（`docs/AI-DEVELOPMENT-GUIDE.md`）：定义**必须遵守的强制约束、组件选型映射、标准执行流程与交付验收清单**。
> - [接入步骤与 PHP 挂载](INTEGRATION.md) / [最小可运行插件示例](examples/kiln-example.php) / [PHP 助手类](wp-helper.php)：资源拷贝、WordPress Hook 精确匹配、Settings API 与嵌入原生页面写法。
> - [全组件代码与 API 手册](SPEC.md)：逐组件 HTML 标记、49 个图标白名单、自定义事件与 TypeScript API 签名。
> - `index.html` 与 `docs/templates/*.html`：仅供人类在浏览器中预览外观与交互，**禁止**将其中的模拟导航 `wp-sim.js`、示例定时器或硬编码假数据复制到真实插件中。

---

## 1. 核心禁令（严格使用 Kiln UI，违反即返工）

在目标 WordPress 插件中开发后台界面时，以下规则为**不可违背的硬约束**：

1. **禁止引入任何外部 UI 框架或图标库**：
   - 不得引入 Tailwind CSS、Bootstrap、Element、Ant Design、jQuery UI、Dashicons 替代品或 FontAwesome。
   - 不得手写自定义的按钮、输入框、开关、下拉、表格、弹窗、抽屉、Toast、Tab 样式去覆盖或替代 Kiln UI。
2. **禁止自定义与 Kiln 组件重叠的 CSS**：
   - 凡是 [组件映射表](#3-业务需求--kiln-组件强制映射表) 中已存在的控件与布局，**必须直接使用 `.kiln-*` 类名**。
   - 宿主插件专属样式表（`my-plugin-admin.css`）仅允许做两件事：
     1. 在插件根类上覆盖 `--kiln-primary*` 主题主色变量；
     2. 极少数 Kiln 未提供的业务专属布局微调（且必须复用 `--kiln-space-*`、`--kiln-border`、`--kiln-radius-*`、`--kiln-text-*` Token，不得硬编码新色值、新圆角或 `.5px` 字号）。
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
cp -R "<kiln-ui-dir>/dist/css" "<kiln-ui-dir>/dist/js" "<kiln-ui-dir>/dist/icons" "<plugin-dir>/assets/kiln-ui/"
```

> 保持相对路径不变后，`kiln-ui.min.js` 会自动定位 `../icons/kiln-ui.svg`。如目标插件使用自定义目录或 CDN 重写，必须在库脚本加载后、组件交互前调用 `KilnUI.configure({ spriteUrl })`。

### 第三步：精确注册资源与 PHP 渲染外壳
- 参照 [最小插件示例](examples/kiln-example.php) 或复制并按插件命名空间改写 [PHP 助手类](wp-helper.php)（**必须更改类名或放入插件命名空间，统一使用插件专属资源 handle**，避免多插件类名冲突）。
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
| 面板切换 / 视图切换 | `.kiln-tabs[data-kiln-tabs]`（或 `.kiln-tabs--pills`）、`.kiln-segmented[data-kiln-segmented]` | [SPEC §4.1](SPEC.md#41-布局与导航) |
| 折叠高级设置 / FAQ | `.kiln-disclosure-group` + `<details class="kiln-disclosure">` | [SPEC §4.1](SPEC.md#41-布局与导航) |
| 按钮、异步加载钮、拼接组、行级「⋯」菜单 | `.kiln-btn`（`--primary/secondary/ghost/danger/danger-solid/link`）、`.kiln-dropdown[data-kiln-dropdown]` | [SPEC §4.2](SPEC.md#42-操作与菜单) |
| 文本输入、前后缀单位、搜索框、密码显隐、只读一键复制 | `.kiln-input`、`.kiln-input-group`、`.kiln-search`、`.kiln-secret`、`.kiln-copyable` | [SPEC §4.3](SPEC.md#43-表单控件) |
| 增强下拉选择器 | `<select class="kiln-select" data-kiln-listbox>` | [SPEC §4.3](SPEC.md#43-表单控件) |
| 开关、复选、单选、选择卡片、设置项行、文件拖拽上传 | `.kiln-switch`、`.kiln-checkbox`、`.kiln-radio`、`.kiln-choice-cards`、`.kiln-setting-row`、`.kiln-dropzone` | [SPEC §4.3](SPEC.md#43-表单控件) |
| 指标卡、键值列表、表格（排序/勾选/批量栏/分页）、徽章、状态点、时间线、空状态 | `.kiln-stat-grid`、`.kiln-kv`、`.kiln-table`、`.kiln-badge`、`.kiln-status`、`.kiln-timeline`、`.kiln-empty` | [SPEC §4.4](SPEC.md#44-数据展示与表格) |
| 首次加载骨架、局部刷新遮罩、行内等待点、进度条 | `.kiln-loading-region`、`.kiln-skeleton`、`.kiln-loading-overlay`、`.kiln-loading-dots`、`.kiln-progress` | [SPEC 加载选型](SPEC.md#loading-patterns) |
| 页面提醒横幅、全局轻提示、弹窗、确认框、侧滑抽屉、气泡、提示 | `.kiln-notice`、`KilnUI.toast`、`.kiln-modal`、`KilnUI.confirm()`、`.kiln-drawer`、`.kiln-popover`、`data-kiln-tooltip` | [SPEC §4.5](SPEC.md#45-反馈与浮层) |
| 长表单脏改动吸底保存条 | `form[data-kiln-unsaved-guard]` + `.kiln-save-bar[data-kiln-save-bar]` | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |
| 关键词/排除规则多标签输入 | `.kiln-tag-input[data-kiln-tag-input]` | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |
| 301 重定向 / 固定术语表等动态映射行 | `.kiln-repeater[data-kiln-repeater]`（`--2col` / `--3col`） | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |
| 社交分享图 / Logo 选择槽、取色器、SERP 预览与字符计量条 | `.kiln-media-picker`、`.kiln-color`、`.kiln-serp`、`.kiln-meter` | [SPEC §4.6](SPEC.md#46-seo-与本地化插件高频组件) |

---

## 4. 结构减法与零 CLS 质量红线（防止 AI 堆砌味）

AI 生成后台页面时最容易出现「盒子套盒子、控件重复、页面跳动」。所有产出页面必须满足以下 6 条红线：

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

---

## 5. 可直接复制到新 WordPress 插件的 AI 提示词模板

将下面这段规则直接粘贴到目标 WordPress 插件的 `AGENTS.md` 或你的首条开发指令中（把路径替换为本仓库实际位置）：

```markdown
## 后台 UI 严格规范（Kiln UI）

本插件所有 WordPress 后台界面必须严格使用 Kiln UI（路径：`/Users/xinxin/Dev/Projects/kiln-ui`）：
1. 开发前先按顺序阅读 Kiln UI 仓库的 `docs/AI-DEVELOPMENT-GUIDE.md`、`docs/INTEGRATION.md` 与 `docs/SPEC.md`。
2. 直接拷贝 `dist/css/`、`dist/js/`、`dist/icons/` 到本插件 `assets/kiln-ui/`，仅在插件专属后台页面按 hook 加载，禁止引入 Tailwind / Bootstrap / React / Vue / jQuery UI 或手写与 `.kiln-*` 重叠的控件样式。
3. 独立后台页用 `.wrap.kiln-admin` + `.kiln-shell`，元框/列表列/分类表单用 `.kiln-admin.kiln-admin--embedded`；品牌主色只允许覆盖 `--kiln-primary*` 变量。
4. 禁止杜撰组件类名与 49 个白名单之外的图标名；禁止使用原生 `alert()`/`confirm()`，统一使用 `KilnUI.confirm()` 与 `KilnUI.toast`。
5. AJAX 局部刷新前调用 `KilnUI.destroy()`、渲染后调用 `KilnUI.init()`；弹窗保存中设 `aria-busy="true"`；遵守无盒中套盒、无重复保存栏、无空状态假按钮、带骨架表格用 `.kiln-table--fixed` 等质量红线。
```

---

## 6. 交付前 AI 自检清单（全部通过才能交付）

- [ ] **资源精确加载**：仅目标插件后台页请求了 `kiln-ui.min.css` / `kiln-ui.min.js` / `kiln-ui.svg`，其他 WordPress 原生后台页零加载、零样式污染。
- [ ] **严格复用组件**：页面内所有按钮、输入框、下拉、开关、表格、提示、弹窗、抽屉均为 `.kiln-*` 组件，未手写重复控件 CSS，未引入外部 UI 框架。
- [ ] **图标白名单校验**：页面所有 `#symbol` 均存在于 49 个内置图标白名单，无空白图标。
- [ ] **表单与交互完整**：非提交按钮全部写了 `type="button"`；真实保存、刷新读回、校验失败保留输入、AJAX 局部刷新后 `KilnUI.init()` 正常工作。
- [ ] **结构与布局整洁**：无盒中套盒、无重复保存入口、无空状态假按钮、弹窗明细表使用紧凑密度无多余内部滚动条、骨架切换与首屏加载无明显 CLS 抖动。
- [ ] **可访问与兼容**：弹窗/抽屉关闭后焦点回到触发按钮；键盘 `Escape` 逐层关闭浮层；未破坏 WordPress 原生复选框、下拉或管理员顶栏层级。
