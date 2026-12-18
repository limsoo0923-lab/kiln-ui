# 按业务任务选择 Kiln UI

[接入入口与缺口处理](start.md) · [公开用法与接口](../SPEC.md) · [双端执行规范](../AI-DEVELOPMENT-GUIDE.md)

适用 **2.0.0-dev.5**。下方 31 个主题按业务意图定位，主题链接指向预览。章节号对应 [SPEC](../SPEC.md) 的用法章节。[接口索引](public.json)中的 `classes` 为公共类，`wpOnly` 为 WP 适配类，`internal` 为运行时生成、禁止手写的节点。`attributes` 列出公开属性，`values` 只列静态审计支持的枚举，其他参数查手册。图标以[随包 SVG](../../dist/icons/kiln-ui.svg)的 symbol 为准。

## 先判断页面和宿主

| 意图 | 默认组合 | 换方案的信号 |
|---|---|---|
| 快速了解异常 | [概览](../templates/dashboard.html)的分组指标、待办与近期记录 | 大量筛选或批处理转列表。无异常不加虚假快捷按钮 |
| 找到并处理一批记录 | [列表](../templates/list-page.html)的筛选、表格、批量栏、分页 | 单条查看移到抽屉。首页、列表与抽屉不重复提供同一主操作 |
| 对照列表处理单条记录 | [详情](../templates/detail-drawer.html)的抽屉、键值摘要与表单 | 一个低风险字段可行内编辑。独立短决策用弹窗，多组关联字段或预览用独立编辑页 |
| 修改策略 | [设置](../templates/settings-page.html)的字段组、变更检测、一个保存区 | 简单表单缩窄画幅，复杂设置再分组。已有编辑顶栏保存时不加吸底保存条 |
| 从零搭后台 | [App Shell](../SPEC.md#app-shell) 提供一套侧栏、移动菜单与页头 | 已有 Web 外壳只接内容。WP 使用原生菜单。权限、路由由宿主控制 |
| 编辑复杂内容和预览 | [工作台](../SPEC.md#workbench)的 `.kiln-workbench` + `data-kiln-workbench` | 改单条备注留在抽屉。切预览保留同一份草稿，顶栏只保存一次 |
| 登录、拒绝访问、未知页面或服务失败 | [独立入口](../examples/entry.php)的 `.kiln-entry` | 仅限独立 Web。局部失败用页内通知，WP 不另做登录 |

Web 复用已有外壳，WP 使用原生菜单。元框内不嵌套宿主表单。适配层管理顶栏与背景，组件负责内部行为，项目负责业务权限、数据、路由和异步结果。所有交互都要检查可读名称、Tab 顺序、焦点可见、减少动态效果和触摸可达。

## 布局、导航与操作

| 任务及预览 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [颜色、间距、排版](../../index.html#tokens) §2 | --kiln-* 变量、.kiln-stack、.kiln-cluster | 现有布局可组合时不写私有间距。主色限项目根，检查浮层主题 |
| [动作图标](../../index.html#icons) §3 | .kiln-icon 与随包 SVG 白名单 | 找不到对应图标时保留文字并反馈。纯图标按钮提供可读名称 |
| [标题、面包屑、画幅](../../index.html#shell) §2、4.1 | .kiln-shell、.kiln-page-header、.kiln-breadcrumb、.kiln-editor-bar | 页头不能提供完整应用外壳。检查标题唯一、吸顶不多占空间 |
| [步骤、向导](../../index.html#stepper) §4.1 | .kiln-stepper | 有先后顺序才用。项目负责步骤校验与返回后保留内容 |
| [切换内容区](../../index.html#tabs) §4.1 | .kiln-tabs 与 data-kiln-tabs | 同表筛选改用卡片页签。方向键可达，错误字段所在面板可打开 |
| [高级选项、折叠说明](../../index.html#disclosure) §4.1 | .kiln-disclosure、.kiln-disclosure-group | 不隐藏必填错误。检查展开状态及键盘切换 |
| [提交、取消、危险操作](../../index.html#button) §4.2 | .kiln-btn、.kiln-btn-group | 导航用链接。操作区一个主按钮，明确提交类型，忙碌期防重复 |
| [更多操作、行菜单](../../index.html#dropdown) §4.2 | .kiln-dropdown 与 data-kiln-dropdown | 表单选值用 Listbox。Esc 返回触发器，主操作不依赖悬停 |

## 输入与配置

| 任务及预览 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [搜索、备注、字段错误](../../index.html#input) §4.3 | .kiln-search、.kiln-input、.kiln-textarea | 长备注用多行，错误与字段关联，提交失败保留输入 |
| [凭证显隐、复制](../../index.html#secret-copy) §4.3 | .kiln-secret、.kiln-copyable、KilnUI.copy | 复制失败有提示。禁止在截图、日志或提示里展示密钥 |
| [固定选项单选](../../index.html#listbox) §4.3 | .kiln-select 与 data-kiln-listbox | 选项很多且需检索时换 Combobox。核对键盘、禁用项及实际提交值 |
| [可搜索单选或多选](../../index.html#combobox) §4.6 | data-kiln-combobox | 自由添加关键词用标签输入。核对清除、无匹配和原字段同步。远端查询由业务负责 |
| [开关、单选、复选](../../index.html#choice) §4.3 | .kiln-switch、.kiln-radio、.kiln-checkbox、.kiln-choice-cards | 开关表达独立布尔值，互斥策略用单选。检查关闭值、名称和只读状态 |
| [少量互斥视图](../../index.html#segmented) §4.3 | .kiln-segmented 与 data-kiln-segmented | 选项过长改下拉。选中状态可识别，缩窄后操作可达 |
| [拖放文件](../../index.html#dropzone) §4.3 | .kiln-dropzone 与 data-kiln-dropzone | 提供点击选取。上传、校验与重试归项目，本地预览不代表上传成功 |
| [关键词、例外词](../../index.html#tag-input) §4.6 | .kiln-tag-input 与 data-kiln-tag-input | 固定词表优先搜索多选。核对重复、键盘删除与提交值 |
| [重复字段、规则映射](../../index.html#repeater) §4.6 | .kiln-repeater 与 data-kiln-repeater | 单组配置无需可增删行。检查上下限、删除后焦点及序列化 |
| [图片、颜色、图集](../../index.html#media-color) §4.6 | .kiln-media-picker、.kiln-color、.kiln-gallery-grid | WP 核实媒体依赖，Web 绑定自有选择流程。裁切、顺序与持久化不能从展示推断 |
| [保存保护、搜索预览](../../index.html#seo-savebar) §4.6 | data-kiln-unsaved-guard、.kiln-save-bar、.kiln-serp、.kiln-meter | 保存保护可单用，SEO 预览仅限相关业务。成功回读后更新基准，取消保留草稿 |

## 数据与状态

| 任务及预览 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [分组、摘要、同表筛选](../../index.html#card) §4.4 | .kiln-card、.kiln-kv、.kiln-summary-grid、.kiln-card__tabs | 简单属性用键值，一张表切状态用卡片页签。控制嵌套，切条件同步页码与计数 |
| [关键数字](../../index.html#stat) §4.4 | .kiln-stat-grid、.kiln-stat | 逐条比较改表格。范围、单位、时间明确，未知值不能写成零 |
| [多行比较、选择、分页](../../index.html#table) §4.4 | .kiln-table、data-kiln-table-select、.kiln-bulk-bar、.kiln-pagination | 服务端分页不做单页假排序。按行 ID 处理选择，快速反选与窄容器要复测 |
| [状态、标签、头像](../../index.html#badge) §4.4 | .kiln-badge、.kiln-status、.kiln-tag、.kiln-avatar | 状态带文字，不只靠颜色。标签展示与可编辑标签输入分开 |
| [首次加载、刷新、批处理](../../index.html#progress) §4.4、4.6 | .kiln-skeleton、.kiln-loading-overlay、.kiln-progress、.kiln-batch | 首次加载用骨架，刷新保留原内容。进度未知不编百分比，部分失败列出可重试项 |
| [历史、空白页](../../index.html#timeline) §4.4 | .kiln-timeline、.kiln-empty | 无匹配可重置，无数据只给真实动作。错误与无权限不能当作空数据 |
| [对照、审计日志](../../index.html#diff-log) §4.6 | .kiln-diff、.kiln-log | 简单属性对比可用键值或表格。保留前后语义，长行可读且脱敏 |

## 反馈与浮层

| 任务及预览 | 首选公开入口 | 何时换用其他方案，交付前看什么 |
|---|---|---|
| [持续提醒、失败恢复](../../index.html#notice) §4.5 | .kiln-notice | 字段错误靠近字段，严重异常持续可见。WP 不接管外部原生通知 |
| [轻提示、等待后更新](../../index.html#toast) §4.5 | KilnUI.toast.show、update、dismiss、clear | 可恢复错误仍有页内路径，同一任务更新原提示，关闭后旧回执不重弹 |
| [确认、短表单、图片放大](../../index.html#modal) §4.5 | KilnUI.confirm、prompt、modal、lightbox | 对照列表用抽屉。危险操作先讲范围，取消优先，忙碌保护，Esc 逐层关并归还焦点 |
| [详情、上下文编辑](../../index.html#drawer) §4.5 | data-kiln-drawer-open、KilnUI.drawer.requestClose | 多组复杂编辑转独立页。检查记录 ID、未保存保护、关闭后列表位置 |
| [辅助解释、轻量交互](../../index.html#popover) §4.5 | data-kiln-tooltip、.kiln-popover | 简短说明用提示，含交互用气泡。必读信息直接展示，触屏与键盘都能访问 |

## 容易混淆的 43 个变体

下列前 39 项是组合在对应基础类上的公开修饰类，最后 4 项仅用于识别运行时输出。其他名称查[完整索引](public.json)。基于当前构建的名称、选择器和接口复核，行为还要按业务场景验收。

| 任务及示例 | 可查的准确名称 | 用法与反例 |
|---|---|---|
| [头像和标签](../../index.html#badge) | `kiln-avatar--lg`、`kiln-avatar--square`、`kiln-badge--danger`、`kiln-badge--info`、`kiln-badge--warning` | 大头像 44px，方头像适合品牌。徽章表达离散语义，不能只给颜色 |
| [批量任务](../../index.html#progress) | `kiln-batch__metric--danger`、`kiln-batch__metric--success`、`kiln-batch__metric--warning` | 加在单项统计上。失败数须与实际回执一致 |
| [字段和节奏](../../index.html#input) | `kiln-form-row--2-1`、`kiln-form-row--3`、`kiln-form-row--inline-action`、`kiln-stack--lg`、`kiln-stack--sm` | 两列主次、三列、行尾操作三选一。大分组用 24px，紧密关联用 8px，窄容器核对换行 |
| [卡片与属性](../../index.html#card) | `kiln-card__actions--nowrap`、`kiln-kv--stacked`、`kiln-summary-grid--3col`、`kiln-summary-grid--plain`、`kiln-summary-grid__item--span` | 短操作才阻止换行。侧栏键值上下排，长值跨列。无底色摘要不额外套卡 |
| [详情抽屉](../../index.html#drawer) | `kiln-drawer--sm`（380px）、`kiln-drawer--md`（540px）、`kiln-drawer--lg`（640px）、`kiln-drawer__banner--warning` | 最后一项用于抽屉内警示条。多组复杂编辑转工作台 |
| [日志](../../index.html#diff-log) | `kiln-log__row--error`、`kiln-log__row--success`、`kiln-log__row--warning` | 按条目标记级别，不暴露凭据和业务原文 |
| [通知](../../index.html#notice) | `kiln-notice--danger`、`kiln-notice--info`、`kiln-notice--success` | 持续异常给恢复路径。短暂成功才考虑 Toast |
| [进度与骨架](../../index.html#progress) | `kiln-progress--danger`、`kiln-progress--warning`、`kiln-skeleton--circle`、`kiln-skeleton--pill`、`kiln-skeleton--text`、`kiln-skeleton--title`、`kiln-spinner--lg` | 失败和警告反映真实状态。按最终形状占位。局部刷新保留内容 |
| [状态](../../index.html#badge) | `kiln-status--danger`、`kiln-status--info`、`kiln-status--neutral` | 状态点配可读文本。未知状态不能当作成功 |
| [表格](../../index.html#table) | `kiln-table--fixed` | 配合 colgroup 控制列宽。自适应另用表格模式，不要靠固定列宽裁掉按钮 |
| [轻提示](../../index.html#toast) | `kiln-toast--error`、`kiln-toast--loading`、`kiln-toast--success`、`kiln-toast--warning` | **内部输出，禁止手写**。调用 `KilnUI.toast.show({ type, title })`，type 取对应语义，等待任务用返回 ID 更新 |

## 能力边界与待补项

- **动态挂载**　按 [SPEC §5](../SPEC.md) 与[随包脚本](../../dist/js/kiln-ui.js)核对 KilnUI.configure、init、destroy、syncTheme、forms.isDirty 和 forms.markClean。局部替换后验证监听与浮层回收。不要直接依赖内部节点或未公开事件。
- **表格专项**　管理表优先智能折叠，宽度不足转多行列表。报表横向对照，嵌入短表优先紧凑。[管理表](../SPEC.md#adaptive-table)用 `data-kiln-table="adaptive"`，金额等对照用 `data-kiln-table="compare"`，短表可加 `data-density="compact"`。禁止编造属性、另写响应式表格 CSS、复制手机端表格或隐藏主操作。记录容器宽度、排序、选中 ID、草稿和焦点。
- **旧版差异**　1.3.0 A 组有灯箱与 Toast 操作，B 组缺少这两项。B 组可在错误区放标准重试按钮，不能假称升级完成。版本不明先核实。两组版本号相同，不能只比较数字。
- **公开程度**　示例页的模拟路由、WP 模拟壳、计时成功提示及内部生成结构不可当作公共组件。没有通用范围日历。起止日优先用两个日期字段和标准按钮，具体见[反哺流程](feedback.md)。
