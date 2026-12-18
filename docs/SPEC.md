# Kiln UI 全组件使用规范与开发手册 (v2.0.0-dev.5)

[AI 接入入口](phase-4/start.md) · [选型与反例](phase-4/registry.md) · [精确类名与属性](phase-4/public.json)

本文是组件标记、事件与公共 API 的参考。首次集成请从[插件接入指南](INTEGRATION.md)和[可运行的 PHP 插件](examples/kiln-example.php)开始。

---

## 1. 接入与全局规则

### 1.1 在 WordPress 插件中注册资源

保留 dist 里的 manifest.json 和 css/、js/、icons/ 目录结构。WP 样式在核心之后加载，WP 脚本在核心之前加载。普通 Web 仅用核心与图标，见[双端接入指南](INTEGRATION.md)。菜单注册后取得实际 hook suffix，仅在匹配的后台页面加载对应版本。可参照[示例主文件](examples/kiln-example.php)的 admin_menu 和 admin_enqueue_scripts，也可按宿主命名空间改写 [PHP 助手](wp-helper.php)。

### 1.2 根容器与多插件共存安全

- 插件整页位于 `.kiln-admin` 容器内，WordPress 后台标准写法：
  ```html
  <div class="wrap kiln-admin my-plugin-root">
    <div class="kiln-shell">...</div>
  </div>
  ```
- **局部嵌入**：文章元框、列表单元格和分类字段使用 `.kiln-admin.kiln-admin--embedded` 包裹插件输出。该容器保留主题变量及控件兼容样式，沿用宿主的背景、留白与高度。参照[原生页面接入示例](INTEGRATION.md#wp-embedded)。
- **防重复加载**：多款插件同时引入 `kiln-ui.js` 时，通过 `window.KilnUI.__kilnLoaded` 自动跳过重复绑定。
- **AJAX 局部刷新**：插入新 DOM 后调用 `KilnUI.init(container)`（幂等且自动回收断连 Portal 节点）；替换旧 DOM 前可显式调用 `KilnUI.destroy(container)`。
- **原生 `hidden` 属性**：`.kiln-admin [hidden]` 与 `.kiln-portal [hidden]` 强制 `display: none !important`，任意组件均可直接通过 `el.hidden = true/false` 显隐。

### 1.3 按插件自定义主题主色（自动同步浮层）

```css
.my-plugin-root.kiln-admin {
  --kiln-primary: #2271b1;
  --kiln-primary-hover: #135e96;
  --kiln-primary-active: #0a4b78;
  --kiln-primary-soft: rgba(34, 113, 177, 0.09);
  --kiln-primary-border: rgba(34, 113, 177, 0.26);
}
```

浮层（Modal、Drawer、Dropdown、Listbox、Popover、Toast）挂载在 `body > .kiln-portal`；打开浮层时会自动从触发元素所在的 `.kiln-admin` 同步上述主色和默认焦点变量。若通过 JS 动态切换主题变量，调用 `KilnUI.syncTheme()` 立即刷新已挂载的浮层。

---

## 2. Design Tokens 与布局工具类

### 2.1 核心视觉 Token（定义于 `src/css/00-tokens.css`）

| 分类 | Token | 默认值 | 用途 |
| --- | --- | --- | --- |
| **背景** | `--kiln-bg-canvas` / `--kiln-bg-surface` / `--kiln-bg-subtle` / `--kiln-bg-muted` / `--kiln-bg-ink` | `#f4f7f7` / `#ffffff` / `#f8fafa` / `#edf2f4` / `#17212b` | 画布 / 卡片 / 浅表层 / 控件底 / 深墨浮条与 Tooltip |
| **文字** | `--kiln-text` / `--kiln-text-secondary` / `--kiln-text-muted` / `--kiln-text-subtle` | `#17212b` / `#3c4a57` / `#5c6975` / `#6e7b87` | 主文本 / 次文本 / 辅助说明 / 弱化标签 |
| **语义色** | `--kiln-primary` / `--kiln-success` / `--kiln-warning` / `--kiln-danger` / `--kiln-info` | `#3b5bdb` / `#087b78` / `#a65f00` / `#b42318` / `#2f54eb` | 主色 / 成功 / 警告 / 危险 / 信息（均配有 `-soft` 与 `-border`） |
| **整数字号** | `--kiln-text-xs` / `sm` / `md` / `lg` / `xl` / `2xl` | `12 / 13 / 14 / 16 / 18 / 24px` | 严格整数像素，禁止 `.5px` |
| **三级圆角** | `--kiln-radius-control` / `--kiln-radius-md` / `--kiln-radius-lg` | `6px` / `8px` / `10px` | 控件 / 浮层与嵌套块 / 主卡片与弹窗 |
| **层级** | `--kiln-z-backdrop` / `modal` / `popover` / `toast` / `tooltip` | `100000` ~ `100200` | 安全高于 WP `#wpadminbar (99999)` |

### 2.2 布局容器与工具类

| 类名 | 用途 |
| --- | --- |
| `.kiln-shell` / `.kiln-shell--narrow` / `.kiln-shell--dashboard` / `.kiln-shell--wide` | 页面居中定宽容器（`1040px` / `780px` / `920px` / `1280px`） |
| `.kiln-stack` / `--sm` / `--lg` | 纵向等距堆叠（`16px` / `8px` / `24px`） |
| `.kiln-cluster` / `.kiln-cluster--between` | 横向换行排布 / 两端对齐 |
| `.kiln-grid` / `.kiln-grid--3` / `.kiln-grid--4` | 响应式 2 列 / 3 列 / 4 列网格（移动端自动单列） |
| `.kiln-form-row` / `--3` / `--2-1` / `--inline-action` | 多列表单行（2 列 / 3 列 / 2:1 / 输入 + 尾部操作钮，移动端自动单列） |
| `.kiln-split` / `.kiln-sticky` | 主从两栏布局（支持 `--kiln-split-aside` 自定义侧栏宽）与随滚动吸顶辅助栏 |
| `.kiln-editor-bar`（`.is-scrolled`） | 编辑页单行吸顶顶栏（返回钮 + 面包屑 + 操作区；滚动后加 `.is-scrolled` 显通栏毛玻璃底边） |
| `.kiln-dirty-dot` | 编辑页操作区的「未保存」标记。初始加 `hidden`，监听表单 `kiln:dirty-change`，按 `event.detail.dirty` 显隐。保存成功后调用 `KilnUI.forms.markClean(form)`。 |
| `.kiln-canvas-tabs` | 卡片外的下划线页签。沿用下方 `data-kiln-tabs` 的角色、属性和面板结构，列表类换成 `.kiln-canvas-tabs`，按钮类换成 `.kiln-card__tab`。 |
| `.kiln-num` / `.kiln-mono` / `.kiln-truncate` / `.kiln-text-muted` | 等宽数字 / 等宽代码 / 单行省略 / 次要文字 |

---

## 3. 图标系统（49 个内置 Lucide 图标白名单）

图标通过 SVG `<use>` 引用，尺寸可选默认 `16px`、`.kiln-icon--sm`（`14px`）、`.kiln-icon--lg`（`20px`）：

```html
<svg class="kiln-icon" aria-hidden="true">
  <use href="./dist/icons/kiln-ui.svg#plus"></use>
</svg>
```

**可用图标完整列表（49 个，切勿使用此列表之外的名称）**：
- **导航与方向**：`arrow-left`、`arrow-right`、`arrow-up-right`、`chevron-down`、`chevron-up`、`chevron-left`、`chevron-right`、`external-link`、`menu`
- **状态与安全**：`check`、`circle-check`、`circle-alert`、`triangle-alert`、`info`、`shield-check`
- **操作与编辑**：`plus`、`x`、`search`、`filter`、`sliders-horizontal`、`copy`、`eye`、`eye-off`、`pencil`、`trash-2`、`refresh-cw`、`download`、`upload`、`more-horizontal`、`more-vertical`、`settings`
- **对象与业务**：`inbox`、`file-text`、`file-check`、`file-warning`、`folder`、`link`、`tag`、`book-open`、`bell`、`calendar`、`clock`、`key`、`database`、`globe`、`user`、`code`、`image`、`languages`

---

## 4. 全组件逐一用法速查（Copy-Paste 范例）

### 4.1 布局与导航

<a id="app-shell"></a>

#### 独立后台外壳（App Shell）

仅供没有主导航的 Web 后台选用。[完整 HTML 结构与真实链接](examples/web.php) · [桌面与移动验收](phase-3/shell-result.md)。`.kiln-shell` 控制内容宽度，可以单独使用。`.kiln-app-header` 适合页头和局部导航。

- `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` 下依次放跳转链接 `.kiln-app__skip`、侧栏容器 `.kiln-app__dock`、工作区 `.kiln-app__workspace` 和左抽屉 `.kiln-drawer.kiln-drawer--left.kiln-app-drawer[data-kiln-drawer]`。
- 侧栏容器内放一个 `.kiln-app__sidebar`，包含品牌、带 `data-kiln-drawer-close` 的关闭按钮、`nav.kiln-app__nav` 及 `button.kiln-app__collapse`。收起按钮用 `aria-controls` 指向导航，`data-kiln-collapse` 和 `data-kiln-expand` 标记两种动作的文案。可选的 `data-kiln-app="项目专属键"` 记住桌面宽度偏好，空值不读写 localStorage。默认宽 232px，收起后 96px，保留文字。
- 真实链接及原生 `details > summary` 使用 `.kiln-app__item`，子项装入 `.kiln-app__children`。项目按权限生成链接，在导航内只给当前链接标记 `aria-current="page"`。切换路由后更新链接和标题再执行 `KilnUI.init(app)`，自动展开新当前项的上级。替换整个外壳前执行 `KilnUI.destroy(app)`。
- 工作区放 `.kiln-app__bar` 和唯一的 main。顶栏放 `button.kiln-app__menu`、面包屑和项目提供的账户入口。菜单按钮设置可读名称、`aria-haspopup="dialog"`、`aria-expanded="false"` 及指向左抽屉的 `aria-controls`。左抽屉沿用 Drawer 结构，保留有名称的 dialog 和空的 `.kiln-drawer__body`，初始 `aria-hidden="true" inert`。
- 容器宽度 ≤ 820px 时，同一侧栏移入抽屉。Tab 在菜单内循环，Esc 关闭后焦点回到菜单按钮。全页导航和跳转链接用 `#kiln-main` 指向 `<h1 id="kiln-main" tabindex="-1">`。项目自有路由接管跳转时，在页面就绪后自行聚焦新标题。菜单沿用抽屉的 `kiln:modal-open` 和 `kiln:modal-close` 事件。

<a id="workbench"></a>

#### 独立编辑与预览

[工作台结构](examples/orders.php)中的 `render_workspace()` 与[交互示例](examples/orders.js)共用一个表单。公共核心只管理面板可见性、焦点和预览按钮文案。调用方读取数据、生成预览、校验版本并保存。

- 外层用 `.kiln-shell.kiln-workbench[data-kiln-workbench]`。在 `form[data-kiln-unsaved-guard]` 内放 `.kiln-editor-bar` 及 `.kiln-workbench__panes`。只在顶栏提供一次保存。预览按钮使用 `type="button"`，避免提交表单。
- 两个面板用 `data-kiln-edit`、`data-kiln-preview`，各有可读名称和 `tabindex="-1"`。初始化前隐藏预览。按钮用 `data-kiln-preview-toggle` 和指向预览 ID 的 `aria-controls`，提供 `data-preview-label="预览"`、`data-edit-label="返回编辑"`、`data-hide-label="收起预览"`。如含图标，给文字节点加 `data-kiln-preview-label`。组件同步 `aria-expanded`。
- 视口超过 1120px 且工作台宽度至少 780px 时并排显示，支持收起预览。其余宽度默认编辑，点击按钮切换，按 Esc 从预览回到编辑。两种布局共用同一组控件。更新预览时用 `textContent`，`.kiln-workbench__preview` 保留换行，`.kiln-multiline` 可断开连续长文本。
- 初次加载及核对保存成功后调用 `KilnUI.forms.markClean(form)`。冲突和结果未知时保留草稿，先读回再决定是否重试。动态替换前调用 `KilnUI.destroy(container)`，挂载后调用 `KilnUI.init(container)`。

#### 登录和系统页

独立 Web 使用 `body.kiln-standalone > .kiln-admin > main.kiln-entry.kiln-stack`，放品牌和一张含标题、说明及有效操作的卡片。见[独立入口](examples/entry.php)。项目控制 HTTP 状态、身份和返回目标。已有后台、WP 继续交给宿主。局部读取错误在原区域使用 `.kiln-notice`。

#### Page Shell 页头、通栏应用页头、面包屑与子导航

- **通栏纯白应用页头（`.kiln-app-header`）**：置于 `.kiln-admin` 顶部（位于 `.kiln-shell` 之前，或使用 `.kiln-app-header--bleed` 贴合 WP `.wrap` 顶部通栏），含大写眉标、标题、说明、右侧操作与贴底 `2px` 主色下划线导航：
```html
<header class="kiln-app-header">
  <div class="kiln-app-header__inner">
    <div class="kiln-app-header__row">
      <div class="kiln-app-header__copy">
        <span class="kiln-app-header__eyebrow">STORE CONSOLE</span>
        <h1 class="kiln-app-header__title">经营概览</h1>
        <p class="kiln-app-header__desc">查看实时销售进度与订单履约状态。</p>
      </div>
      <div class="kiln-app-header__actions">
        <a class="kiln-btn kiln-btn--ghost kiln-btn--sm" href="#">帮助与诊断</a>
      </div>
    </div>
    <nav class="kiln-app-header__nav" aria-label="主导航">
      <a class="kiln-app-header__link is-active" href="#" aria-current="page">经营概览</a>
      <a class="kiln-app-header__link" href="#">商品管理</a>
      <a class="kiln-app-header__link" href="#">订单履约</a>
    </nav>
  </div>
</header>
```

- **标准页头、面包屑与子导航**：
```html
<div class="kiln-shell">
  <ol class="kiln-breadcrumb">
    <li><a href="#">我的插件</a></li>
    <li aria-current="page">Webhook 配置</li>
  </ol>
  <header class="kiln-page-header">
    <div class="kiln-page-header__copy">
      <h1 class="kiln-title">Webhook 配置</h1>
      <p class="kiln-subtitle">集中管理事件订阅与签名密钥。</p>
    </div>
    <div class="kiln-page-actions">
      <button type="button" class="kiln-btn kiln-btn--secondary">导出</button>
      <button type="button" class="kiln-btn kiln-btn--primary">新建</button>
    </div>
  </header>
  <nav class="kiln-section-nav">
    <a class="kiln-section-nav__link is-active" href="#">全部</a>
    <a class="kiln-section-nav__link" href="#">投递记录</a>
  </nav>
</div>
```

#### Stepper 步骤条
```html
<ol class="kiln-stepper">
  <li class="kiln-stepper__step is-done">
    <span class="kiln-stepper__badge"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#check"></use></svg></span>
    <span class="kiln-stepper__label">连接账号</span>
  </li>
  <li class="kiln-stepper__step is-active">
    <span class="kiln-stepper__badge">2</span>
    <span class="kiln-stepper__label">字段映射</span>
  </li>
  <li class="kiln-stepper__step">
    <span class="kiln-stepper__badge">3</span>
    <span class="kiln-stepper__label">完成同步</span>
  </li>
</ol>
```
- 状态类：`.is-done`（已完成）、`.is-active`（当前步骤）、无类（未开始）。

#### Tabs 标签页（自动滑动墨条 / 胶囊 / 左侧垂直 + 键盘导航）
```html
<!-- 加 .kiln-tabs--pills 切换为胶囊样式；加 data-kiln-tabs-hash 同步 URL hash -->
<div class="kiln-tabs" data-kiln-tabs>
  <div class="kiln-tabs__list" role="tablist">
    <button type="button" class="kiln-tabs__tab is-active" role="tab" aria-selected="true" data-kiln-tab="general">通用</button>
    <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="webhook">回调</button>
  </div>
  <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="general">通用内容</div>
  <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="webhook" hidden>回调内容</div>
</div>

<!-- 左侧垂直标签页（多分组设置页推荐）；可叠加 .kiln-tabs--pills 切换为无分割线高亮块 -->
<div class="kiln-tabs kiln-tabs--vertical" data-kiln-tabs>
  <div class="kiln-tabs__list" role="tablist" aria-orientation="vertical">
    <button type="button" class="kiln-tabs__tab is-active" role="tab" aria-selected="true" data-kiln-tab="conn">连接与凭证</button>
    <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="notify">通知策略</button>
  </div>
  <div class="kiln-tabs__panels">
    <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="conn">连接配置内容</div>
    <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="notify" hidden>通知配置内容</div>
  </div>
</div>
```
- 事件：`kiln:tab-change`，`event.detail = { tab }`。
- 左侧垂直模式默认导航宽 `208px`（可通过 `--kiln-tabs-nav-width` 覆盖），桌面端自动吸顶并启用 `ArrowUp / ArrowDown` 键盘导航，`≤ 782px` 自动回退为顶部横向滚动。

#### Disclosure 折叠区与手风琴
```html
<!-- 外层加 data-kiln-disclosure-group 开启手风琴互斥；去掉则允许同时多开 -->
<div class="kiln-disclosure-group" data-kiln-disclosure-group>
  <details class="kiln-disclosure" open>
    <summary>折叠标题</summary>
    <div class="kiln-disclosure__body">展开内容（自动 WAAPI 平滑过渡高度）</div>
  </details>
</div>
```

---

### 4.2 操作

#### Button 按钮与按钮组
```html
<div class="kiln-btn-group">
  <button type="button" class="kiln-btn kiln-btn--primary">主按钮</button>
  <button type="button" class="kiln-btn kiln-btn--secondary">次按钮</button>
  <button type="button" class="kiln-btn kiln-btn--ghost">幽灵按钮</button>
  <button type="button" class="kiln-btn kiln-btn--danger-ghost">危险幽灵</button>
  <button type="button" class="kiln-btn kiln-btn--danger">危险描边</button>
  <button type="button" class="kiln-btn kiln-btn--danger-solid">危险实心</button>
  <button type="button" class="kiln-btn kiln-btn--link">文字链接</button>
</div>
```
- **尺寸修饰符**：`.kiln-btn--sm`（30px）、默认（36px）、`.kiln-btn--lg`（40px）、`.kiln-btn--icon`（正方形图标钮）、`.kiln-btn--block`（通栏）。
- **状态类**：`.is-loading`（内置旋转加载态）、`disabled`。
- **拼接按钮组**：`.kiln-btn-group.kiln-btn-group--attached`；右对齐：`.kiln-btn-group--end`。
- **WP 兼容**：`.kiln-admin` 内的 WordPress 原生 `.button` / `.button-primary` 自动对齐圆角与阴影。

#### Dropdown 下拉菜单
```html
<div class="kiln-dropdown" data-kiln-dropdown>
  <!-- data-kiln-align 可选 start | center | end（表格行尾推荐 end） -->
  <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-dropdown-trigger data-kiln-align="start">更多操作</button>
  <div class="kiln-dropdown__menu" role="menu" data-kiln-dropdown-menu hidden>
    <div class="kiln-dropdown__label">分组标题</div>
    <button type="button" class="kiln-dropdown__item" role="menuitem">编辑</button>
    <hr class="kiln-dropdown__sep">
    <button type="button" class="kiln-dropdown__item kiln-dropdown__item--danger" role="menuitem">删除</button>
  </div>
</div>
```

---

### 4.3 表单

#### Input、前后缀拼接、搜索框、Textarea 与校验
```html
<div class="kiln-field-group">
  <!-- 基础输入 + 必填星号 + 提示 -->
  <label class="kiln-field">
    <span class="kiln-label">站点标识 <span class="kiln-label__required">*</span></span>
    <input class="kiln-input" type="text" name="site_id" required>
    <span class="kiln-hint">仅支持小写字母与连字符。</span>
  </label>

  <!-- 错误态：input 上加 aria-invalid="true" -->
  <label class="kiln-field">
    <span class="kiln-label">超时秒数</span>
    <div class="kiln-input-group">
      <input class="kiln-input" type="number" aria-invalid="true" value="120">
      <span class="kiln-input-group__addon">秒</span>
    </div>
    <span class="kiln-error">建议不超过 30 秒</span>
  </label>

  <!-- 前缀拼接 -->
  <div class="kiln-input-group">
    <span class="kiln-input-group__addon">https://</span>
    <input class="kiln-input" type="text" placeholder="api.example.com">
  </div>

  <!-- 单清除按钮搜索框（已屏蔽 WebKit 原生重复 ×） -->
  <div class="kiln-search">
    <svg class="kiln-icon kiln-icon--sm kiln-search__icon" aria-hidden="true"><use href=".../kiln-ui.svg#search"></use></svg>
    <input class="kiln-input kiln-input--sm" type="search" placeholder="筛选…">
    <button type="button" class="kiln-search__clear" aria-label="清空" hidden>
      <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg>
    </button>
  </div>

  <!-- 多行文本域（等宽代码加 .kiln-input--mono） -->
  <textarea class="kiln-textarea kiln-input--mono" rows="3"></textarea>
</div>
```
- 紧凑高度修饰符：`.kiln-input--sm`（30px，适用于表格筛选栏）。

#### Secret 密钥输入 & Copyable 只读复制框
```html
<div class="kiln-secret">
  <input class="kiln-input kiln-input--mono" type="password" name="api_key" value="sk_live_xxx">
  <button type="button" class="kiln-secret__toggle" data-kiln-secret-toggle aria-label="显示内容">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#eye"></use></svg>
  </button>
</div>

<div class="kiln-copyable">
  <code class="kiln-copyable__value">https://yoursite.com/wp-json/plugin/v1/hook</code>
  <button type="button" class="kiln-copyable__btn" data-kiln-copy="https://yoursite.com/wp-json/plugin/v1/hook" data-copy-success="已复制端点" aria-label="复制">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#copy"></use></svg>
  </button>
</div>
```

#### Listbox 增强下拉（基于原生 `<select>`）
```html
<!-- 筛选条可用 .kiln-select--sm；校验错误加 aria-invalid="true"；支持 optgroup 与 disabled -->
<select class="kiln-select" name="region" data-kiln-listbox>
  <optgroup label="常用">
    <option value="sh" selected>华东（上海）</option>
    <option value="sg">亚太（新加坡）</option>
  </optgroup>
</select>
```
- 选中变化自动触发原生 `<select>` 的 `change` 事件（`bubbles: true`），可直接随 `<form>` 提交。

#### Switch、Checkbox、Radio、Choice Card、Setting Row 与脏表单守卫
```html
<form data-kiln-unsaved-guard>
  <!-- 单选/复选卡片组 -->
  <div class="kiln-choice-cards">
    <label class="kiln-choice-card">
      <input class="kiln-radio" type="radio" name="mode" value="async" checked>
      <span class="kiln-choice__text"><strong>异步队列</strong><span class="kiln-choice__desc">不阻塞前台请求</span></span>
    </label>
  </div>

  <!-- 设置项开关行 -->
  <div class="kiln-setting-row">
    <div class="kiln-setting-row__copy">
      <span class="kiln-setting-row__title">失败自动重试</span>
      <span class="kiln-hint">最多按指数退避重试 3 次。</span>
    </div>
    <input class="kiln-switch" type="checkbox" role="switch" name="retry" checked aria-label="失败自动重试">
  </div>

  <!-- 普通复选框 -->
  <label class="kiln-choice"><input class="kiln-checkbox" type="checkbox" name="opt"><span>启用调试</span></label>

  <!-- 保存按钮加 .kiln-btn--save-guard：表单未改动时静默，改动后自动高亮 -->
  <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--save-guard">保存更改</button>
</form>
```
- 保存成功后务必调用 `KilnUI.forms.markClean(form)`（或派发 `kiln:form-clean`），以解除离开页面与关闭弹窗的未保存拦截。

#### 融合前缀输入、内嵌尾部操作与行内输入
```html
<!-- 单边框融合前缀 -->
<div class="kiln-input-group kiln-input-group--inline-prefix">
  <span class="kiln-input-group__addon">USD $</span>
  <input class="kiln-input kiln-num" type="number" value="1280">
</div>

<!-- 输入框内嵌尾部操作图标（如 FAQ 行尾删除） -->
<div class="kiln-input-inline-action">
  <input class="kiln-input" type="text" value="常见问题标题">
  <button type="button" class="kiln-input-inline-action__btn" aria-label="删除">
    <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg>
  </button>
</div>
```
- 行内紧凑输入（表格或短字段）：`.kiln-input.kiln-input--inline`。

#### Segmented 分段控制器（GPU 滑动滑块）
```html
<div class="kiln-segmented" data-kiln-segmented role="group" aria-label="频率">
  <button type="button" class="kiln-segmented__item is-active" data-value="realtime" aria-pressed="true">实时</button>
  <button type="button" class="kiln-segmented__item" data-value="daily" aria-pressed="false">每日</button>
</div>
```
- 事件：`kiln:change`，`event.detail = { value }`。

#### Dropzone 文件上传区
```html
<div class="kiln-dropzone" data-kiln-dropzone>
  <input type="file" accept=".json,.csv" multiple aria-label="上传文件">
  <div class="kiln-dropzone__icon"><svg class="kiln-icon"><use href=".../kiln-ui.svg#upload"></use></svg></div>
  <div class="kiln-dropzone__title">点击或拖拽文件到此上传</div>
  <div class="kiln-dropzone__meta">JSON / CSV，≤ 5 MB</div>
  <div class="kiln-dropzone__files" data-kiln-dropzone-files></div>
</div>
```

---

### 4.4 数据展示

#### 键值、摘要与固定列宽

`dl.kiln-kv` 下每组 `div.kiln-kv__row` 放一个 dt 和 dd，狭窄侧栏加 `.kiln-kv--stacked`。多项摘要用 `.kiln-summary-grid`，单列或三列分别加 `.kiln-summary-grid--1col` 或 `.kiln-summary-grid--3col`。`.kiln-summary-grid--plain` 去底色，长文本项用 `.kiln-summary-grid__item--span` 跨列。对照[摘要示例](../index.html#card)检查长文本。`.kiln-table--fixed` 配合 colgroup 固定列宽，避免骨架到数据的跳动，响应布局另看[表格模式](#adaptive-table)。

#### Card 卡片、一体化状态页签、分节与摘要卡
```html
<!-- 静默浅底卡片加 .kiln-card--subtle -->
<section class="kiln-card">
  <!-- 列表卡顶部一体化状态 Tabs（Shopify 范式，点击派发 kiln:change { value }） -->
  <div class="kiln-card__tabs" data-kiln-card-tabs role="group" aria-label="状态筛选">
    <div class="kiln-card__tabs-list">
      <button type="button" class="kiln-card__tab is-active" data-value="all" aria-pressed="true">全部 <span class="kiln-card__tab-count">12</span></button>
      <button type="button" class="kiln-card__tab" data-value="pending" aria-pressed="false">待处理 <span class="kiln-card__tab-count">3</span></button>
    </div>
  </div>
  <header class="kiln-card__head">
    <div><h2 class="kiln-card__title">标题</h2><p class="kiln-card__desc">副标题</p></div>
    <span class="kiln-badge kiln-badge--success">正常</span>
  </header>
  <div class="kiln-card__body">
    <!-- 抽屉/侧栏 24px 呼吸分节 + 无横线微灰底双列摘要卡（窄栏可用 --1col） -->
    <section class="kiln-section">
      <div class="kiln-section__head"><h3 class="kiln-section__title">基础信息</h3></div>
      <dl class="kiln-summary-grid">
        <div class="kiln-summary-grid__item"><dt>版本</dt><dd><code>v1.3.0</code></dd></div>
        <div class="kiln-summary-grid__item"><dt>状态</dt><dd><span class="kiln-badge kiln-badge--success">正常</span></dd></div>
      </dl>
    </section>
  </div>
  <footer class="kiln-card__foot">
    <span>底部说明</span>
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">刷新</button>
  </footer>
</section>
```

#### Stat 指标卡

在一张卡片内显示多项相关指标时，用 `<dl class="kiln-stat-grid kiln-stat-grid--grouped">`，每个 `.kiln-stat` 包含 `dt.kiln-stat__label` 与 `dd.kiln-stat__value`。可选的 `.kiln-stat__mark` 放在 `dt` 内的文字 `span` 前，并设 `aria-hidden="true"`。概览页整行摘要、主辅栏和通栏明细见[概览模板](templates/dashboard.html)。

卡片内的任务或状态列表可用 `ul.kiln-card-list`，行用 `li.kiln-card-list__row`，可换行的正文用 `.kiln-card-list__body`，操作链接作为同级元素。页脚的简短键值可用 `dl.kiln-cluster.kiln-meta-list`。
```html
<section class="kiln-stat-grid">
  <div class="kiln-stat">
    <div class="kiln-stat__head"><span class="kiln-stat__label">24 小时投递量</span></div>
    <div class="kiln-stat__value">4,920</div>
    <!-- 趋势色：.is-up（绿） / .is-down（红） / .is-flat（灰） -->
    <div class="kiln-stat__foot"><span class="kiln-stat__delta is-up">99.6%</span><span>成功率</span></div>
  </div>
</section>
```

<a id="adaptive-table"></a>

#### 自适应数据表格（2.0.0-dev.5）

将 `data-kiln-table` 放在包住筛选、批量栏、表格和分页的容器上。抽屉内短表另放容器。按区域的内容宽度判断，无需监听设备或重建 DOM。可运行的[订单列表与金额对比](examples/orders.php)及[集成说明](INTEGRATION.md)使用同一份核心。

| 任务 | 组合与行为 |
| --- | --- |
| 管理列表 | `data-kiln-table="adaptive"`。可选首列 `.is-check`，随后依次为 `.kiln-table__primary` 行标题、`.kiln-table__status`、`.kiln-table__value`。主要操作使用真实链接或按钮。全选表头内加 `.kiln-table__select-label` 作为窄屏可见名称 |
| 次要信息 | 次要列表头和每行单元格同时标 `data-priority="3"` 或 `"2"`。≤900px 收起 3，≤720px 再收起 2 并显示主单元格内的 `.kiln-table__summary`。≤500px 同一行转为多行列表。主副摘要可截短，须能查看原文 |
| 对比报表 | `data-kiln-table="compare"` 下使用 `.kiln-table-scroll-hint` 紧邻 `.kiln-table-wrap`，后者加 `role="region"` 和可读名称。首列为短行标识，局部横滚保持首列可见，实际溢出才显示提示和键盘入口 |
| 抽屉、弹窗、元框 | 选择上述一种模式，在 `table.kiln-table` 上叠加 `data-density="compact"`。保持表头、`scope="row"` 与 `scope="col"` 关联。优先使用独立筛选控件提供排序，以免排序列收起后失去入口 |

响应规则适用于上述列结构。不得直接套在任意多列报表上，也不要将唯一按钮、输入框或敏感信息放入可收起列。表格重排保留原控件和焦点。选择逻辑沿用 `data-kiln-table-select`，监听 `kiln:selection-change` 的 `detail.values`，按 ID 操作。替换 tbody 后向选择容器派发 `kiln:table-sync`。变更查询清空选择，同查询刷新仅保留仍有权限的可选行。服务端分页不要启用仅对本页排序的 `data-kiln-sort-client`。

#### Table 数据表格（筛选、排序、批量勾选、密度、分页）
```html
<section class="kiln-card" data-kiln-table-select>
  <div class="kiln-filter-bar">
    <div class="kiln-filter-bar__controls"><!-- 搜索框与 Listbox 筛选器 --></div>
    <div class="kiln-filter-bar__meta"><!-- 右侧密度切换或统计 --></div>
  </div>
  <div class="kiln-bulk-bar" data-kiln-bulk-bar hidden>
    <div>已选 <span class="kiln-bulk-bar__count" data-kiln-bulk-count>0</span> 项</div>
    <div class="kiln-btn-group">
      <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-bulk-clear>取消</button>
      <button type="button" class="kiln-btn kiln-btn--danger kiln-btn--sm">批量删除</button>
    </div>
  </div>
  <div class="kiln-table-scroll-hint"><span>横向滑动查看更多</span></div>
  <div class="kiln-table-wrap">
    <!-- data-density="standard|compact"；加 data-kiln-sort-client 开启前端排序 -->
    <table class="kiln-table" data-density="standard" data-kiln-sort-client>
      <thead>
        <tr>
          <th class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-select-all aria-label="全选"></th>
          <th aria-sort="none"><button type="button" class="kiln-table__sort" data-sort-key="name">名称 <span class="kiln-table__sort-icon"></span></button></th>
          <th class="is-numeric" aria-sort="none"><button type="button" class="kiln-table__sort" data-sort-key="count">数量 <span class="kiln-table__sort-icon"></span></button></th>
          <th class="is-actions">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check value="1" aria-label="选择 1"></td>
          <td><strong>规则名</strong><span class="kiln-table__cell-sub">次要说明</span></td>
          <td class="is-numeric" data-sort-value="1420">1,420</td>
          <td class="is-actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">详情</button></td>
        </tr>
      </tbody>
    </table>
  </div>
  <div class="kiln-table-foot">
    <span>共 12 条</span>
    <nav class="kiln-pagination" aria-label="分页">
      <button type="button" class="kiln-pagination__page is-active" aria-current="page">1</button>
      <button type="button" class="kiln-pagination__page">2</button>
    </nav>
  </div>
</section>
```
- **主副双行与整行点击**：给 `<table>` 加 `.kiln-table--clickable`、行加 `data-kiln-row-click` 或 `.is-clickable` 开启手型与悬停高亮；主副双行单元格使用 `<span class="kiln-table__cell-main">主标题</span><span class="kiln-table__cell-sub">次要说明/时间</span>`。行内紧凑数字/前缀输入可使用 `.kiln-input--inline` 与 `.kiln-input-group--inline`。
- **筛选行隐藏同步**：动态设置 `row.hidden = true/false` 后，在 `[data-kiln-table-select]` 容器派发 `new Event('kiln:table-sync')`，全选框会自动跳过隐藏行与禁用行。
- **事件**：`kiln:selection-change`（`{ count, values }`）、`kiln:sort`（`{ key, direction }`）。

#### Badge、Status、Tag、Avatar
```html
<!-- Badge 语义：默认 | --info | --success | --warning | --danger -->
<span class="kiln-badge kiln-badge--success">已启用</span>

<!-- Status 圆点信号：--neutral | --info | --success | --warning | --danger -->
<span class="kiln-status kiln-status--warning">重试中</span>

<!-- Tag 可平滑缩合移除 -->
<span class="kiln-tag kiln-tag--primary">
  <span>woocommerce</span>
  <button type="button" class="kiln-tag__remove" data-kiln-tag-remove aria-label="移除"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg></button>
</span>

<!-- Avatar：--sm | 默认 | --lg | --square -->
<span class="kiln-avatar kiln-avatar--sm">AD</span>
```
- 移除 Tag 时派发 `kiln:tag-remove` 事件。

<a id="loading-patterns"></a>

#### 加载状态选型

| 场景 | 组件或组合 | 接入约定 |
| --- | --- | --- |
| 单个按钮正在提交 | .kiln-btn.is-loading | 使用原生 disabled 防止重复提交，成功或失败后恢复原状态。 |
| 行内验证或等待响应 | .kiln-loading-inline + .kiln-loading-dots 或 .kiln-spinner | 展示具体操作文本，装饰性动画用 aria-hidden。 |
| 首次获取列表或卡片 | .kiln-skeleton | 骨架沿用真实表格的列或卡片的布局。将骨架从辅助技术中隐藏，等待期间保留一个独立的状态文本。 |
| 刷新已有内容 | .kiln-loading-region + .kiln-loading-overlay | 保留数据，在内容层设置 inert，结束时解除。标题、重试和关闭按钮可放在区域外。 |
| 总数未知 | .kiln-progress--indeterminate | 赋予轨道 role="progressbar" 和名称，省略 aria-valuenow。 |
| 后台报告了完成数量和总量 | .kiln-progress | 百分比与 aria-valuenow 使用同一个实测值。 |
| 后台工作允许继续浏览 | KilnUI.toast.show / update | 用同一 id 将 loading 更新为 success 或 error，详情仍可在页面查看。 |

```html
<!-- 行内等待 -->
<span role="status" class="kiln-loading-inline">
  <span class="kiln-loading-dots" aria-hidden="true"><span></span></span>正在验证连接
</span>

<!-- 未知进度 -->
<div class="kiln-progress kiln-progress--indeterminate">
  <div class="kiln-progress__track" role="progressbar" aria-label="正在构建索引">
    <div class="kiln-progress__bar"></div>
  </div>
</div>

<!-- 刷新现有内容。状态播报放在 busy 区域外 -->
<p role="status" id="queue-status"></p>
<div class="kiln-loading-region" id="queue" aria-busy="false">
  <div class="kiln-table-wrap"><!-- 现有队列表格 --></div>
  <div class="kiln-loading-overlay" aria-hidden="true" hidden>
    <span class="kiln-loading-inline"><span class="kiln-spinner kiln-spinner--sm"></span>正在刷新</span>
  </div>
</div>
```

以下函数接收宿主提供的异步更新操作。由宿主在请求和数据渲染都成功时 resolve，失败时抛出异常；重试按钮可调用同一个函数。

```js
async function refreshQueue(updateQueue) {
  const region = document.getElementById('queue');
  if (region.getAttribute('aria-busy') === 'true') return;
  const status = document.getElementById('queue-status');
  const content = region.querySelector('.kiln-table-wrap');
  const overlay = region.querySelector('.kiln-loading-overlay');
  const wasInert = content.inert;
  region.setAttribute('aria-busy', 'true');
  content.inert = true;
  overlay.hidden = false;
  status.textContent = '正在刷新队列…';
  try {
    await updateQueue(content);
    status.textContent = '队列已更新。';
  } catch {
    status.textContent = '刷新失败，可重试。';
  } finally {
    content.inert = wasInert;
    overlay.hidden = true;
    region.setAttribute('aria-busy', 'false');
  }
}
```

[操作完整示例](../index.html#progress)可切换首次加载、刷新和模拟失败，再用重试恢复。所有形态在减少动态效果时保留文字或静态占位。

#### Progress、Spinner、Skeleton
```html
<!-- Progress 语义：默认 | --success | --warning | --danger -->
<div class="kiln-progress kiln-progress--success">
  <div class="kiln-progress__head"><span>进度</span><strong class="kiln-num">68%</strong></div>
  <div class="kiln-progress__track" role="progressbar" aria-label="任务进度" aria-valuenow="68"><div class="kiln-progress__bar" data-kiln-progress="68"></div></div>
</div>

<!-- Spinner：--sm | 默认 | --lg -->
<span class="kiln-spinner"></span>

<!-- Skeleton：--circle | --title | --text | --pill | --block -->
<span class="kiln-skeleton kiln-skeleton--block"></span>
```
- 动态更新时同步修改轨道的 aria-valuenow、文字和进度条的 data-kiln-progress，然后设置 `bar.style.setProperty('--kiln-progress', '85%')`，自带平滑宽度过渡。

#### 表格行内安静编辑、悬停操作与贴边出血表
- **行内安静编辑**：单元格内使用 `.kiln-quiet-group`（可选 `.kiln-quiet-group--flush`）包裹 `.kiln-quiet-prefix` 与 `.kiln-quiet-input`，常态无边框噪音，行悬停/聚焦时显露输入底色与描边。
- **悬停显露行尾操作**：将行尾按钮放入 `.kiln-table__row-actions`，桌面端悬停或键盘聚焦行时淡入，触屏设备常显。
- **容器内贴边出血表**：在带内边距的卡片/抽屉/弹窗正文内展示表格时，给包裹容器加 `.kiln-table-wrap.kiln-table-wrap--bleed`，自动负边距对齐左右边界。

#### Timeline 时间线 & Empty 空状态
```html
<ul class="kiln-timeline">
  <!-- 节点语义：默认 | .is-primary | .is-success | .is-warning | .is-danger -->
  <li class="kiln-timeline__item is-success">
    <span class="kiln-timeline__dot"></span>
    <div class="kiln-timeline__content">
      <div class="kiln-timeline__head"><span class="kiln-timeline__title">同步完成</span><span class="kiln-timeline__time">10:42</span></div>
      <p class="kiln-timeline__desc">刷新对象缓存成功。</p>
    </div>
  </li>
</ul>

<div class="kiln-empty">
  <div class="kiln-empty__icon"><svg class="kiln-icon kiln-icon--lg"><use href=".../kiln-ui.svg#inbox"></use></svg></div>
  <div class="kiln-empty__title">暂无记录</div>
  <p class="kiln-empty__desc">说明文案</p>
  <div class="kiln-empty__actions"><button type="button" class="kiln-btn kiln-btn--primary kiln-btn--sm">新建</button></div>
</div>
```

---

### 4.5 反馈与浮层

#### Notice 内联横幅（支持 WAAPI 平滑折叠关闭）
```html
<!-- 语义：--info | --success | --warning | --danger；浅底变体加 .kiln-notice--soft -->
<div class="kiln-notice kiln-notice--warning kiln-notice--soft">
  <svg class="kiln-icon kiln-notice__icon"><use href=".../kiln-ui.svg#triangle-alert"></use></svg>
  <div class="kiln-notice__content">
    <strong class="kiln-notice__title">调试模式已开启</strong>
    <p class="kiln-notice__desc">正式站点建议关闭详细日志。</p>
  </div>
  <div class="kiln-notice__actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">前往关闭</button></div>
  <button type="button" class="kiln-notice__dismiss" data-kiln-notice-dismiss aria-label="关闭"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg></button>
</div>
```

#### Toast 轻提示（深墨浮条，纯 JS 调用或页面加载标记）
```js
KilnUI.configure({ toastPosition: 'top' }); // 可选 'top'（默认） | 'bottom-right'
KilnUI.toast.show({ id: 'sync', type: 'loading', title: '正在同步…' });
KilnUI.toast.update('sync', { type: 'success', title: '同步完成', message: '共更新 18 条记录。' });

// 连接超时后提供重试入口。syncInventory 由插件实现，失败时抛出异常。
function showSyncError() {
  let retrying = false;
  KilnUI.toast.show({
    id: 'sync', type: 'error', title: '同步失败',
    action: {
      label: '重试', dismiss: false,
      async onClick({ id }) {
        if (retrying) return;
        retrying = true;
        KilnUI.toast.update(id, { type: 'loading', title: '正在同步…' });
        try {
          await syncInventory();
          KilnUI.toast.update(id, { type: 'success', title: '同步完成' });
        } catch {
          showSyncError();
        }
      },
    },
  });
}
```
- `show` 和 `update` 都支持一个带 `label` 的 `action`。点击后会调用 `onClick(item)` 并默认立即关闭，不等待异步结果。需要原位更新时设置 `dismiss: false`，并在业务侧防止重复提交。
- `dismiss: false` 只控制按钮点击后的关闭行为。要停用自动关闭，另设 `duration: 0`。更新时省略 `action` 会移除操作按钮。
- 服务端重定向后自动弹出：在页面输出隐藏标记 `<span data-kiln-toast-on-load="success" data-toast-title="设置已保存" data-toast-message="缓存已刷新"></span>`。

#### Modal 弹窗 & Confirm 异步确认框
```html
<button type="button" class="kiln-btn kiln-btn--primary" data-kiln-modal-open="my-modal">打开弹窗</button>

<!-- 尺寸：.kiln-modal--sm (420px) | 默认 (560px) | .kiln-modal--lg (760px) -->
<div class="kiln-modal" id="my-modal" data-kiln-modal aria-hidden="true" inert>
  <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="my-modal-title">
    <header class="kiln-modal__head">
      <div><h2 class="kiln-modal__title" id="my-modal-title">标题</h2><p class="kiln-modal__desc">副标题</p></div>
      <button type="button" class="kiln-modal__close" data-kiln-modal-close aria-label="关闭"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
    </header>
    <div class="kiln-modal__body">主体内容（若含 form[data-kiln-unsaved-guard] 且已脏，关闭时自动二次确认）</div>
    <footer class="kiln-modal__foot">
      <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close>取消</button>
      <button type="button" class="kiln-btn kiln-btn--primary">保存</button>
    </footer>
  </div>
</div>
```
- 异步确认框（无需预写 HTML）：
  ```js
  const ok = await KilnUI.confirm({
    title: '确认删除？',
    description: '此操作不可撤销。',
    body: '将永久删除所选规则及历史投递记录。',
    confirmLabel: '确认删除',
    danger: true,
  }, triggerButton);
  ```

正文可用空行分段（多段时自动收进左对齐提示卡）。可通过 `icon` 覆盖默认语义图标（需为内置 49 图标之一），通过 `details` 传入影响清单，或传入 `verification: { label, code }` 要求输入指定文字后才能确认。

<a id="modal-dismissal"></a>

##### 关闭、未保存保护与焦点

- 关闭按钮、Escape、点击遮罩和 `requestClose()` 共用同一个关闭流程。`data-kiln-static` 关闭 Escape 和遮罩这两个入口，显式关闭按钮仍可用。拖选内容时从弹窗内按下鼠标、在遮罩上松开，弹窗会保留。
- 保存期间给弹窗根节点或内部 `.kiln-modal__dialog` 设置 `aria-busy="true"`，请求结束后清除。抽屉适用同一规则。仅在某个局部区域加载时，可把 `aria-busy` 放在那个区域。
- 业务需要额外拦截时，在浮层根节点监听可取消的 `kiln:modal-before-close`。事件的 `detail.reason` 为 `button`、`escape`、`backdrop` 或 `api`，`detail.trigger` 为关闭按钮或 `null`。调用 `event.preventDefault()` 可保留当前浮层。
- 标记 `data-kiln-unsaved-guard` 的表单有修改时会显示二次确认。确认框默认聚焦「继续编辑」，相关文案可通过配置项 `unsavedModalCancel` 覆盖。继续编辑会回到刚才操作的控件，放弃后返回打开浮层的按钮。从 Portal 中的菜单项打开浮层时，焦点回到菜单触发按钮。
- 保存成功后调用 `KilnUI.forms.markClean(form)` 和 `KilnUI.modal.close()`。一张确认框处理期间，再调用 `KilnUI.confirm()` 会立即返回 `false`，当前确认继续响应操作。

#### 表格弹窗与抽屉内明细

需要为可编辑多列表格留出更多空间时，在 `.kiln-modal__dialog` 上增加 `.kiln-modal__dialog--wide`。同一浮层容器切换正文时，可按面板增加 `.kiln-modal__dialog--sm` 或 `.kiln-modal__dialog--wide`。

[投递记录示例](../index.html#modal) 支持按事件、状态码搜索以及只看失败。将筛选栏和表格放在同一个正文区，记录较多时正文滚动，标题和关闭操作始终可见。

```html
<!-- 放入 .kiln-modal--lg 的 .kiln-modal__dialog，前后接标准 head 和 foot -->
<div class="kiln-modal__body kiln-modal__body--flush">
  <div class="kiln-table-wrap">
    <table class="kiln-table" aria-label="投递记录">
      <thead><tr><th scope="col">事件</th><th scope="col">结果</th></tr></thead>
      <tbody><tr><td>订单已付款</td><td><span class="kiln-status kiln-status--success">成功</span></td></tr></tbody>
    </table>
  </div>
</div>
```

在抽屉正文中并排展示字段的旧值和新值时，使用默认正文内边距，给表格容器加 `.kiln-table-wrap--framed`，通过“执行前”和“执行后”列标明两种值。可查看[审计抽屉模板](templates/detail-drawer.html)。整块抽屉正文只承载筛选栏和表格时，也可使用 `.kiln-drawer__body--flush`。

#### Drawer 侧滑抽屉
```html
<button type="button" class="kiln-btn kiln-btn--primary" data-kiln-drawer-open="my-drawer">查看详情</button>

<!-- 方向：默认右侧 | .kiln-drawer--left；宽度：--sm (380px) | 默认 (480px) | --md (540px) | --lg (640px) -->
<div class="kiln-drawer" id="my-drawer" data-kiln-drawer aria-hidden="true" inert>
  <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="my-drawer-title">
    <header class="kiln-drawer__head">
      <div><h2 class="kiln-drawer__title" id="my-drawer-title">详情</h2><p class="kiln-drawer__desc">副标题</p></div>
      <button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="关闭"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
    </header>
    <div class="kiln-drawer__body">内容</div>
    <footer class="kiln-drawer__foot">
      <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>关闭</button>
    </footer>
  </div>
</div>
```
- **双画布详情抽屉**：顶栏/底栏可加 `.kiln-drawer__head--glass` / `.kiln-drawer__foot--glass`；正文用 `.kiln-drawer__body--flush` 分段排布 `.kiln-drawer__banner`（`--warning` / `--info` / `--danger`）、纯白事实区 `.kiln-drawer__surface` 与浅灰操作台 `.kiln-drawer__workbench`（可内置 `.kiln-stepper.kiln-stepper--interactive`）。
- **伴随实时预览舞台**：在 `.kiln-drawer` 内与 `.kiln-drawer__panel` 并列放置 `.kiln-drawer__stage`（内嵌 `.kiln-phone-wrap`），宽屏（> 1120px）下自动展示毛玻璃背景与实时预览壳。
- **实时预览工作台弹窗**：给弹窗根节点加 `.kiln-modal--preview`（宽 `1080px`），内部配合 `.kiln-split` + `.kiln-sticky` + `.kiln-phone--slim`。

#### Lightbox 全屏图片灯箱
```html
<!-- 声明式：点击自动全屏放大；同 group 支持键盘左右箭头与按钮切换 -->
<div data-kiln-lightbox data-kiln-lightbox-group="product" data-kiln-lightbox-caption="主视图">
  <img src="/uploads/hero.jpg" alt="主视图">
</div>
```
- 也可通过 `KilnUI.lightbox.open([{ src, caption }], startIndex)` 命令式打开，支持 `Escape`、`ArrowLeft`、`ArrowRight` 快捷键；在可点击子元素（如删除钮）上加 `data-kiln-lightbox-ignore` 可阻止触发灯箱。

#### Popover 气泡 & Tooltip 提示
```html
<div class="kiln-popover" data-kiln-popover>
  <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-popover-trigger data-kiln-align="center">筛选说明</button>
  <div class="kiln-popover__panel" data-kiln-popover-panel hidden>
    <h3 class="kiln-popover__title">标题</h3>
    <p class="kiln-popover__desc">说明内容</p>
    <button type="button" class="kiln-btn kiln-btn--primary kiln-btn--sm" data-kiln-popover-close>知道了</button>
  </div>
</div>

<button type="button" class="kiln-btn kiln-btn--ghost" data-kiln-tooltip="悬停或键盘聚焦显示提示">带提示按钮</button>
```

---

### 4.6 SEO 与本地化插件高频组件

#### Sticky Save Bar 吸底保存浮条（自动联动脏表单守卫）
```html
<form data-kiln-unsaved-guard>
  <!-- 表单内容... -->
  <div class="kiln-save-bar" data-kiln-save-bar hidden>
    <div class="kiln-save-bar__info">
      <span class="kiln-save-bar__dot" aria-hidden="true"></span>
      <span>存在未保存的更改</span>
    </div>
    <div class="kiln-save-bar__actions">
      <button type="reset" class="kiln-btn kiln-btn--ghost kiln-btn--sm">还原</button>
      <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--sm">保存更改</button>
    </div>
  </div>
</form>
```
- 无需手写显隐代码：`form[data-kiln-unsaved-guard]` 一旦变脏即平滑滑出，调用 `KilnUI.forms.markClean(form)` 或点击 `reset` 后自动收起。

#### Tag Input 标签/关键词输入（SEO 焦点词、本地化免译规则）
```html
<div class="kiln-tag-input" data-kiln-tag-input>
  <div class="kiln-tag-input__list"></div>
  <input type="text" class="kiln-tag-input__entry" placeholder="输入后按 Enter 或逗号…">
  <input type="hidden" name="focus_keywords" data-kiln-tag-value value="WordPress SEO,多语言站点">
</div>
```
- 支持回车/中英文逗号拆词、去重、空输入退格删末尾标签，自动同步至隐藏 `<input>` 并派发 `kiln:tags-change`（`detail: { values }`）。

#### Repeater 动态规则行（301 重定向、多语言术语表）
```html
<!-- 2 列用 .kiln-repeater--2col，3 列用 .kiln-repeater--3col；data-min-rows 控制最少保留行数 -->
<div class="kiln-repeater kiln-repeater--2col" data-kiln-repeater data-min-rows="1">
  <div class="kiln-repeater__head"><span>源文</span><span>译文</span><span></span></div>
  <div class="kiln-repeater__list">
    <div class="kiln-repeater__row">
      <input class="kiln-input" name="terms[0][src]" value="仪表盘">
      <input class="kiln-input" name="terms[0][dst]" value="Dashboard">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon" data-kiln-repeater-remove aria-label="删除"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg></button>
    </div>
  </div>
  <template data-kiln-repeater-template>
    <div class="kiln-repeater__row">
      <input class="kiln-input" name="terms[__INDEX__][src]" placeholder="源文">
      <input class="kiln-input" name="terms[__INDEX__][dst]" placeholder="译文">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon" data-kiln-repeater-remove aria-label="删除"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg></button>
    </div>
  </template>
  <div class="kiln-repeater__foot">
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-repeater-add>添加一行</button>
    <span class="kiln-hint">共 <strong class="kiln-num" data-kiln-repeater-count>1</strong> 条</span>
  </div>
</div>
```
- 新增行自动替换 `__INDEX__` 并调用 `KilnUI.init(row)`（行内包含 `data-kiln-listbox` 也会自动生效），派发 `kiln:repeater-change`（`detail: { count }`）。

#### WP Media Picker 媒体库预览槽位（OG 封面图、Logo、自定义国旗）
```html
<!-- 正方形 Logo/国旗槽位加 .kiln-media-picker--square -->
<div class="kiln-media-picker" data-kiln-media-picker data-empty-name="未设置封面图" data-empty-hint="推荐 1200 × 630 px">
  <div class="kiln-media-picker__thumb"><svg class="kiln-icon kiln-icon--lg"><use href=".../kiln-ui.svg#image"></use></svg></div>
  <div class="kiln-media-picker__meta">
    <span class="kiln-media-picker__name">未设置封面图</span>
    <span class="kiln-media-picker__hint">推荐 1200 × 630 px</span>
  </div>
  <div class="kiln-media-picker__actions">
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-media-pick>选择图片</button>
    <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-media-clear hidden>移除</button>
  </div>
  <input type="hidden" name="og_image_id" data-kiln-media-id>
  <input type="hidden" name="og_image_url" data-kiln-media-url>
</div>
```
- WordPress 后台使用 WP 适配并调用 `wp_enqueue_media()` 后点击自动唤起原生 `wp.media()` 弹窗并回填附件 ID 与 URL；脱离 WP 环境自动降级本地文件预览；派发 `kiln:media-change`（`{ id, url, filename }`）。

#### Color Input 轻量颜色选择器
```html
<div class="kiln-color" data-kiln-color>
  <div class="kiln-color__control">
    <span class="kiln-color__swatch"><input type="color" value="#2271b1" aria-label="取色"></span>
    <input type="text" class="kiln-color__hex" name="accent_color" value="#2271b1" maxlength="7">
  </div>
  <div class="kiln-color__presets">
    <button type="button" class="kiln-color__preset" style="--swatch:#2271b1" data-kiln-color-preset="#2271b1" aria-label="WP Blue"></button>
    <button type="button" class="kiln-color__preset" style="--swatch:#087b78" data-kiln-color-preset="#087b78" aria-label="Teal"></button>
  </div>
</div>
```
- 双向同步原生取色器、Hex 输入与预设圆点，派发 `kiln:color-change`（`detail: { value }`）。

#### SEO SERP 实时预览 & 字符长度计量条
```html
<div class="kiln-serp" data-kiln-serp data-device="desktop" data-serp-base-url="https://example.com/" data-serp-title-for="seo-title" data-serp-slug-for="seo-slug" data-serp-desc-for="seo-desc">
  <div class="kiln-serp__site">
    <span class="kiln-serp__favicon">S</span>
    <div class="kiln-serp__site-copy"><span class="kiln-serp__site-name">Site</span><span class="kiln-serp__url"></span></div>
  </div>
  <h3 class="kiln-serp__title"></h3>
  <p class="kiln-serp__desc"></p>
</div>

<input class="kiln-input" id="seo-title" value="文章标题">
<div class="kiln-meter" data-kiln-meter-for="seo-title" data-min="15" data-ideal-max="35" data-max="42">
  <div class="kiln-meter__meta"><span class="kiln-meter__status" data-kiln-meter-status></span><span data-kiln-meter-count></span></div>
  <div class="kiln-meter__track"><div class="kiln-meter__fill"></div></div>
</div>
```
- 切换桌面/移动端宽度：设置 `.kiln-serp` 的 `data-device="desktop|mobile"`；计量条按 `data-min` / `data-ideal-max` / `data-max` 自动切换 `low / good / warn / over` 状态色。
- **带缩略图卡片变体**：`.kiln-serp.kiln-serp--card` 内放置 `.kiln-serp__thumb`（`64×64`）与 `.kiln-serp__content`。
- **浅色毛玻璃保存条**：给 `.kiln-save-bar` 追加 `.kiln-save-bar--light` 可切换为更轻盈的亮色毛玻璃底条。

#### 多图相册、行内小图/色卡、拖拽排序与移动端预览壳
- **多图相册网格**：`.kiln-gallery-grid` > `.kiln-gallery-tile`（支持 `.is-dragging` / `.is-drop-target`、角标 `.kiln-gallery-tile__badge`、右上移除 `.kiln-gallery-tile__del`、左下动作 `.kiln-gallery-tile__action`）。
- **主图和空相册**：给网格追加 `.kiln-gallery-grid--hero`，首张图片占两行两列。网格末尾用 `button.kiln-gallery-add`，无图时用 `button.kiln-gallery-empty` 替代整个网格。插件负责增删、调整顺序和同步主图角标。
- **行内小图与色卡触发块**：`.kiln-inline-thumb`（`36px`；紧凑版 `.kiln-inline-thumb--sm` `32px`；状态类 `.has-img` / `.has-swatch` / `.has-override`）与 `14px` 行内色点 `.kiln-color-dot`。
- **拖拽排序与方形裁切**：列表项使用 `.kiln-sortable-item`（`.is-dragging` / `.is-drop-before` / `.is-drop-after`）+ `.kiln-drag-handle`；1:1 媒体焦点裁切画布使用 `.kiln-crop-square`。
- **移动端实时预览壳**：`.kiln-phone-wrap`（顶条 `.kiln-phone-wrap__bar` + `.kiln-phone-wrap__title`）+ `.kiln-phone`（嵌入紧凑版 `.kiln-phone--slim`），内部组合 `.kiln-phone__bezel` > `.kiln-phone__chrome`（`.kiln-phone__url`）+ `.kiln-phone__screen`（可内置 `.kiln-phone-gallery` 主图与缩略图条）+ `.kiln-phone__dock`。

#### Combobox 搜索多选/单选下拉

在原生 `<select>`（可带 `multiple`）上添加 `data-kiln-combobox`，自动渲染可搜索浮层与可删标签回显，并同步原生 `change` 事件与脏表单守卫：

```html
<select data-kiln-combobox multiple data-placeholder="选择目标语言…" data-search-placeholder="搜索语言…">
  <option value="en_US" selected>英语（United States）</option>
  <option value="ja">日语（日本語）</option>
</select>
```

#### Batch 批量任务进度卡、Diff 对比 & Log 日志流

- **批量任务进度卡**：`.kiln-batch`（状态类 `is-running` / `is-done` / `is-warning` / `is-error`），内部组合 `.kiln-batch__head`（`.kiln-batch__dot` + `.kiln-batch__title` + `.kiln-batch__actions`）、`.kiln-progress` 与 `.kiln-batch__metrics` 分项计数行。
- **双栏变更对比**：`.kiln-diff` 内放置两个 `.kiln-diff__pane`（可加 `.kiln-diff__pane--removed` / `.kiln-diff__pane--added`，行内高亮用 `<del class="kiln-diff__del">` 与 `<ins class="kiln-diff__ins">`）。
- **结构化日志流**：`.kiln-log` > `.kiln-log__head` + `.kiln-log__body`，每行 `.kiln-log__row`（支持 `--success` / `--warning` / `--error`）包含 `.kiln-log__time`、`.kiln-log__level`、`.kiln-log__msg`。

---

## 5. 完整 JavaScript API（TypeScript 签名）

[可用方法索引](phase-4/public.json)的 `methods` 以 `KilnUI` 为根。静态检查识别直接调用，别名和动态取值需自行验证。

**浮层与动态字段**　打开抽屉或弹窗时节点会移动到 Portal。初始化时保留浮层根引用，后续用 `drawer.querySelector(...)` 取字段，将表单事件绑定在表单或浮层内。不要在原页面根反复查找已移走的字段。切换记录后核对 ID、草稿、关闭焦点和再次打开。`kiln:modal-open` 和 `kiln:modal-close` 从浮层冒泡，`kiln:modal-discard` 由被放弃的表单自身接收，勿模拟派发来跳过确认。

**媒体选择**　普通 Web 可在选择器上监听 `kiln:media-pick`，调用 `event.preventDefault()` 接管选择，再用 `event.detail.apply({ id, url, filename, meta })` 回填。默认本地预览不会上传。WP 由适配层接管并依赖该页加载的媒体库。

```ts
interface ToastAction {
  label: string;
  dismiss?: boolean;
  onClick?: (item: { id: string }) => void;
}

interface KilnUI {
  readonly __kilnLoaded: true;
  readonly version: string;

  configure(options: {
    spriteUrl?: string;
    toastPosition?: 'top' | 'bottom-right';
    i18n?: Partial<Record<string, string>>;
  }): KilnUI;

  /** 幂等初始化容器内的所有交互组件（自动回收断连 Portal 节点） */
  init(root?: Document | Element): void;

  /** 清理指定容器内（或已断连）的 Portal 浮层与观察器 */
  destroy(root?: Element | null): void;

  /** 将当前 .kiln-admin 的 --kiln-primary* 变量立即同步至 .kiln-portal */
  syncTheme(sourceEl?: Element | null): void;

  toast: {
    show(opts: {
      id?: string;
      type?: 'info' | 'success' | 'warning' | 'error' | 'loading';
      title?: string;
      message?: string;
      duration?: number; // loading 始终为 0（不自动关闭）
      action?: ToastAction;
    }): object | null;
    update(id: string, opts: {
      type?: 'info' | 'success' | 'warning' | 'error' | 'loading';
      title?: string;
      message?: string;
      duration?: number;
      action?: ToastAction;
    }): object | null;
    dismiss(id?: string): void;
    clear(): void;
  };

  modal: {
    open(idOrElement: string | Element, trigger?: HTMLElement | null): void;
    close(): void;
    /** 检查忙碌状态、可取消的关闭事件和未保存的表单。 */
    requestClose(trigger?: HTMLElement | null): void;
    getActive(): Element | null;
  };

  drawer: KilnUI['modal'];

  confirm(opts?: {
    title?: string;
    description?: string;
    body?: string;
    icon?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    warning?: boolean;
    details?: string[];
    verification?: { label: string; code: string };
  }, trigger?: HTMLElement | null): Promise<boolean>;

  prompt(opts?: {
    title?: string;
    description?: string;
    icon?: string;
    label?: string;
    placeholder?: string;
    defaultValue?: string;
    inputType?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    validate?: (value: string) => boolean | string;
  }, trigger?: HTMLElement | null): Promise<string | null>;

  copy(text: string, opts?: {
    successMessage?: string;
    errorMessage?: string;
    toast?: boolean;
  }): Promise<boolean>;

  forms: {
    markClean(form: HTMLFormElement): void;
    isDirty(form: HTMLFormElement): boolean;
  };

  lightbox: {
    open(items: string | { src: string; caption?: string } | Array<string | { src: string; caption?: string }>, startIndex?: number): void;
    close(): void;
  };
}
```

---

## 6. WordPress 宿主防冲突与常见坑（Anti-Patterns）

1. **不要把组件放在 `.kiln-admin` 外面**：样式不会生效，且 WordPress 核心样式会介入。
2. **不要在插件 CSS 里写 `.kiln-admin a { color: ... }`**：会以更高特异性覆盖 `<a class="kiln-btn kiln-btn--primary">` 的白色文字；若确实需要，请用 `:where(.kiln-admin a)`。
3. **不要忘记给 `<button>` 加 `type="button"`**：在 `<form>` 内省略 `type` 会导致点击触发按钮误提交表单。
4. **AJAX 替换列表或表单后不要漏调 `KilnUI.init(root)`**：否则新插入的 Listbox、Dropdown、Tabs、Segmented、Unsaved Guard 不会自动绑定。
5. **嵌套浮层键盘顺序**：在 Modal / Drawer 内打开 Listbox、Dropdown 或 Popover 时，按 `Escape` 会优先关闭最内层浮层，再按一次才关闭外层 Modal / Drawer，无需业务侧手动拦截。
6. **WP 核心表单覆写已内置处理**：`src/css/12-wp-compat.css` 已压制 WordPress `forms.css` 在 `checkbox/radio:checked::before` 插入 Dashicons 勾号，以及 `.wp-core-ui select` 的 `max-width: 25rem` 限制。
