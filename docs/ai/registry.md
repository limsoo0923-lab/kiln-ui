# 按业务任务选择 Kiln UI

[AI 总入口](../../AGENTS.md) · [公开用法与接口](../SPEC.md) · [双宿主挂载](../INTEGRATION.md)

适用 **2.0.0**。下方 31 个主题按业务意图定位，直接标注 [SPEC](../SPEC.md) 的对应行号区间，便于按需切片读取（勿在编码时整篇吞入 `index.html`）。[接口索引](public.json)中的 `classes` 为公共类，`wpOnly` 为 WP 适配类，`internal` 为运行时生成、禁止手写的节点（仅在静态审计报未知类名/属性时按需核对）。图标以[随包 SVG](../../dist/icons/kiln-ui.svg)的 symbol 为准。

## 先判断页面和宿主

| 意图 | 默认组合（对照 12 页完整商城后台样板） | 换方案的信号 |
|---|---|---|
| 快速了解全局状态与异常 | [经营概览](../templates/dashboard.html)与[财务对账](../templates/finance.html)的指标卡、待办列表、空待办与收支流水 | 大量筛选或批处理转列表。无异常不加虚假快捷按钮 |
| 找到并处理一批记录 | [订单管理](../templates/list-page.html)、[商品管理](../templates/products.html)与[售后维权](../templates/refunds.html)的状态页签、筛选、自适应表、批量栏 | 单条查看移到抽屉。首页、列表与抽屉不重复提供同一主操作 |
| 追踪流程、前后对照与多抽屉协作 | [订单详情](../templates/detail-drawer.html)的步骤条、变更对比、时间线、抽屉与打印弹窗 | 一个低风险字段可行内编辑。独立短决策用弹窗，多组关联编辑与预览转工作台 |
| 边改配置边看实时渲染效果 | [商品发布工作台](../templates/workbench.html)的 `.kiln-workbench` + `data-kiln-workbench`（详见 [规范 L191–225](../SPEC.md)）与[营销公告](../templates/marketing.html) | 改单条备注留在抽屉。窄屏切预览保留同一份草稿，吸顶编辑栏只提供一处保存 |
| 修改多分组系统策略 | [店铺与支付物流设置](../templates/settings-page.html)的垂直胶囊分组、动态规则行与吸底保存条，或[分类与库存](../templates/categories.html) | 简单表单用 `.kiln-shell--narrow` 单栏，已有编辑顶栏保存时不叠加吸底保存条 |
| 横向比对版本配额或角色权限 | [客户与 VIP 对比矩阵](../templates/compare.html)的 `data-kiln-table="compare"` 首列固定矩阵 | 逐条操作记录改用 `adaptive` 管理表 |
| 从零搭建现代 Web Admin 外壳 | [App Shell（SPEC L139–187）](../SPEC.md)（`.kiln-app`）提供可折叠侧栏、面包屑顶栏与移动抽屉菜单 | 已有 Web Admin 外壳只接内容区 `.kiln-admin`。WordPress 复用原生菜单 |
| 独立后台登录与 403 / 404 / 503 | [员工权限与登录页](../templates/entry-states.html)及 [独立入口（SPEC L227–253）](../SPEC.md) 的 `.kiln-entry` | 仅限独立现代 Web Admin。局部请求失败用页内 Notice，WordPress 沿用宿主登录 |

Web 复用已有外壳，WP 使用原生菜单。元框内不嵌套宿主表单。适配层管理顶栏与背景，组件负责内部行为，项目负责业务权限、数据、路由和异步结果。所有交互都要检查可读名称、Tab 顺序、焦点可见、减少动态效果和触摸可达。

## 布局、导航与操作

| 任务及 SPEC 行号 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [颜色、间距、排版](../SPEC.md) §2（`L69–98`） | --kiln-* 变量、.kiln-stack、.kiln-cluster（--end）、.kiln-split（--sidebar-left）、.kiln-divider、.kiln-kicker、.kiln-text-* | 现有布局可组合时不写私有间距。主色限项目根，检查浮层主题 |
| [动作图标](../SPEC.md) §3（`L102–129`） | .kiln-icon 与随包 SVG 白名单 | 找不到对应图标时保留文字并反馈。纯图标按钮提供可读名称 |
| [标题、面包屑、画幅](../SPEC.md) §2、4.1（`L83–98` / `L255–302`） | .kiln-shell、.kiln-page-header、.kiln-breadcrumb、.kiln-editor-bar | 页头不能提供完整应用外壳。检查标题唯一、吸顶不多占空间 |
| [步骤、向导](../SPEC.md) §4.1（`L304–321`） | .kiln-stepper（--compact / --vertical）、.kiln-stepper__btn、.kiln-stepper__desc | 有先后顺序才用，短流程加 --compact，抽屉/带说明审批流加 --vertical；异常态用 is-warning / is-error，项目负责步骤校验与返回后保留内容 |
| [切换内容区](../SPEC.md) §4.1（`L323–348`） | .kiln-tabs 与 data-kiln-tabs | 同表筛选改用卡片页签。方向键可达，错误字段所在面板可打开 |
| [高级选项、折叠说明](../SPEC.md) §4.1（`L350–361`） | .kiln-disclosure、.kiln-disclosure-group | 不隐藏必填错误。检查展开状态及键盘切换 |
| [提交、取消、危险操作](../SPEC.md) §4.2（`L365–380`） | .kiln-btn、.kiln-btn-group | 导航用链接。操作区一个主按钮，明确提交类型，忙碌期防重复 |
| [更多操作、行菜单](../SPEC.md) §4.2（`L382–396`） | .kiln-dropdown 与 data-kiln-dropdown | 表单选值用 Listbox。Esc 返回触发器，主操作不依赖悬停 |

## 输入与配置

| 任务及 SPEC 行号 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [搜索、备注、字段错误、AI 辅助](../SPEC.md) §4.3（`L400–439` / `L499–544`） | .kiln-search、.kiln-input、.kiln-textarea（--mono）、.kiln-ai-field | 长备注用多行，AI 润色/翻译挂 `data-kiln-ai-field`（支持加载态与撤销），错误与字段关联，提交失败保留输入 |
| [凭证显隐、复制](../SPEC.md) §4.3（`L441–456`） | .kiln-secret、.kiln-copyable、KilnUI.copy | 复制失败有提示。禁止在截图、日志或提示里展示密钥 |
| [固定选项单选](../SPEC.md) §4.3（`L458–468`） | .kiln-select（--sm）与 data-kiln-listbox | 选项很多且需检索时换 Combobox。核对键盘、禁用项及实际提交值 |
| [可搜索单选或多选](../SPEC.md) §4.6（`L1159–1168`） | data-kiln-combobox | 自由添加关键词用标签输入。核对清除、无匹配和原字段同步。远端查询由业务负责 |
| [开关、单选、复选](../SPEC.md) §4.3（`L470–497`） | .kiln-switch、.kiln-radio、.kiln-checkbox、.kiln-choice-cards | 开关表达独立布尔值，互斥策略用单选。检查关闭值、名称和只读状态 |
| [少量互斥视图](../SPEC.md) §4.3（`L546–553`） | .kiln-segmented 与 data-kiln-segmented | 选项过长改下拉。选中状态可识别，缩窄后操作可达 |
| [拖放文件、日期区间](../SPEC.md) §4.3（`L555–576`） | .kiln-dropzone、.kiln-date-range（--sm）与 data-kiln-date-range | 上传与校验归项目；日期区间含快捷预设与跨度角标，检查清空与提交值 |
| [关键词、例外词](../SPEC.md) §4.6（`L1055–1063`） | .kiln-tag-input 与 data-kiln-tag-input | 固定词表优先搜索多选。核对重复、键盘删除、原位撤回与提交值 |
| [重复字段、规则映射](../SPEC.md) §4.6（`L1065–1090`） | .kiln-repeater 与 data-kiln-repeater | 单组配置无需可增删行。检查上下限、删除后焦点及序列化 |
| [图片、颜色、图集、手机预览](../SPEC.md) §4.6（`L1092–1130` / `L1152–1157`） | .kiln-media-picker（--square/--checker/--avatar/--cover）、.kiln-color、.kiln-gallery-grid[data-kiln-gallery]、.kiln-phone | 横条/元框用默认，透明 Logo 加 `--checker`，文章头图加 `--cover`，多图拖拽排序加 `data-kiln-gallery`；WP 走 `wp.media`，Web 监听 `kiln:media-pick` |
| [保存保护、搜索预览](../SPEC.md) §4.6（`L1037–1053` / `L1132–1150`） | data-kiln-unsaved-guard、.kiln-save-bar、.kiln-serp、.kiln-meter | 保存保护可单用，搜索预览仅限相关业务。成功回读后更新基准，取消保留草稿 |

## 数据与状态

| 任务及 SPEC 行号 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [分组、摘要、同表筛选、卡片列表](../SPEC.md) §4.4（`L580–619`） | .kiln-card、.kiln-kv、.kiln-summary-grid、.kiln-card__tabs、.kiln-card-list、.kiln-meta-list | 简单属性用键值，一张表切状态用卡片页签，待办/状态清单用 `.kiln-card-list`（严禁外包 `.kiln-card__body`），页脚摘要用 `.kiln-meta-list` |
| [关键数字](../SPEC.md) §4.4（`L621–637`） | .kiln-stat-grid、.kiln-stat | 逐条比较改表格。范围、单位、时间明确，未知值不能写成零 |
| [多行比较、选择、分页、行内编辑](../SPEC.md) §4.4（`L639–700` / `L813–817`） | .kiln-table、data-kiln-table-select、.kiln-bulk-bar、.kiln-pagination、.kiln-quiet-group | 服务端分页不做单页假排序。行内安静改价/库存用 `.kiln-quiet-group`。按行 ID 处理选择，快速反选与窄容器要复测 |
| [状态、标签、头像](../SPEC.md) §4.4（`L702–722`） | .kiln-badge（--sm）、.kiln-status、.kiln-tag、.kiln-avatar | 状态带文字，不只靠颜色。标签展示与可编辑标签输入分开 |
| [首次加载、刷新、批处理](../SPEC.md) §4.4、4.6（`L724–811` / `L1170–1176`） | .kiln-skeleton（-media/-stack）、.kiln-loading-overlay、.kiln-progress、.kiln-batch | 首次加载用语义骨架，刷新保留原内容。进度未知不编百分比，部分失败列出可重试项 |
| [历史、空白页、代码块](../SPEC.md) §4.4（`L818–850`） | .kiln-timeline、.kiln-empty、.kiln-code-block | 无匹配可重置，无数据只给真实动作。代码块自带外框勿外包卡片 |
| [对照、审计日志](../SPEC.md) §4.6（`L1170–1176`） | .kiln-diff、.kiln-log | 简单属性对比可用键值或表格。保留前后语义，长行可读且脱敏 |

## 反馈与浮层

| 任务及 SPEC 行号 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [持续提醒、失败恢复](../SPEC.md) §4.5（`L854–866`） | .kiln-notice | 字段错误靠近字段，严重异常持续可见。WP 不接管外部原生通知 |
| [轻提示、等待后更新](../SPEC.md) §4.5（`L868–898`） | KilnUI.toast.show、update、dismiss、clear | 可恢复错误仍有页内路径，同一任务更新原提示，关闭后旧回执不重弹 |
| [确认、短表单、图片放大](../SPEC.md) §4.5（`L900–961` / `L986–993`） | KilnUI.confirm、prompt、modal、lightbox | 对照列表用抽屉。危险操作先讲范围，取消优先，忙碌保护，Esc 逐层关并归还焦点 |
| [详情、上下文编辑](../SPEC.md) §4.5（`L963–984`） | data-kiln-drawer-open、KilnUI.drawer.requestClose | 多组复杂编辑转独立页。检查记录 ID、未保存保护、关闭后列表位置 |
| [辅助解释、轻量交互](../SPEC.md) §4.5（`L995–1008`） | data-kiln-tooltip、.kiln-popover | 简短说明用提示，含交互用气泡。必读信息直接展示，触屏与键盘都能访问 |
| [全局跳转、命令面板](../SPEC.md) §4.5（`L1009–1033`） | .kiln-command、data-kiln-command、KilnUI.command | 支持 `⌘K` / `Ctrl+K` 呼出、方向键选择与 Esc 关闭归还焦点 |

## 容易混淆的 43 个变体

下列前 39 项是组合在对应基础类上的公开修饰类，最后 4 项仅用于识别运行时输出。其他名称按需查[完整索引](public.json)。基于当前构建的名称、选择器和接口复核，行为还要按业务场景验收。

| 任务及 SPEC 行号 | 可查的准确名称 | 用法与反例 |
|---|---|---|
| [头像和标签（L702–722）](../SPEC.md) | `kiln-avatar--lg`、`kiln-avatar--square`、`kiln-badge--sm`、`kiln-badge--danger`、`kiln-badge--info`、`kiln-badge--warning` | 大头像 44px，方头像适合品牌。徽章表达离散语义，不能只给颜色 |
| [批量任务（L1170–1176）](../SPEC.md) | `kiln-batch__metric--danger`、`kiln-batch__metric--success`、`kiln-batch__metric--warning` | 加在单项统计上。失败数须与实际回执一致 |
| [字段和节奏（L83–98 / L400–439）](../SPEC.md) | `kiln-form-row--2-1`、`kiln-form-row--3`、`kiln-form-row--inline-action`、`kiln-stack--lg`、`kiln-stack--sm`、`kiln-cluster--end`、`kiln-split--sidebar-left` | 两列主次、三列、行尾操作三选一。大分组用 24px，紧密关联用 8px，窄容器核对换行 |
| [卡片与属性（L580–619）](../SPEC.md) | `kiln-card__actions--nowrap`、`kiln-kv--stacked`、`kiln-summary-grid--3col`、`kiln-summary-grid--plain`、`kiln-summary-grid__item--span` | 短操作才阻止换行。侧栏键值上下排，长值跨列。无底色摘要不额外套卡 |
| [详情抽屉（L963–984）](../SPEC.md) | `kiln-drawer--sm`（380px）、`kiln-drawer--md`（540px）、`kiln-drawer--lg`（640px）、`kiln-drawer__banner--warning` | 最后一项用于抽屉内警示条。多组复杂编辑转工作台 |
| [日志（L1170–1176）](../SPEC.md) | `kiln-log__row--error`、`kiln-log__row--success`、`kiln-log__row--warning` | 按条目标记级别，不暴露凭据和业务原文 |
| [通知（L854–866）](../SPEC.md) | `kiln-notice--danger`、`kiln-notice--info`、`kiln-notice--success` | 持续异常给恢复路径。短暂成功才考虑 Toast |
| [进度与骨架（L788–811）](../SPEC.md) | `kiln-progress--danger`、`kiln-progress--warning`、`kiln-skeleton--circle`、`kiln-skeleton--pill`、`kiln-skeleton--text`、`kiln-skeleton--title`、`kiln-spinner--lg` | 失败和警告反映真实状态。按最终形状占位。局部刷新保留内容 |
| [状态（L702–722）](../SPEC.md) | `kiln-status--danger`、`kiln-status--info`、`kiln-status--neutral` | 状态点配可读文本。未知状态不能当作成功 |
| [表格（L639–700）](../SPEC.md) | `kiln-table--fixed` | 配合 colgroup 控制列宽。自适应另用表格模式，不要靠固定列宽裁掉按钮 |
| [轻提示（L868–898）](../SPEC.md) | `kiln-toast--error`、`kiln-toast--loading`、`kiln-toast--success`、`kiln-toast--warning` | **内部输出，禁止手写**。调用 `KilnUI.toast.show({ type, title })`，type 取对应语义，等待任务用返回 ID 更新 |

## 能力边界与待补项

- **动态挂载**　按 [SPEC §5（L1178–1298）](../SPEC.md) 与[随包脚本](../../dist/js/kiln-ui.js)核对 KilnUI.configure、getI18n、init、destroy、syncTheme、command、forms.isDirty 和 forms.markClean。局部替换后验证监听与浮层回收。不要直接依赖内部节点或未公开事件。
- **表格专项**　管理表优先智能折叠，宽度不足转多行列表。报表横向对照，嵌入短表优先紧凑。[管理表（SPEC L639–700）](../SPEC.md)用 `data-kiln-table="adaptive"`，金额等对照用 `data-kiln-table="compare"`，短表可加 `data-density="compact"`。禁止编造属性、另写响应式表格 CSS、复制手机端表格或隐藏主操作。记录容器宽度、排序、选中 ID、草稿和焦点。
- **版本核实**　接入前先核对目标项目 `dist/manifest.json` 的 `version` 与 `buildId`；旧版 1.3.0 无清单文件，未升级构建前不得调用 2.0 新增接口。
- **公开程度**　示例页的模拟路由、WP 模拟壳、计时成功提示及内部生成结构不可当作公共组件。起止日期区间选择优先用 `.kiln-date-range` + `data-kiln-date-range`（或两个原生日期字段），新增缺口登记见[反哺流程](feedback.md)。
