# 将 Kiln UI 接入 WordPress 插件后台（AI Agent 执行手册）

> **阅读对象**：本文档面向接入或改造 WordPress 插件后台的 AI Agent（人类预览组件视觉与交互请直接打开 `index.html` 与 `docs/templates/*.html`）。文中的可运行示例使用 PHP 渲染后台页、WordPress 6.3+ 的脚本加载参数和 PHP 7.4+。已构建的资源可以直接复制，目标插件无需安装 Node 或运行 npm。

## 1. 找到目标插件的接入点

先定位插件主文件、已有菜单注册函数、页面渲染回调、资源注册位置和数据保存方式。在现有页面上复用原有 slug、权限、option 名称、字段名、nonce 和保存回调。菜单在网络后台注册时，沿用该插件的网络菜单、权限和网络选项保存流程。示例中的站点设置页适合单站后台。

如果界面由 React 或 Vue 管理，给 Kiln DOM 交互组件留一个有明确所有者的容器，在渲染提交后初始化。框架频繁重建的受控输入可以只复用 CSS 类和原生控件。

## 2. 拷贝哪些文件

在本仓库根目录运行以下命令。先将目标路径替换为自己插件的目录；更新已有副本时先核对现有版本及修改。

```sh
plugin_dir=/absolute/path/to/wp-content/plugins/my-plugin
mkdir -p "$plugin_dir/assets/kiln-ui"
cp -R dist/css dist/js dist/icons "$plugin_dir/assets/kiln-ui/"
```

最终路径为 `assets/kiln-ui/css/kiln-ui.min.css`、`assets/kiln-ui/js/kiln-ui.min.js`、`assets/kiln-ui/icons/kiln-ui.svg`。保留 icons 目录内随附的许可证。PHP 中从**插件主文件**取 `plugin_dir_url( __FILE__ )`；拆到 includes/ 的类应接收主文件路径或计算好的资源 URL。HTML 模板里的相对路径只适用于本仓库预览。

## 3. 先跑通一个真实页面

[最小插件主文件](examples/kiln-example.php) 包含菜单注册、精确页面匹配、资源加载、图标、增强下拉和可保存的设置表单。在本地测试站创建 `wp-content/plugins/kiln-example/`，把该文件放在目录顶层，再按上一节将 dist 复制到该插件的 assets/kiln-ui/。启用后打开「设置 → Kiln UI 示例」，将日志保留期限改为 7 天，保存并重新进入页面。这个示例只保存期限设置。

移植到已有插件时按下表替换。

| 示例位置 | 在目标插件中的写法 |
| --- | --- |
| 命名空间、资源 handle、文本域、option 和设置组 | 使用宿主插件已有前缀。同一页面共用一套匹配版本的 CSS、JS 和 sprite；JS 的重复加载保护会保留首先执行的版本。 |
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
