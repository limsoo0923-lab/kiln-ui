# Kiln UI 2.0 开发版接入指南

先确认当前安装包。2.0.0-dev.5 提供 [manifest.json](../dist/manifest.json)，核对版本、运行时 `KilnUI.buildId`、CSS、JS、图标和许可的 SHA-256。1.3.0 没有该清单，请查[冻结基线](phase-1/baseline/README.md)，不要直接套用开发版接口。

接入前从[任务入口](phase-4/start.md)核对[公开组件](phase-4/registry.md)。交付时从业务目录和实际安装位置执行[静态审计](phase-4/audit.md)，附上浏览器回读结果。缺口按[登记与复查](phase-4/feedback.md)处理。

## 普通 Web

原生页面加载同一份核心 CSS、JS 和图标。保留相对路径。只在独立页面使用 `.kiln-standalone`。下方是无导航的最小页面，已有 main 的项目只需在内容区增加 `.kiln-admin` 包裹层。若固定顶栏确实遮挡滚动区，在内容根上提供 `--kiln-host-top`，默认 0px。业务脚本在核心之后加载。

```html
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
<body class="kiln-standalone">
  <main class="kiln-admin">
    <div class="kiln-shell kiln-shell--narrow">…</div>
  </main>
</body>
```

### 先决定谁提供主导航

| 场景 | 做法 | 本机示例 |
| --- | --- | --- |
| 从零搭建普通后台 | 在 `.kiln-admin` 内放一套 [App Shell](SPEC.md#app-shell)，每页更新选中项、面包屑和标题 | [订单管理](http://127.0.0.1:18917/) · [日志设置](http://127.0.0.1:18917/logs) |
| 已有顶栏、侧栏或路由 | 复用项目导航、账户与滚动容器，只挂载 [订单内容](examples/orders.php)。已有标题时保留一处 | [已有后台示例](http://127.0.0.1:18917/existing/orders) |
| WordPress 后台 | 复用 WP 菜单与权限，按下节注册页面并加载适配层 | 工具 → Kiln 订单 |

离线包已含构建产物。在包根目录运行 `php -d display_errors=0 -S 127.0.0.1:18917 docs/examples/web.php` 启动[独立示例](examples/web.php)，仅监听本机。源码仓库可先运行 `npm run build`，再执行 `npm run preview:app`。使用自己的业务服务时替换保存与回读端点，保留[表单结构](examples/log-settings.php)和[交互时序](examples/log-settings.js)。不加载 wp-sim、docs.css、WP 适配或 WP 接口。

<a id="admin-pages"></a>

### 接通各页

| 任务 | 独立 Web | 已有 Web 外壳 | WordPress |
| --- | --- | --- | --- |
| 概览到筛选列表 | [订单概览](http://127.0.0.1:18917/overview) | [概览内容](http://127.0.0.1:18917/existing/overview) | 工具 → Kiln 概览 → 点击状态数字 |
| 独立编辑与预览 | [编辑 D101](http://127.0.0.1:18917/?kiln_edit=D101) | [编辑内容](http://127.0.0.1:18917/existing/orders?kiln_edit=D101) | 工具 → Kiln 订单 → 订单号 → 打开独立编辑与预览 |
| 长设置 | [日志策略](http://127.0.0.1:18917/policy) | [策略内容](http://127.0.0.1:18917/existing/policy) | 设置 → Kiln UI 示例 → 完整策略 |
| 登录与系统异常 | [登录](http://127.0.0.1:18917/login) · [403](http://127.0.0.1:18917/403) · [404](http://127.0.0.1:18917/404) · [503](http://127.0.0.1:18917/503) | 使用已有登录和错误路由 | 使用 WP 登录、菜单和权限检查 |

概览按完整授权集合统计。列表保留 `kiln_origin=overview`，编辑入口增加 `kiln_edit`，返回时恢复查询和原行焦点。抽屉只提交备注，工作台还提交交付方式和时段。二者使用同一订单版本。示例仅包含合成数据。

短设置和完整策略共用一个存储项。基础页只改开关及期限。完整策略增加记录级别、隐私开关、日志上限和提醒阈值，使用同一处变更守卫和保存条。保存规则不启动采集或提醒服务。登录演示只校验页面给出的示例码并返回本站概览，没有会话或真实身份认证。产品接入时由宿主验证身份、权限及跳转目标。

### 试用订单流程

运行本地 Web 示例或安装下方 WP 示例。默认数据 D101–D108，每页五笔。点击订单号查看详情，编辑备注并保存，重新打开可核对结果。打开「演示与复位」选择「归档部分失败」，复位后选中 D102 和 D103，确认后可以只重试失败项。复位清除本演示集的修改，正式项目不要引入故障演练和复位接口。

[自适应表格](SPEC.md#adaptive-table)只依赖公共核心。Web 示例使用本机回环地址，两个示例入口共享 `KILN_LOG_STORE` 目录中的 `orders.json`，默认目录为 `.tmp/log-settings`。WP 通过 `admin-ajax.php` 发送 POST，核对 `manage_options` 和 nonce，用当前用户的 `_kiln_orders_v1` 元数据保存演示状态。数据保留至复位或删除示例存储。仅供隔离环境使用，勿填写真实订单或客户信息。

## WordPress 插件

示例使用 WordPress 6.3+ 的加载参数和 PHP 7.4+。保留原生菜单、权限和表单边界。以下各节仅适用于 WP。

## 1. 找到目标插件的接入点

先定位插件主文件、已有菜单注册函数、页面渲染回调、资源注册位置和数据保存方式。在现有页面上复用原有 slug、权限、option 名称、字段名、nonce 和保存回调。菜单在网络后台注册时，沿用该插件的网络菜单、权限和网络选项保存流程。示例中的站点设置页适合单站后台。

如果界面由 React 或 Vue 管理，给 Kiln DOM 交互组件留一个有明确所有者的容器，在渲染提交后初始化。框架频繁重建的受控输入可以只复用 CSS 类和原生控件。

## 2. 拷贝哪些文件

在接入包或已构建的仓库根目录运行以下命令。先将目标路径替换为自己的插件目录。更新已有副本时先核对现有版本及修改。

```sh
plugin_dir=/absolute/path/to/wp-content/plugins/my-plugin
mkdir -p "$plugin_dir/assets/kiln-ui"
cp -R dist/css dist/js dist/icons dist/manifest.json "$plugin_dir/assets/kiln-ui/"
```

同页先加载核心 CSS，再加载 `css/kiln-ui-wp.min.css`。脚本顺序为 `js/kiln-ui-wp.min.js` → `js/kiln-ui.min.js` → 业务脚本。适配先就绪，首次扫描即可读取顶栏和媒体规则。保留图标许可。开发调试模式使用成套未压缩文件。

## 3. 先跑通一个真实页面

在隔离测试站创建 `wp-content/plugins/kiln-example/`。将下列七个文件放入该目录顶层，按上一节复制完整资源。启用后进入「设置 → Kiln UI 示例」。开关和保留天数写入示例专用选项 `kiln_example_logs`，不迁移旧示例的单字段选项。

- [插件主文件](examples/kiln-example.php)负责设置注册、权限和 nonce 校验、原生提交与重定向。
- [PHP 助手](wp-helper.php)按构建清单核对本地文件与已入队资源。只在 `ready()` 成功时渲染，冲突时明确报告。
- [订单结构](examples/orders.php)、[订单交互](examples/orders.js)和[合成数据服务](examples/order-service.php)负责查询、编辑与归档。地址保留 `page=kiln-orders`，列表查询更新 `kiln_q`、`kiln_status`、`kiln_sort`、`kiln_from`、`kiln_to`、`kiln_p`。项目应自行定义业务前缀、权限和持久化接口。
- [日志表单](examples/log-settings.php)和[日志交互](examples/log-settings.js)由两端共用。

| 示例位置 | 在目标插件中的写法 |
| --- | --- |
| 命名空间、资源 handle、文本域、option 和设置组 | 使用宿主插件已有前缀。同一构建共用核心和适配 handle。业务脚本使用项目专属 handle。资源冲突时停止新增接入。 |
| add_options_page 返回值 | 保留真实 hook suffix，在 admin_enqueue_scripts 中精确匹配。多个页面用已注册页面的返回值列表。共享的 post.php 等编辑页还需核对 screen 与 post type。 |
| 页面根节点 | 独立页面使用 `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>`。WordPress 编辑器、列表和分类表单使用[局部容器](#wp-embedded)。 |
| 资源顺序 | 宿主样式依赖 Kiln CSS handle，业务 JS 依赖 Kiln JS handle。把配置写在依赖已就绪的代码中。如果合并脚本改变了 URL，设置 `KilnUI.configure({ spriteUrl })`；PHP 输出的 SVG 也需使用正确的 URL。 |
| 保存与操作 | 标准设置页用 Settings API。已有 AJAX/REST 接口沿用原有权限和 nonce 检查，服务端校验输入，输出按 HTML、属性、URL 等上下文转义。列表翻页、排序、上传、重试和持久化由插件执行。 |
| 媒体选择器 | 在使用媒体库的目标页调用 `wp_enqueue_media()`。服务端校验并保存附件 ID。 |

也可复制 [PHP 助手](wp-helper.php) 统一输出外壳和图标。将类放入宿主自己的命名空间或改为专属类名，同时统一该宿主的资源 handle，避免多个插件包含同名 PHP 类。后台资源加载与菜单返回值见 [WordPress admin_enqueue_scripts](https://developer.wordpress.org/reference/hooks/admin_enqueue_scripts/)、[add_options_page](https://developer.wordpress.org/reference/functions/add_options_page/) 和 [wp_enqueue_script](https://developer.wordpress.org/reference/functions/wp_enqueue_script/)。

<a id="wp-embedded"></a>

### 嵌入 WordPress 原生页面

元框渲染回调、文章列表列回调或分类字段回调只需输出局部容器。容器提供组件主题变量，沿用宿主区域的背景和尺寸。将下例放在已有表单中，使用宿主原有字段名和保存回调。

```html
<div class="kiln-admin kiln-admin--embedded my-plugin">
  <label class="kiln-choice">
    <input class="kiln-switch" type="checkbox" role="switch" name="my_plugin_enabled" value="1">
    <span>允许翻译</span>
  </label>
</div>
```

在 `admin_enqueue_scripts` 同时匹配 `$hook` 和屏幕类型。例如元框可匹配 `post.php`、`post-new.php` 及 `get_current_screen()->post_type`，文章列表匹配 `edit.php` 及相同文章类型。已有 WordPress 表单继续包裹这些字段。弹窗移入 Portal 后，依赖外部表单的 input 或提交按钮用 `form="宿主表单ID"` 关联。

## 4. 按业务选择模板

| 页面任务 | 从哪里开始 | 接上真实数据时处理什么 |
| --- | --- | --- |
| 查看概览 | [概览模板](templates/dashboard.html) | 用一张卡片汇总相关指标，按业务优先级布局主辅栏，给空状态提供可执行操作。 |
| 管理规则或任务 | [列表模板](templates/list-page.html) | 查询、过滤和页码同步，勾选项的 ID，操作后更新行及总数，空结果可清除筛选。 |
| 保存配置 | [设置模板](templates/settings-page.html) | 初始值来自服务端，校验错误保留输入。AJAX 保存成功后对已保存的表单调用 KilnUI.forms.markClean(form)。 |
| 查看详情或审计 | [详情与抽屉模板](templates/detail-drawer.html) | 打开时使用当前对象的 ID；展示新旧值，加载中保留关闭入口。 |
| 选择等待反馈 | [加载示例](../index.html#progress) 与 [组件手册](SPEC.md) | 首次读取用骨架，局部刷新保留旧内容，未知时长用不定进度条，有总量后显示真实百分比。 |
| SEO 或本地化设置 | [组件手册第 4.6 节](SPEC.md#46-seo-与本地化插件高频组件) | 术语映射、媒体、颜色和 SERP 预览都有现成组合，沿用插件自己的数据结构。 |

模板中的样例数据、定时器、演示 Toast 和模拟导航用于本地预览。复制 HTML 时为 input、label、标题、弹窗触发器和 ARIA 引用分配插件独有且彼此对应的 ID。

### 页面结构防冗余检查（生成界面时必须遵守）

- **不套多余外框**：`.kiln-notice`、`.kiln-disclosure-group`、`.kiln-code-block`、`.kiln-serp`、`.kiln-stat-grid` 直接放在页面主容器或 `.kiln-stack` 下，不要外包 `.kiln-card`。
- **不重复操作栏**：长表单已放 `.kiln-save-bar` 时删掉卡片底部的重复保存栏；页头已有的主操作不要在侧栏再放一遍。
- **不放空状态假按钮**：仅在确实存在「新建」或「重置筛选」逻辑时渲染 `.kiln-empty__actions`；纯无异常/无待办状态不放按钮。
- **不制造内部滚动条**：弹窗与抽屉中的明细/日志表默认加 `data-density="compact"`，避免常规笔记本视口高度（约 700px）出现轻微纵向溢出滚动条。
- **防布局抖动（CLS）**：带首次加载骨架的表格加 `.kiln-table--fixed` 并用 `<colgroup>` 固定列宽；Tag Input 若有初始标签可在服务端直接输出 `.kiln-tag[data-tag-val]`，脚本初始化时自动接管不重复撑高。

## 5. 动态渲染与加载生命周期

初次整页加载自动初始化。在 AJAX、REST 或框架提交新 DOM 后对**包住新元素的父容器**调用 init；增强控件通过查找容器内的后代进行绑定。替换前销毁将被移除的那一块。以下代码的 nextPanel 是由宿主用 DOM API 或经适当转义的模板构造的新元素。

```js
function replacePanel(host, nextPanel) {
  const previous = host.firstElementChild;
  if (previous) KilnUI.destroy(previous);
  host.replaceChildren(nextPanel);
  KilnUI.init(host);
}
```

弹窗与抽屉在初始化时会移动到 `body` 下的 `.kiln-portal`。把它们声明在列表刷新区域之外并复用同一实例，刷新数据时只更新弹窗正文。代码打开浮层时传入触发按钮或菜单项，关闭后焦点会回到按钮或菜单所属的触发按钮。如果 AJAX 重绘替换了原行，宿主在新 DOM 渲染后将焦点移到新行的对应按钮。多根容器切换品牌时可用 `KilnUI.syncTheme(root)` 指定来源。

保存期间给弹窗根节点设置 `aria-busy="true"`，请求完成后移除。关闭按钮、Escape 和点击遮罩都走同一关闭请求，自动检查忙碌状态和未保存数据。保存成功后调用 `KilnUI.forms.markClean(form)`，再调用 `KilnUI.modal.close()`。需要拦截业务退出时监听可取消的 `kiln:modal-before-close`。详见[弹窗组件手册](SPEC.md#modal-dismissal)。

异步操作从开始到结束保持一个状态来源。开始请求前设置目标区域 aria-busy，并禁用重复操作。等待真实响应后更新数据；失败时保留上次结果或表单输入并提供重试。在 finally 中解除 busy、遮罩和临时禁用。可交互的内容被遮住时，给内容层设置 inert，保持反馈文本在 busy 区域之外。并行刷新使用请求序号或 AbortController，确保较早返回的结果不会覆盖较新的结果。各形态的最小标记见[加载状态速查](SPEC.md#loading-patterns)。

## 6. 交付前在宿主验证

1. 在插件目标页检查 CSS、JS、SVG 的响应及 `window.KilnUI.version`。切换到插件未嵌入组件的后台页面，确认这些页面没有请求该插件的 Kiln 资源。元框、列表及分类字段旁边的 WordPress 原生控件应照常显示。
2. 实际保存一次并刷新读回，再试一次无效输入和权限受限账号。为 AJAX 页面验证失败、重试和连续刷新，确保操作不会重复提交。
3. 在窄屏和桌面检查表格、按钮和浮层。用键盘从列表行菜单打开弹窗，修改字段后尝试关闭，取消二次确认后继续编辑。保存或放弃修改之后检查焦点是否回到原行。启用减少动态效果后检查进度仍可读。
4. 更新内置副本时一起更新 css/、js/、icons/ 及随附声明，按版本更新 enqueue 缓存键，并复测业务入口。目标插件的支持范围以其实际 WordPress、PHP、浏览器及激活插件组合为准。

| 现象 | 优先核对 |
| --- | --- |
| 样式或下拉未生效 | 页面 hook、资源状态、根容器、控件属性，以及业务脚本运行顺序。 |
| 图标空白 | 查看 use 的完整 URL、同源 sprite 响应、symbol 白名单，检查 CDN 是否重写脚本路径。 |
| 刷新后菜单重复或字段失去响应 | 替换前销毁旧容器，渲染后初始化父容器，检查弹窗 ID 是否已存在于 Portal。 |
| 页面显示成功但刷新后值未变 | 查看服务端实际返回、权限、nonce、option 名及数据校验，再显示成功反馈。 |
