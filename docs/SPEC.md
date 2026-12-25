# Kiln UI 全组件使用规范与开发手册 (v2.1.0)

[AI 总入口](../AGENTS.md) · [选型与反例](ai/registry.md) · [精确类名与属性](ai/public.json)

本文是组件标记、事件与公共 API 的参考。首次集成请先看[双宿主接入指南](INTEGRATION.md)；独立 Web 后台可对照[独立后台示例](examples/web.php)，WordPress 插件可对照[可运行的 PHP 插件](examples/kiln-example.php)。

## AI 按行切片速查目录（请按需读取对应行号区间，勿整篇吞入）

| 查阅主题 | 行号区间 (`StartLine–EndLine`) |
| --- | --- |
| §1 接入与全局作用域规则 | `26–66` |
| §2 Design Tokens 与布局工具类 (.kiln-shell / stack / grid / split) | `70–99` |
| §3 图标白名单（152 个 UI 图标 + 8 个品牌图标完整列表） | `103–130` |
| §4.1 布局与导航（App Shell / Workbench / Entry / 页头 / Stepper / Tabs / Disclosure） | `136–362` |
| §4.2 按钮与下拉菜单（Button / Dropdown） | `364–397` |
| §4.3 表单录入（Input / Secret & Copy / Listbox / Switch & Choice / Segmented / Dropzone / Date Range / Number & Slider / OTP） | `399–615` |
| §4.4 数据展示（Card & KV / Stat / 自适应与对比 Table / Badge & Indicator & Avatar & Image / 加载骨架与全屏启动 / Timeline & Empty & Code Block） | `617–939` |
| §4.5 反馈与浮层（Notice / Result / Toast / Modal & Confirm / Drawer / Lightbox / Popover & Tooltip / Popconfirm / Command） | `941–1150` |
| §4.6 复合业务控件（Save Bar / Tag Input / Repeater / Media & Color / SERP / Combobox / Diff & Log） | `1152–1293` |
| §4.7 其他（Affix 固钉 / BorderBeam 边框流光 / AI 构建特效 / Watermark 水印 / 全局配置） | `1295–1354` |
| §5 完整 JavaScript API（TypeScript 签名与自定义事件） | `1356–1572` |
| §6 WordPress 宿主防冲突与常见坑 | `1574–1583` |

---

## 1. 接入与全局规则

### 1.1 资源注册与双宿主挂载

保留 `dist/` 里的 `manifest.json` 和 `css/`、`js/`、`icons/` 相对目录结构（可用 `scripts/init-project.mjs` 一键拷贝至项目目录），详见[双宿主接入指南](INTEGRATION.md)：

- **现代 Web Admin（默认首选）**：仅引入核心 `kiln-ui.min.css`、`kiln-ui.min.js` 与 `icons/`。从零搭建独立后台使用 `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]`；嵌入已有后台时在主内容区包裹 `<div class="kiln-admin"><div class="kiln-shell">…</div></div>`（宿主存在固定顶栏时覆写 `--kiln-host-top`）。
- **WordPress 插件深度适配**：除核心资源外，额外引入适配层——`kiln-ui-wp.min.css` 必须在核心 CSS **之后**加载，`kiln-ui-wp.min.js` 必须在核心 JS **之前**加载。注册菜单后取得实际 `hook_suffix`，仅在匹配的后台页面入队，可参照[示例主文件](examples/kiln-example.php)或使用 [PHP 助手](wp-helper.php)。

### 1.2 根容器、局部嵌入与多实例共存

- **现代 Web Admin 常规根容器**：所有组件必须位于 `.kiln-admin` 容器内：
  ```html
  <div class="kiln-admin my-app">
    <div class="kiln-shell">...</div>
  </div>
  ```
- **WordPress 插件整页与局部嵌入**：
  - 整页插件：`div.wrap.kiln-admin.my-plugin-root > div.kiln-shell`（复用 WP 原生菜单与顶栏，严禁嵌套 `.kiln-app`）。
  - 局部嵌入：文章元框、列表单元格和分类字段使用 `.kiln-admin.kiln-admin--embedded` 包裹输出，保留主题变量与控件兼容样式，沿用宿主背景、留白与原生 `<form>`（见[原生页面接入示例](INTEGRATION.md#wp-embedded)）。
  - **WordPress 专用类（`wpOnly`，仅限已加载 `kiln-ui-wp.css` 的 WP 后台，Web Admin 严禁使用）**：
    - `.kiln-admin--fullbleed`：叠加于 `.wrap.kiln-admin.kiln-admin--fullbleed`，消除 WP `#wpcontent` 左侧留白并让页面画布通栏铺底。
    - `.kiln-admin--metabox`：叠加于 `.kiln-admin.kiln-admin--embedded.kiln-admin--metabox`，为文章/CPT 侧栏元框提供紧凑纵向网格与 `13px` 正文字号。
    - `.kiln-metabox-result`：元框内带边框浅底的可滚动结果框（最高 `360px`），用于展示诊断或回执输出。
- **防重复加载**：多模块或多插件同时引入 `kiln-ui.js` 时，通过 `window.KilnUI.__kilnLoaded` 自动跳过重复绑定，并核对 `buildId` 提示版本冲突。
- **AJAX 局部刷新**：插入新 DOM 后调用 `KilnUI.init(container)`（幂等且自动回收断连 Portal 节点）；替换旧 DOM 前显式调用 `KilnUI.destroy(container)`。
- **原生 `hidden` 属性**：`.kiln-admin [hidden]` 与 `.kiln-portal [hidden]` 强制 `display: none !important`，任意组件均可直接通过 `el.hidden = true/false` 显隐。

### 1.3 按业务自定义主题主色（自动同步浮层）

```css
.my-app.kiln-admin {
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
| **语义色** | `--kiln-primary` / `--kiln-success` / `--kiln-warning` / `--kiln-danger` / `--kiln-info` | `#3b5bdb` / `#087b78` / `#a65f00` / `#b42318` / `#2f54eb` | 主色 / 成功 / 警告 / 危险 / 信息（均配有 `-soft` 与 `-border`；错误焦点环 `--kiln-focus-ring-danger`） |
| **深墨与预览** | `--kiln-ink-text*` / `--kiln-ink-info|success|warning|danger` / `--kiln-serp-text|muted|link` | 暗色高对比度色阶 / 搜索结果语义色 | 深墨 Toast、吸底条与搜索预览专属语义色 |
| **整数字号** | `--kiln-text-xs` / `sm` / `md` / `lg` / `xl` / `2xl` | `12 / 13 / 14 / 15 / 18 / 22px` | 严格整数像素，禁止 `.5px` |
| **圆角体系** | `--kiln-radius-xs` / `--kiln-radius-control` / `--kiln-radius-md` / `--kiln-radius-lg` | `4px` / `6px` / `8px` / `10px` | 徽章与小标签 / 控件 / 浮层与嵌套块 / 主卡片与弹窗 |
| **层级** | `--kiln-z-header` / `--kiln-z-backdrop` / `modal` / `popover` / `toast` / `tooltip` | `30` / `100000` ~ `100200` | 吸顶页头 / 浮层体系安全高于 WP `#wpadminbar (99999)` |

### 2.2 布局容器与工具类

| 类名 | 用途 |
| --- | --- |
| `.kiln-shell` / `.kiln-shell--narrow` / `.kiln-shell--dashboard` / `.kiln-shell--wide` | 页面居中定宽容器（`1040px` / `780px` / `920px` / `1280px`） |
| `.kiln-stack` / `.kiln-stack--sm` / `.kiln-stack--lg` | 纵向等距堆叠（`16px` / `8px` / `24px`） |
| `.kiln-cluster` / `.kiln-cluster--between` / `.kiln-cluster--end` / `.kiln-cluster--nowrap` | 横向换行排布 / 两端对齐 / 右对齐 / 禁止换行 |
| `.kiln-grid` / `.kiln-grid--3` / `.kiln-grid--4` / `.kiln-grid--auto` | 响应式 2 列 / 3 列 / 4 列 / 按 `--kiln-grid-min`（默认 240px）自动填充网格（移动端自动单列） |
| `.kiln-form-row` / `.kiln-form-row--3` / `.kiln-form-row--2-1` / `.kiln-form-row--inline-action` | 多列表单行（2 列 / 3 列 / 2:1 / 输入 + 尾部操作钮，移动端自动单列） |
| `.kiln-split` / `.kiln-split--sidebar-left` / `.kiln-sticky` | 主从两栏布局（默认右侧辅助栏，`--sidebar-left` 切换左侧辅助栏，支持 `--kiln-split-aside` 自定义宽）与随滚动吸顶 |
| `.kiln-divider`（`.kiln-divider--dashed` / `.kiln-divider--vertical` / `.kiln-divider--text` / `.kiln-divider--left`） / `.kiln-kicker` | 分割线（水平实线、虚线、垂直行内分隔、居中或居左文字分隔；位于 `.kiln-stack` 内自动收口间距） / 大写眉标小标题 |
| `.kiln-editor-bar`（`.is-scrolled`） | 编辑页单行吸顶顶栏（返回钮 + 面包屑 + 操作区；滚动后加 `.is-scrolled` 显通栏毛玻璃底边） |
| `.kiln-dirty-dot` | 编辑页操作区的「未保存」标记。初始加 `hidden`，监听表单 `kiln:dirty-change`，按 `event.detail.dirty` 显隐。保存成功后调用 `KilnUI.forms.markClean(form)`。 |
| `.kiln-canvas-tabs` | 卡片外的下划线页签。沿用下方 `data-kiln-tabs` 的角色、属性和面板结构，列表类换成 `.kiln-canvas-tabs`，按钮类换成 `.kiln-card__tab`。 |
| `.kiln-num` / `.kiln-mono` / `.kiln-truncate` / `.kiln-clamp-2` / `.kiln-clamp-3` / `.kiln-sr-only` / `.kiln-quiet-link` | 等宽数字 / 等宽代码 / 单行省略 / 多行截断（2 行或 3 行） / 仅读屏可见文本 / 低噪音文字链接 |
| `.kiln-text-muted` / `.kiln-text-subtle` / `.kiln-text-success` / `.kiln-text-warning` / `.kiln-text-danger` | 辅助文字 / 弱化文字 / 成功、警告、危险语义文字色 |

---

## 3. 图标系统（152 个内置 Lucide 图标 + 8 个平台品牌图标）

核心 UI 图标通过 SVG `<use>` 引用 `kiln-ui.svg`，尺寸可选默认 `16px`、`.kiln-icon--sm`（`14px`）、`.kiln-icon--lg`（`20px`）：

```html
<svg class="kiln-icon" aria-hidden="true">
  <use href="./dist/icons/kiln-ui.svg#plus"></use>
</svg>
```

可选单色平台品牌标识位于独立的 `kiln-brands.svg`（包含 openai / claude / gemini / perplexity / deepseek / meta / google / bing 共 8 个符号），使用时需叠加 `.kiln-icon--brand`（填充 `currentColor`、关闭描边）：

```html
<svg class="kiln-icon kiln-icon--brand" aria-hidden="true">
  <use href="./dist/icons/kiln-brands.svg#openai"></use>
</svg>
```

**可用图标完整列表（152 个核心 UI 图标，切勿使用此列表之外的名称）**：
- **导航与方向**：`arrow-left`、`arrow-right`、`arrow-up-right`、`chevron-down`、`chevron-up`、`chevron-left`、`chevron-right`、`external-link`、`menu`
- **状态与安全**：`check`、`circle-check`、`circle-alert`、`triangle-alert`、`info`、`shield-check`
- **通用操作与编辑**：`plus`、`x`、`search`、`filter`、`sliders-horizontal`、`copy`、`eye`、`eye-off`、`pencil`、`trash-2`、`refresh-cw`、`download`、`upload`、`more-horizontal`、`more-vertical`
- **后台对象与工具**：`settings`、`inbox`、`file-text`、`file-check`、`file-warning`、`folder`、`link`、`tag`、`book-open`、`bell`、`calendar`、`clock`、`key`、`database`、`globe`、`user`、`code`、`image`、`languages`
- **布局与界面控制**：`home`、`layout-dashboard`、`layout-grid`、`minus`、`arrow-up`、`arrow-down`、`arrow-up-down`、`grip-vertical`、`rotate-ccw`、`save`、`users`、`lock`、`log-out`、`circle-help`
- **电商与订单履约**：`shopping-bag`、`shopping-cart`、`store`、`package`、`package-check`、`truck`、`warehouse`、`boxes`、`barcode`、`credit-card`、`wallet`、`receipt`、`percent`、`ticket`、`badge-dollar-sign`、`tags`、`star`、`heart`
- **AI & Automation**：`sparkles`、`bot`、`brain`、`wand-sparkles`、`cpu`、`workflow`、`message-square`、`send`、`zap`、`loader-circle`
- **Tools & Utilities**：`wrench`、`hammer`、`terminal`、`braces`、`file-code`、`file-json`、`file-spreadsheet`、`scissors`、`crop`、`clipboard-check`、`maximize-2`、`share-2`
- **SEO & GEO**：`trending-up`、`trending-down`、`bar-chart-3`、`line-chart`、`target`、`radar`、`scan-search`、`link-2`、`unlink`、`list-tree`、`network`、`quote`、`hash`、`compass`、`map-pin`、`flag`、`sun`、`moon`、`panel-left`、`mail`、`phone`、`archive`、`pin`、`bookmark`、`coins`、`banknote`、`gift`、`shopping-basket`、`qr-code`、`undo-2`、`repeat`、`message-circle`、`mic`、`paperclip`、`sliders-vertical`、`activity`、`layers`、`calculator`、`ruler`、`palette`、`type`、`eraser`、`printer`、`chart-pie`、`gauge`、`rss`、`award`、`route`、`search-check`

---

## 4. 全组件逐一用法速查（Copy-Paste 范例）

### 4.1 布局与导航

<a id="app-shell"></a>

#### 独立后台外壳（App Shell）

仅供没有主导航的 Web 后台选用（完整实现见[独立后台示例](examples/web.php)）。`.kiln-shell` 控制内容宽度，可单独使用；已有外壳的后台只需接入内容区 `.kiln-admin`。

```html
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-app" data-kiln-app="my.app.sidebar">
      <a class="kiln-app__skip" href="#kiln-main">跳到主内容</a>
      <div class="kiln-app__dock">
        <aside class="kiln-app__sidebar">
          <div class="kiln-app__brand">
            <span class="kiln-app__mark" aria-hidden="true">K</span>
            <span class="kiln-app__name">管理控制台</span>
            <button type="button" class="kiln-drawer__close kiln-app__close" data-kiln-drawer-close aria-label="关闭菜单"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
          </div>
          <nav class="kiln-app__nav" id="app-nav" aria-label="主导航">
            <details open>
              <summary class="kiln-app__item">业务管理 <svg class="kiln-icon kiln-icon--sm kiln-app__caret" aria-hidden="true"><use href=".../kiln-ui.svg#chevron-right"></use></svg></summary>
              <div class="kiln-app__children">
                <a class="kiln-app__item" href="/overview" aria-current="page">经营概览</a>
                <a class="kiln-app__item" href="/orders">订单列表</a>
              </div>
            </details>
          </nav>
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-app__collapse" aria-controls="app-nav" aria-expanded="true">
            <span data-kiln-collapse>收起侧栏</span><span data-kiln-expand hidden>展开</span>
          </button>
        </aside>
      </div>
      <div class="kiln-app__workspace">
        <header class="kiln-app__bar">
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-app__menu" aria-label="打开菜单" aria-controls="app-menu" aria-haspopup="dialog" aria-expanded="false"><svg class="kiln-icon"><use href=".../kiln-ui.svg#menu"></use></svg></button>
          <ol class="kiln-breadcrumb"><li>业务管理</li><li aria-current="page">经营概览</li></ol>
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-app__account">林溪</button>
        </header>
        <main><div class="kiln-shell"><h1 class="kiln-title" id="kiln-main" tabindex="-1">经营概览</h1></div></main>
      </div>
      <div class="kiln-drawer kiln-drawer--left kiln-app-drawer" id="app-menu" data-kiln-drawer aria-hidden="true" inert>
        <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-label="导航菜单"><div class="kiln-drawer__body"></div></div>
      </div>
    </div>
  </div>
</body>
```

- `data-kiln-app="项目专属键"` 记住桌面收起偏好（空值不读写 localStorage），默认宽 `232px`、收起后 `96px`。
- 导航内仅给当前链接标 `aria-current="page"`；切换路由后调用 `KilnUI.init(app)` 自动展开上级分组，替换外壳前调用 `KilnUI.destroy(app)`。
- 容器宽度 `≤ 820px` 时侧栏自动移入左抽屉（沿用 `kiln:modal-open` / `kiln:modal-close` 事件，Esc 关闭归还焦点至 `.kiln-app__menu`）。

<a id="workbench"></a>

#### 独立编辑与预览（Workbench）

适用于双栏发布/配置工作台（完整交互见[工作台示例](examples/orders.php)与[交互脚本](examples/orders.js)）。核心仅管理面板可见性、焦点与按钮文案；业务侧负责读写数据与生成预览。

```html
<div class="kiln-shell kiln-workbench" data-kiln-workbench>
  <form data-kiln-unsaved-guard class="kiln-stack">
    <header class="kiln-editor-bar">
      <div class="kiln-editor-bar__left">
        <a class="kiln-editor-bar__back" href="/items" aria-label="返回列表"><svg class="kiln-icon"><use href=".../kiln-ui.svg#arrow-left"></use></svg></a>
        <div class="kiln-editor-bar__crumb">
          <a class="kiln-editor-bar__parent" href="/items">商品管理</a>
          <span class="kiln-editor-bar__sep" aria-hidden="true">/</span>
          <h1 class="kiln-editor-bar__title" id="kiln-main" tabindex="-1">编辑商品</h1>
        </div>
      </div>
      <div class="kiln-editor-bar__actions">
        <span class="kiln-dirty-dot" hidden>未保存</span>
        <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-preview-toggle data-kiln-preview-label="预览" data-kiln-edit-label="返回编辑" data-kiln-hide-label="收起预览" aria-controls="item-preview">
          <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#eye"></use></svg><span data-kiln-preview-label>预览</span>
        </button>
        <button type="submit" class="kiln-btn kiln-btn--primary">保存更改</button>
      </div>
    </header>
    <div class="kiln-workbench__panes">
      <section data-kiln-edit class="kiln-stack" tabindex="-1" aria-label="编辑表单"><!-- 表单卡片 --></section>
      <aside id="item-preview" data-kiln-preview class="kiln-workbench__preview" tabindex="-1" aria-label="实时预览" hidden><!-- 预览内容 --></aside>
    </div>
  </form>
</div>
```

- 切换按钮使用 `data-kiln-preview-toggle` 与指向预览区 ID 的 `aria-controls`，并通过 `data-kiln-preview-label`、`data-kiln-edit-label`、`data-kiln-hide-label` 指定三种状态文案（按钮含图标时给文字节点加空属性 `data-kiln-preview-label`）。
- 视口 `> 1120px` 且工作台宽 `≥ 780px` 时双栏并排显示，可收起预览；更窄时单栏切换并支持 Esc 回到编辑。预览正文配合 `.kiln-multiline` 保留换行并断开长串。
- 初次加载及保存成功后调用 `KilnUI.forms.markClean(form)`；动态替换前调用 `KilnUI.destroy(container)`，挂载后调用 `KilnUI.init(container)`。

#### 登录和系统页（Entry）

仅限独立现代 Web Admin 使用（完整示例见[独立入口](examples/entry.php)）；已有后台或 WordPress 继续沿用宿主登录与异常页，局部错误改用页内 `.kiln-notice`。

```html
<body class="kiln-standalone">
  <div class="kiln-admin">
    <main class="kiln-entry kiln-stack">
      <div class="kiln-app__brand"><span class="kiln-app__mark" aria-hidden="true">K</span><span class="kiln-app__name">管理控制台</span></div>
      <section class="kiln-card">
        <div class="kiln-card__body kiln-stack">
          <div>
            <p class="kiln-kicker">SIGN IN</p>
            <h1 class="kiln-title">登录工作台</h1>
            <p class="kiln-subtitle">输入工作邮箱与登录密码以继续。</p>
          </div>
          <form method="post" action="/login" class="kiln-stack">
            <label class="kiln-field"><span class="kiln-label">邮箱</span><input class="kiln-input" type="email" name="email" required></label>
            <label class="kiln-field"><span class="kiln-label">密码</span><input class="kiln-input" type="password" name="password" required></label>
            <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--block">登录</button>
          </form>
        </div>
      </section>
    </main>
  </div>
</body>
```

#### Page Shell 页头、通栏应用页头、面包屑与子导航

- **通栏纯白应用页头（`.kiln-app-header`）**：置于 `.kiln-admin` 顶部（位于 `.kiln-shell` 之前；内宽默认 `1040px`，可选 `.kiln-app-header--narrow` `780px`、`.kiln-app-header--wide` `1280px`；贴合 WP `.wrap` 顶部通栏加 `.kiln-app-header--bleed`），含大写眉标、标题、说明、右侧操作与贴底 `2px` 主色下划线导航：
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
- 修饰与状态类：加 `.kiln-stepper--compact` 切换为适应内容宽度的窄版紧凑步骤条；加 `.kiln-stepper--vertical` 切换为纵向步骤条（适合抽屉、侧栏或带详细说明的审批流）；需要副标题时用 `.kiln-stepper__body` 包裹 `.kiln-stepper__label` 与 `.kiln-stepper__desc`；步骤状态支持 `.is-done`（已完成）、`.is-active`（当前步骤）、`.is-warning`（待处理/预警）、`.is-error`（失败/驳回）、无类（未开始）；可点击切换的步骤条在 `<ol>` 上加 `.kiln-stepper--interactive` 并在每步内放 `<button type="button" class="kiln-stepper__btn">`。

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

  <!-- 多行文本域（等宽代码加 .kiln-textarea--mono） -->
  <textarea class="kiln-textarea kiln-textarea--mono" rows="3"></textarea>
</div>
```
- 紧凑高度修饰符：`.kiln-input--sm`（30px，适用于表格筛选栏）；隐藏数字框上下微调箭头加 `.kiln-input--no-spin`。

#### Secret 密钥输入 & Copyable 只读复制框
```html
<div class="kiln-secret">
  <input class="kiln-input kiln-input--mono" type="password" name="api_key" value="sk_live_xxx">
  <button type="button" class="kiln-secret__toggle" data-kiln-secret-toggle aria-label="显示内容">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#eye"></use></svg>
  </button>
</div>

<div class="kiln-copyable">
  <code class="kiln-copyable__value">https://api.example.com/v1/webhooks/orders</code>
  <button type="button" class="kiln-copyable__btn" data-kiln-copy="https://api.example.com/v1/webhooks/orders" data-copy-success="已复制端点" aria-label="复制">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#copy"></use></svg>
  </button>
</div>
```

#### Listbox 增强下拉（基于原生 `<select>`）
```html
<!-- 筛选条可用 .kiln-select--sm（运行时自动生成紧凑包装 .kiln-listbox--sm）；校验错误加 aria-invalid="true"；支持 optgroup 与 disabled -->
<select class="kiln-select" name="region" data-kiln-listbox>
  <optgroup label="常用">
    <option value="sh" selected>华东（上海）</option>
    <option value="sg">亚太（新加坡）</option>
  </optgroup>
</select>
```
- 选中变化自动触发原生 `<select>` 的 `change` 事件（`bubbles: true`），可直接随 `<form>` 提交。注意：`.kiln-listbox*`（含 `.kiln-listbox--sm`）均由脚本运行时生成，严禁手写。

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

<!-- AI 辅助输入框（单行 Input 内嵌尾部触发；多行 Textarea 自动融合底部操作栏） -->
<div class="kiln-ai-field" data-kiln-ai-field>
  <input class="kiln-input" type="text" placeholder="输入标题…">
  <div class="kiln-ai-field__actions">
    <button type="button" class="kiln-ai-field__undo" data-kiln-ai-undo hidden>撤销</button>
    <button type="button" class="kiln-ai-field__btn" data-kiln-ai-trigger aria-label="AI 协助">
      <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#sparkles"></use></svg>
    </button>
  </div>
</div>

<div class="kiln-ai-field" data-kiln-ai-field>
  <textarea class="kiln-textarea" rows="4" placeholder="输入正文或中文想法…"></textarea>
  <div class="kiln-ai-field__bar">
    <div class="kiln-ai-field__chips">
      <button type="button" class="kiln-ai-field__chip" data-kiln-ai-action="translate">译为英文</button>
      <button type="button" class="kiln-ai-field__chip" data-kiln-ai-action="polish">润色去 AI 味</button>
    </div>
    <div class="kiln-ai-field__actions">
      <button type="button" class="kiln-ai-field__undo" data-kiln-ai-undo hidden>撤销</button>
      <button type="button" class="kiln-ai-field__btn" data-kiln-ai-trigger>
        <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#sparkles"></use></svg>
        <span>AI 润色</span>
      </button>
    </div>
  </div>
</div>
```
- 监听 `kiln:ai-trigger`（`detail: { action, field, input, value, trigger }`），使用 `KilnUI.aiField.setLoading(field, true/false)` 与 `KilnUI.aiField.applyResult(field, text)`（自动支持「撤销」回退）。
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

#### Date Range 区间日历选择
```html
<!-- 列表筛选条可加 .kiln-date-range--sm（30px）；支持 hidden 或 type="date" 输入渐进增强 -->
<div class="kiln-date-range" data-kiln-date-range data-placeholder="选择日期区间…">
  <input type="hidden" name="start_date" value="2026-03-01" data-kiln-date-start>
  <input type="hidden" name="end_date" value="2026-03-07" data-kiln-date-end>
</div>
```
- 内置 `今日 / 近 7 天 / 近 30 天 / 本月` 快捷预设、双向悬停区间高亮、反向点选自动交换起止日、跨度天数角标与一键清空；变更时触发原输入 `input/change` 与 `kiln:date-range-change`（`detail: { start, end, days }`），自动联动表单 `reset` 与脏表单守卫。注意：`.kiln-date-range__*` 内部节点由脚本运行时生成，严禁手写。

#### InputNumber 步进数字 & Slider 滑块
```html
<!-- InputNumber：默认 | .kiln-number--sm -->
<div class="kiln-number" data-kiln-number>
  <button type="button" class="kiln-number__btn" data-kiln-number-dec aria-label="减少">−</button>
  <input type="number" class="kiln-number__input" value="1" min="0" max="10" step="1">
  <button type="button" class="kiln-number__btn" data-kiln-number-inc aria-label="增加">+</button>
</div>

<!-- Slider：支持 data-kiln-slider-suffix 单位后缀 -->
<div class="kiln-slider" data-kiln-slider data-kiln-slider-suffix="%">
  <div class="kiln-slider__head">
    <label class="kiln-label" for="quality">压缩质量</label>
    <span class="kiln-slider__value" data-kiln-slider-value>80%</span>
  </div>
  <input id="quality" type="range" class="kiln-slider__input" min="0" max="100" value="80">
  <div class="kiln-slider__marks"><span>0%</span><span>100%</span></div>
</div>
```

#### OTP 验证码输入
```html
<!-- 常规 6 位（分组短横分隔）；紧凑 4 位/短码加 .kiln-otp--sm；字母数字加 data-kiln-otp-mode="alphanumeric" -->
<div class="kiln-otp" data-kiln-otp data-kiln-otp-mode="numeric" role="group" aria-label="6 位数字验证码">
  <input type="hidden" name="code" data-kiln-otp-value>
  <input type="text" class="kiln-otp__cell" inputmode="numeric" autocomplete="one-time-code" aria-label="第 1 位" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="第 2 位" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="第 3 位" placeholder="·">
  <span class="kiln-otp__sep" aria-hidden="true"></span>
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="第 4 位" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="第 5 位" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="第 6 位" placeholder="·">
</div>
```
- **必填隐藏域**：`[data-kiln-otp]` 容器内必须包含 `input[type="hidden"][data-kiln-otp-value]`，脚本自动同步值并派发 `input`/`change`（联动 `data-kiln-unsaved-guard`）。
- **交互与键盘**：单字自动跳下一格；带 `autocomplete="one-time-code"` 的首格省略 `maxlength="1"` 以避免移动端短信自动填充被截断；单格多字符与粘贴自动清洗非允许字符（去除空格/横杠）并分发填格（`data-kiln-otp-mode="alphanumeric"` 自动转大写）；`Backspace` 清空当前或回退上一格；`ArrowLeft`/`ArrowRight`/`Home`/`End` 跨格移动；所属 `<form>` 触发 `reset` 时自动同步清空/恢复并移除状态类。
- **状态与事件**：校验态直接切换 `is-loading` / `is-valid` / `is-invalid`（可叠加 `is-shaking` 轻幅抖动，`prefers-reduced-motion` 下自动禁用）；值变化派发 `kiln:otp-change`（`detail: { value, complete }`），填满全部格额外派发 `kiln:otp-complete`。

---

### 4.4 数据展示

#### 键值、摘要与固定列宽

`dl.kiln-kv` 下每组 `div.kiln-kv__row` 放一个 dt 和 dd，狭窄侧栏加 `.kiln-kv--stacked`。多项摘要用 `.kiln-summary-grid`，单列或三列分别加 `.kiln-summary-grid--1col` 或 `.kiln-summary-grid--3col`。`.kiln-summary-grid--plain` 去底色，长文本项用 `.kiln-summary-grid__item--span` 跨列。对照[摘要示例](../docs.html#card)检查长文本。`.kiln-table--fixed` 配合 colgroup 固定列宽，避免骨架到数据的跳动，响应布局另看[表格模式](#adaptive-table)。

#### Card 卡片、一体化状态页签、分节与摘要卡
```html
<!-- 静默浅底卡片加 .kiln-card--subtle；需允许内部浮层或徽标溢出时加 .kiln-card--overflow-visible -->
<section class="kiln-card">
  <!-- 列表卡顶部一体化状态 Tabs（点击派发 kiln:change { value }）；右侧附加信息放 .kiln-card__tabs-meta -->
  <div class="kiln-card__tabs" data-kiln-card-tabs role="group" aria-label="状态筛选">
    <div class="kiln-card__tabs-list">
      <button type="button" class="kiln-card__tab is-active" data-value="all" aria-pressed="true">全部 <span class="kiln-card__tab-count">12</span></button>
      <button type="button" class="kiln-card__tab" data-value="pending" aria-pressed="false">待处理 <span class="kiln-card__tab-count">3</span></button>
    </div>
    <div class="kiln-card__tabs-meta">最近更新 10:42</div>
  </div>
  <header class="kiln-card__head">
    <div><h2 class="kiln-card__title">标题</h2><p class="kiln-card__desc">副标题</p></div>
    <!-- 头部操作组 .kiln-card__actions（短操作阻止换行加 .kiln-card__actions--nowrap） -->
    <div class="kiln-card__actions kiln-card__actions--nowrap">
      <span class="kiln-badge kiln-badge--success">正常</span>
    </div>
  </header>
  <!-- 零内边距正文（直接承载表格/列表）用 .kiln-card__body--flush -->
  <div class="kiln-card__body">
    <!-- 抽屉/侧栏 24px 呼吸分节 + 无横线微灰底双列摘要卡（窄栏可用 --1col） -->
    <section class="kiln-section">
      <div class="kiln-section__head"><h3 class="kiln-section__title">基础信息</h3></div>
      <dl class="kiln-summary-grid">
        <div class="kiln-summary-grid__item"><dt>版本</dt><dd><code>v2.1.0</code></dd></div>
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

在一张卡片内显示多项相关指标时，用 `<dl class="kiln-stat-grid kiln-stat-grid--grouped">`，每个 `.kiln-stat` 包含 `dt.kiln-stat__label` 与 `dd.kiln-stat__value`。可选的 `.kiln-stat__mark` 放在 `dt` 内的文字 `span` 前并设 `aria-hidden="true"`；独立卡片头部图标使用 `.kiln-stat__icon`。概览页整行摘要、主辅栏和通栏明细见[概览模板](templates/dashboard.html)。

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

#### 自适应数据表格（2.0.0）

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
- **首列按住划选与记忆三态全选**：在 `tbody .is-check` 列按住鼠标上下拖动可连续批量勾选/取消勾选；手动勾选局部行后，点击表头 `[data-kiln-select-all]` 按 `局部 → 全选 → 全不选 → 恢复局部` 循环（点击 `[data-kiln-bulk-clear]` 清空记忆）。
- **筛选行隐藏同步**：动态设置 `row.hidden = true/false` 后，在 `[data-kiln-table-select]` 容器派发 `new Event('kiln:table-sync')`，全选框会自动跳过隐藏行与禁用行。
- **完整分页栏**：使用 `.kiln-pagination-bar` 包裹 `.kiln-pagination-bar__total`（总条数）与 `.kiln-pagination-bar__controls`（含 `.kiln-pagination`、省略号 `.kiln-pagination__ellipsis` 与跳页 `.kiln-pagination__jumper`）。
- **事件**：`kiln:selection-change`（`{ count, values }`）、`kiln:sort`（`{ key, direction }`）。

#### Badge、Indicator、Status、Tag、Avatar、Image
```html
<!-- Badge 语义：默认 | .kiln-badge--info | .kiln-badge--success | .kiln-badge--warning | .kiln-badge--danger；紧凑版 .kiln-badge--sm -->
<span class="kiln-badge kiln-badge--success">已启用</span>
<span class="kiln-badge kiln-badge--info kiln-badge--sm">Beta</span>

<!-- Indicator 右上角红点 / 数字角标（不与 .kiln-badge 冲突） -->
<!-- 圆点：.kiln-indicator__dot（.kiln-indicator__dot--primary / .kiln-indicator__dot--success / .kiln-indicator__dot--warning / .kiln-indicator__dot--info / .kiln-indicator__dot--neutral / .kiln-indicator__dot--pulse） -->
<!-- 数字：.kiln-indicator__count（.kiln-indicator__count--primary / .kiln-indicator__count--success / .kiln-indicator__count--warning / .kiln-indicator__count--neutral） -->
<span class="kiln-indicator">
  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--icon" aria-label="通知"><svg class="kiln-icon"><use href=".../kiln-ui.svg#bell"></use></svg></button>
  <span class="kiln-indicator__dot kiln-indicator__dot--pulse" aria-hidden="true"></span>
</span>
<span class="kiln-indicator">
  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">工单</button>
  <span class="kiln-indicator__count kiln-indicator__count--primary">12</span>
</span>

<!-- Status 圆点信号：.kiln-status--neutral | .kiln-status--info | .kiln-status--success | .kiln-status--warning | .kiln-status--danger -->
<span class="kiln-status kiln-status--warning">重试中</span>

<!-- Tag 可平滑缩合移除 -->
<span class="kiln-tag kiln-tag--primary">
  <span>core-api</span>
  <button type="button" class="kiln-tag__remove" data-kiln-tag-remove aria-label="移除"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg></button>
</span>

<!-- Avatar：.kiln-avatar--xs | .kiln-avatar--sm | 默认 | .kiln-avatar--lg | .kiln-avatar--square | .kiln-avatar--primary；破图自动回退 data-kiln-fallback -->
<div class="kiln-avatar-group">
  <span class="kiln-avatar kiln-avatar--sm kiln-avatar--primary">AD</span>
  <span class="kiln-avatar kiln-avatar--sm" data-kiln-fallback="林"><img src="/avatar.jpg" alt="林"></span>
  <span class="kiln-avatar kiln-avatar--sm kiln-avatar-group__more">+5</span>
</div>

<!-- Image 展示壳：.kiln-image（.kiln-image--square / .kiln-image--photo / .kiln-image--video）配合 __img、__mask、__fallback（破图自动切换 .is-error） -->
<div class="kiln-image kiln-image--square" data-kiln-lightbox>
  <img class="kiln-image__img" src="/uploads/cover.jpg" alt="封面">
  <div class="kiln-image__mask">预览</div>
  <div class="kiln-image__fallback">加载失败</div>
</div>
```
- 移除 Tag 时派发 `kiln:tag-remove` 事件。

<a id="loading-patterns"></a>

#### 加载状态选型

| 场景 | 组件或组合 | 接入约定 |
| --- | --- | --- |
| 整页冷启动 / 切换工作区（独立 Web Admin） | .kiln-loading-screen 或 KilnUI.loading.show() | 先用 KilnUI.configure({ brand }) 设 Logo；实底防白屏，切空间加 --backdrop / backdrop: true；未配 Logo 自动降级为 .kiln-spinner--lg。 |
| 嵌入外壳 / WordPress 后台整区加载 | .kiln-loading-screen--contained 或 show({ container }) | 铺满业务主区不遮挡宿主侧栏与顶栏，不锁 body 滚动；白底/浅色 Logo 加 .kiln-loading-screen__brand--card。 |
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

[操作完整示例](../docs.html#progress)可切换首次加载、刷新和模拟失败，再用重试恢复。所有形态在减少动态效果时保留文字或静态占位。

#### 全屏加载与品牌启动（Loading Screen）
```html
<!-- 全屏实底（默认） | .kiln-loading-screen--backdrop（毛玻璃遮罩） | .kiln-loading-screen--contained（嵌入容器/WP 主区） -->
<div class="kiln-loading-screen" role="status" aria-live="polite">
  <div class="kiln-loading-screen__inner">
    <!-- 默认自带流光斜向扫过；白底 JPG / 浅色标 / 怪比例 Logo 加 .kiln-loading-screen__brand--card -->
    <div class="kiln-loading-screen__brand kiln-loading-screen__brand--card">
      <img src="/assets/logo.svg" alt="品牌名称">
    </div>
    <!-- 双光束无缝流体进度条；不需要时可省略 -->
    <span class="kiln-loading-screen__bar" aria-hidden="true"></span>
    <div class="kiln-loading-screen__copy">
      <p class="kiln-loading-screen__text">正在打开工作台…</p>
      <p class="kiln-loading-screen__hint">正在同步工作区权限与配置</p>
    </div>
  </div>
</div>
```
- **纯 HTML 首屏防白屏**：可直接放在首屏模板中，JS 加载完成前即呈现品牌启动屏；移除前可添加 `is-leaving` 实现 200ms 丝滑淡出，或在 JS 挂载后直接调用 `KilnUI.loading.show()/update()/hide()`。
- **自动降级与无障碍**：未配置 Logo（或 URL 未通过安全协议校验）时自动渲染 `.kiln-spinner--lg`；全屏模式自动获取共享滚动锁并高于 Modal/Drawer（低于 Toast，确保超时报错 Toast 仍可见）；在 `prefers-reduced-motion: reduce` 下自动关闭流光、双光束与进退场过渡。

#### Progress、Spinner、Skeleton
```html
<!-- Progress 语义：默认 | .kiln-progress--success | .kiln-progress--warning | .kiln-progress--danger -->
<div class="kiln-progress kiln-progress--success">
  <div class="kiln-progress__head"><span>进度</span><strong class="kiln-num">68%</strong></div>
  <div class="kiln-progress__track" role="progressbar" aria-label="任务进度" aria-valuenow="68"><div class="kiln-progress__bar" data-kiln-progress="68"></div></div>
</div>

<!-- Spinner：.kiln-spinner--sm | 默认 | .kiln-spinner--lg -->
<span class="kiln-spinner"></span>

<!-- Skeleton：.kiln-skeleton--circle | .kiln-skeleton--thumb | .kiln-skeleton--title | .kiln-skeleton--text | .kiln-skeleton--pill | .kiln-skeleton--num | .kiln-skeleton--btn | .kiln-skeleton--block -->
<!-- 语义骨架组合：.kiln-skeleton-media（左图右文）+ .kiln-skeleton-stack（多行文本栈） -->
<div class="kiln-skeleton-media">
  <span class="kiln-skeleton kiln-skeleton--thumb"></span>
  <div class="kiln-skeleton-stack">
    <span class="kiln-skeleton kiln-skeleton--title"></span>
    <span class="kiln-skeleton kiln-skeleton--text"></span>
  </div>
  <span class="kiln-skeleton kiln-skeleton--num"></span>
  <span class="kiln-skeleton kiln-skeleton--btn"></span>
</div>
```
- 动态更新时同步修改轨道的 aria-valuenow、文字和进度条的 data-kiln-progress，然后设置 `bar.style.setProperty('--kiln-progress', '85%')`，自带平滑宽度过渡。

#### 表格行内安静编辑、悬停操作与贴边出血表
- **行内安静编辑**：单元格内使用 `.kiln-quiet-group`（可选 `.kiln-quiet-group--flush`）包裹 `.kiln-quiet-prefix` 与 `.kiln-quiet-input`，常态无边框噪音，行悬停/聚焦时显露输入底色与描边。
- **悬停显露行尾操作**：将行尾按钮放入 `.kiln-table__row-actions`，桌面端悬停或键盘聚焦行时淡入，触屏设备常显。
- **容器内贴边出血表**：在带内边距的卡片/抽屉/弹窗正文内展示表格时，给包裹容器加 `.kiln-table-wrap.kiln-table-wrap--bleed`，自动负边距对齐左右边界。

#### Timeline 时间线 & Empty 空状态
```html
<ul class="kiln-timeline kiln-timeline--split">
  <!-- 节点语义：默认 | .is-primary | .is-success | .is-warning | .is-danger | .is-pending（进行中虚线） -->
  <!-- 左侧时间列 .kiln-timeline__side + 图标节点 .kiln-timeline__icon（可选替代 .kiln-timeline__dot） -->
  <li class="kiln-timeline__item is-success">
    <span class="kiln-timeline__side">10:42</span>
    <span class="kiln-timeline__dot"></span>
    <div class="kiln-timeline__content">
      <div class="kiln-timeline__head"><span class="kiln-timeline__title">同步完成</span><span class="kiln-timeline__time">10:42</span></div>
      <p class="kiln-timeline__desc">刷新对象缓存成功。</p>
    </div>
  </li>
</ul>

<!-- 紧凑小号空态加 .kiln-empty--sm -->
<div class="kiln-empty">
  <div class="kiln-empty__icon"><svg class="kiln-icon kiln-icon--lg"><use href=".../kiln-ui.svg#inbox"></use></svg></div>
  <div class="kiln-empty__title">暂无记录</div>
  <p class="kiln-empty__desc">说明文案</p>
  <div class="kiln-empty__actions"><button type="button" class="kiln-btn kiln-btn--primary kiln-btn--sm">新建</button></div>
</div>
```

#### Code Block 代码块（自带外框，严禁外包 `.kiln-card`）
```html
<div class="kiln-code-block">
  <div class="kiln-code-block__head">
    <span>Webhook Payload</span>
    <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-copy='{"event":"order.paid"}'>复制</button>
  </div>
  <pre><code>{"event": "order.paid", "id": "ord_9021"}</code></pre>
</div>
```

---

### 4.5 反馈与浮层

#### Notice 内联横幅（支持 WAAPI 平滑折叠关闭）
```html
<!-- 语义：.kiln-notice--info | .kiln-notice--success | .kiln-notice--warning | .kiln-notice--danger；浅底变体加 .kiln-notice--soft -->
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

#### Result 结果状态（纯 CSS 零 JS）
```html
<!-- 语义：.kiln-result--success | .kiln-result--warning | .kiln-result--danger | .kiln-result--info；紧凑加 .kiln-result--sm -->
<div class="kiln-result kiln-result--success">
  <div class="kiln-result__icon" aria-hidden="true">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#circle-check"></use></svg>
  </div>
  <h3 class="kiln-result__title">导入完成</h3>
  <p class="kiln-result__desc">已成功同步 128 条记录。</p>
  <div class="kiln-result__extra"><!-- 可选摘要明细 --></div>
  <div class="kiln-result__actions">
    <button type="button" class="kiln-btn kiln-btn--primary">返回列表</button>
  </div>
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

<!-- 尺寸：.kiln-modal--sm (420px) | 默认 (560px) | .kiln-modal--lg (760px) | .kiln-modal--preview (1080px) | .kiln-modal--full (全屏) -->
<div class="kiln-modal" id="my-modal" data-kiln-modal aria-hidden="true" inert>
  <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="my-modal-title">
    <header class="kiln-modal__head">
      <div><h2 class="kiln-modal__title" id="my-modal-title">标题</h2><p class="kiln-modal__desc">副标题</p></div>
      <button type="button" class="kiln-modal__close" data-kiln-modal-close aria-label="关闭"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
    </header>
    <div class="kiln-modal__body">主体内容（若含 form[data-kiln-unsaved-guard] 且已脏，关闭时自动二次确认）</div>
    <footer class="kiln-modal__foot">
      <!-- 可选左侧辅助操作/提示放 .kiln-modal__foot-start -->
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

正文可用空行分段（多段时自动收进左对齐提示卡）。可通过 `icon` 覆盖默认语义图标（需为内置 152 个核心 UI 图标之一），通过 `details` 传入影响清单，或传入 `verification: { label, code }` 要求输入指定文字后才能确认。

<a id="modal-dismissal"></a>

##### 关闭、未保存保护与焦点

- 关闭按钮、Escape、点击遮罩和 `requestClose()` 共用同一个关闭流程。`data-kiln-static` 关闭 Escape 和遮罩这两个入口，显式关闭按钮仍可用；给浮层内某个控件加 `data-kiln-initial-focus` 可指定打开后的初始焦点。拖选内容时从弹窗内按下鼠标、在遮罩上松开，弹窗会保留。
- 保存期间给弹窗根节点或内部 `.kiln-modal__dialog` 设置 `aria-busy="true"`，请求结束后清除。抽屉适用同一规则。仅在某个局部区域加载时，可把 `aria-busy` 放在那个区域。
- 业务需要额外拦截时，在浮层根节点监听可取消的 `kiln:modal-before-close`。事件的 `detail.reason` 为 `button`、`escape`、`backdrop` 或 `api`，`detail.trigger` 为关闭按钮或 `null`。调用 `event.preventDefault()` 可保留当前浮层。
- 标记 `data-kiln-unsaved-guard` 的表单有修改时会显示二次确认。确认框默认聚焦「继续编辑」，相关文案可通过配置项 `unsavedModalCancel` 覆盖。继续编辑会回到刚才操作的控件，放弃后返回打开浮层的按钮。从 Portal 中的菜单项打开浮层时，焦点回到菜单触发按钮。
- 保存成功后调用 `KilnUI.forms.markClean(form)` 和 `KilnUI.modal.close()`。一张确认框处理期间，再调用 `KilnUI.confirm()` 会立即返回 `false`，当前确认继续响应操作。

#### 表格弹窗与抽屉内明细

需要为可编辑多列表格留出更多空间时，在 `.kiln-modal` 根节点上使用 `.kiln-modal--lg`（`760px`）或全屏画布 `.kiln-modal--full`；紧凑确认/短表单场景使用 `.kiln-modal--sm`（`420px`）。

[投递记录示例](../docs.html#modal) 支持按事件、状态码搜索以及只看失败。将筛选栏和表格放在同一个正文区，记录较多时正文滚动，标题和关闭操作始终可见。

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

<!-- 方向：默认右侧 | .kiln-drawer--left；宽度：.kiln-drawer--sm (380px) | 默认 (480px) | .kiln-drawer--md (540px) | .kiln-drawer--lg (640px) -->
<div class="kiln-drawer" id="my-drawer" data-kiln-drawer aria-hidden="true" inert>
  <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="my-drawer-title">
    <header class="kiln-drawer__head">
      <div><h2 class="kiln-drawer__title" id="my-drawer-title">详情</h2><p class="kiln-drawer__desc">副标题</p></div>
      <button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="关闭"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
    </header>
    <div class="kiln-drawer__body">内容</div>
    <footer class="kiln-drawer__foot">
      <!-- 可选左侧辅助操作/状态放 .kiln-drawer__foot-start -->
      <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>关闭</button>
    </footer>
  </div>
</div>
```
- **分段详情抽屉**：顶栏/底栏可加 `.kiln-drawer__head--glass` / `.kiln-drawer__foot--glass`；正文用 `.kiln-drawer__body--flush` 分段排布 `.kiln-drawer__banner`（`.kiln-drawer__banner--warning` / `.kiln-drawer__banner--info` / `.kiln-drawer__banner--danger`）、纯白事实区 `.kiln-drawer__surface` 与浅灰操作台 `.kiln-drawer__workbench`（可内置 `.kiln-stepper.kiln-stepper--interactive`）。
- **伴随实时预览舞台**：在 `.kiln-drawer` 内与 `.kiln-drawer__panel` 并列放置 `.kiln-drawer__stage`（内嵌 `.kiln-phone-wrap`），宽屏（> 1120px）下自动展示毛玻璃背景与实时预览壳。
- **实时预览工作台弹窗**：给弹窗根节点加 `.kiln-modal--preview`（宽 `1080px`），内部配合 `.kiln-split` + `.kiln-sticky` + `.kiln-phone--slim`。

#### Lightbox 全屏图片灯箱
```html
<!-- 声明式：点击自动全屏放大；同 group 支持键盘左右箭头与按钮切换 -->
<div data-kiln-lightbox data-kiln-lightbox-group="product" data-kiln-lightbox-caption="主视图">
  <img src="/uploads/hero.jpg" alt="主视图">
</div>
```
- 也可通过 `KilnUI.lightbox.open([{ src, caption }], startIndex)` 命令式打开，支持 `Escape`、`ArrowLeft`、`ArrowRight`、滚轮/双击/按钮缩放（`+`/`-`/`0`）与逆时针 90° 旋转（`r`），切图或关闭自动重置缩放与角度；在可点击子元素（如删除钮）上加 `data-kiln-lightbox-ignore` 可阻止触发灯箱。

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

#### Popconfirm 气泡确认
```html
<!-- 声明式：确认后冒泡触发 kiln:popconfirm-confirm；取消触发 kiln:popconfirm-cancel -->
<button type="button" class="kiln-btn kiln-btn--danger-ghost kiln-btn--sm"
  data-kiln-popconfirm="删除此规则？"
  data-kiln-popconfirm-desc="删除后不可恢复。"
  data-kiln-popconfirm-confirm="删除"
  data-kiln-popconfirm-cancel="取消"
  data-kiln-popconfirm-danger>删除</button>
```
- 命令式：`const ok = await KilnUI.popconfirm(triggerEl, { title, description, confirmLabel, cancelLabel, danger, placement });`。默认聚焦「取消」防误操作，支持 `Esc` / 点击外部关闭并归还焦点。

#### Command Palette 命令面板（⌘K）
```html
<button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-command-open="app-command">打开命令面板</button>

<div class="kiln-command" id="app-command" data-kiln-command="default" aria-hidden="true" hidden>
  <div class="kiln-command__panel" role="dialog" aria-modal="true" aria-label="命令面板">
    <div class="kiln-command__head">
      <input type="search" class="kiln-command__input" data-kiln-command-input placeholder="搜索页面或命令…" aria-label="搜索命令">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-command-close>Esc</button>
    </div>
    <div class="kiln-command__list" role="listbox">
      <div class="kiln-command__group">
        <div class="kiln-command__group-label">快速跳转</div>
        <a class="kiln-command__item" role="option" href="/orders" data-keywords="orders 订单"><span>订单管理</span><span class="kiln-command__item-meta">页面</span></a>
        <button type="button" class="kiln-command__item" role="option" data-value="clear-cache"><span>刷新缓存</span><span class="kiln-command__item-meta">动作</span></button>
      </div>
      <div class="kiln-command__empty" hidden>未找到匹配命令。</div>
    </div>
    <div class="kiln-command__foot">↑ ↓ 选择 · Enter 执行 · Esc 关闭</div>
  </div>
</div>
```
- 全局支持 `⌘K` / `Ctrl+K` 切换默认命令面板（优先 `data-kiln-command="default"`），支持方向键 / `Home` / `End` 选择、`Enter` 触发可取消的 `kiln:command-select` 事件（`detail: { item, value }`）、`Escape` 关闭并归还焦点。

---

### 4.6 复合业务控件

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

#### Tag Input 标签/关键词输入（商品标签、白名单、豁免词）
```html
<div class="kiln-tag-input" data-kiln-tag-input>
  <div class="kiln-tag-input__list"></div>
  <input type="text" class="kiln-tag-input__entry" placeholder="输入后按 Enter 或逗号…">
  <input type="hidden" name="tags" data-kiln-tag-value value="限时折扣,VIP专享">
</div>
```
- 支持回车/中英文逗号拆词、去重、空输入退格即时删末尾标签；鼠标点击标签 `×` 时原位保留 `3.2s` 等宽虚线「撤回」槽位防止连续删除错点（设 `data-kiln-tag-undo="off"` 可关闭），自动同步至隐藏 `<input>` 并派发 `kiln:tags-change`（`detail: { values }`）。

#### Repeater 动态规则行（区域运费、字段映射、键值对配置）
```html
<!-- 2 列用 .kiln-repeater--2col，3 列用 .kiln-repeater--3col；data-min-rows 控制最少保留行数 -->
<div class="kiln-repeater kiln-repeater--2col" data-kiln-repeater data-min-rows="1">
  <div class="kiln-repeater__head"><span>配送区域</span><span>基础运费 (元)</span><span></span></div>
  <div class="kiln-repeater__list">
    <div class="kiln-repeater__row">
      <input class="kiln-input" name="shipping[0][region]" value="江浙沪">
      <input class="kiln-input kiln-num" name="shipping[0][fee]" value="0">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon" data-kiln-repeater-remove aria-label="删除"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg></button>
    </div>
  </div>
  <template data-kiln-repeater-template>
    <div class="kiln-repeater__row">
      <input class="kiln-input" name="shipping[__INDEX__][region]" placeholder="配送区域">
      <input class="kiln-input kiln-num" name="shipping[__INDEX__][fee]" placeholder="运费">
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

#### Media Picker 媒体预览与选择槽位（一壳四态：横条、透明底 Logo、圆形头像、16:9 大封面）
```html
<!-- 同一套 DOM 骨架，通过修饰类切换四种形态：
     默认横条（max-width: 520px）| .kiln-media-picker--square（方形）| .kiln-media-picker--checker（棋盘格透明底，防浅色 SVG/PNG 隐身）
     .kiln-media-picker--avatar（圆形头像）| .kiln-media-picker--cover（16:9 大画幅封面，max-width: 560px）| .kiln-media-picker--full（撑满父容器） -->
<div class="kiln-media-picker" data-kiln-media-picker data-kiln-max-mb="5" data-kiln-empty-name="未设置封面图" data-kiln-empty-hint="推荐 1200 × 630 px，支持拖放或 ⌘/Ctrl+V 粘贴" data-kiln-pick-label="选择图片" data-kiln-replace-label="更换图片">
  <div class="kiln-media-picker__thumb"><svg class="kiln-icon kiln-icon--lg"><use href=".../kiln-ui.svg#image"></use></svg></div>
  <div class="kiln-media-picker__meta">
    <span class="kiln-media-picker__name">未设置封面图</span>
    <span class="kiln-media-picker__hint">推荐 1200 × 630 px，支持拖放或 ⌘/Ctrl+V 粘贴</span>
  </div>
  <div class="kiln-media-picker__actions">
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-media-pick>选择图片</button>
    <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-media-clear hidden>移除</button>
  </div>
  <!-- 可选上传中遮罩：业务侧切换 hidden 属性 -->
  <div class="kiln-media-picker__loading" hidden><span class="kiln-spinner kiln-spinner--sm"></span><span>上传中…</span></div>
  <input type="hidden" name="cover_image_id" data-kiln-media-id>
  <input type="hidden" name="cover_image_url" data-kiln-media-url>
</div>
```
- 内置能力：整卡支持**拖拽本地文件**、聚焦后 **`⌘/Ctrl+V` 粘贴剪贴板图片**、点击缩略图有图时自动唤起 **`KilnUI.lightbox`** 看大图（无图时触发选图）、本地文件自动读取像素分辨率写入 hint，配置 `data-kiln-max-mb` 自动拦截超限文件并提示。
- 现代 Web Admin 可监听 `kiln:media-pick` 并调用 `event.preventDefault()` 接管自有上传器或 `.kiln-modal--lg` 媒体库弹窗（再用 `event.detail.apply({ id, url, filename, meta })` 回填）；默认降级本地文件预览并派发 `kiln:media-change`（`{ id, url, filename }`）。
- WordPress 后台加载 `kiln-ui-wp.js` 并调用 `wp_enqueue_media()` 后自动唤起原生 `wp.media()`，可通过 `data-kiln-modal-title`、`data-kiln-button-text`、`data-kiln-media-type` 定制媒体弹窗。

#### Color Input 轻量颜色选择器
```html
<div class="kiln-color" data-kiln-color>
  <div class="kiln-color__control">
    <span class="kiln-color__swatch"><input type="color" value="#3b5bdb" aria-label="取色"></span>
    <input type="text" class="kiln-color__hex" name="accent_color" value="#3b5bdb" maxlength="7">
  </div>
  <div class="kiln-color__presets">
    <button type="button" class="kiln-color__preset" style="--swatch:#3b5bdb" data-kiln-color-preset="#3b5bdb" aria-label="Indigo"></button>
    <button type="button" class="kiln-color__preset" style="--swatch:#087b78" data-kiln-color-preset="#087b78" aria-label="Teal"></button>
  </div>
</div>
```
- 双向同步原生取色器、Hex 输入与预设圆点，派发 `kiln:color-change`（`detail: { value }`）；默认开启与 `#ffffff` 白字的 WCAG 对比度护栏（低于 `4.5:1` 时提示并提供保持色相的「一键调深」，纯文字取色场景加 `data-kiln-color-guard="off"` 关闭）。

#### 搜索结果预览（SERP）与字符长度计量条
```html
<div class="kiln-serp" data-kiln-serp data-device="desktop" data-serp-base-url="https://example.com/" data-serp-title-for="page-title" data-serp-slug-for="page-slug" data-serp-desc-for="page-desc">
  <div class="kiln-serp__site">
    <span class="kiln-serp__favicon">S</span>
    <div class="kiln-serp__site-copy"><span class="kiln-serp__site-name">Store</span><span class="kiln-serp__url"></span></div>
  </div>
  <h3 class="kiln-serp__title"></h3>
  <p class="kiln-serp__desc"></p>
</div>

<input class="kiln-input" id="page-title" value="页面标题">
<div class="kiln-meter" data-kiln-meter-for="page-title" data-min="15" data-ideal-max="35" data-max="42">
  <div class="kiln-meter__meta"><span class="kiln-meter__status" data-kiln-meter-status></span><span data-kiln-meter-count></span></div>
  <div class="kiln-meter__track"><div class="kiln-meter__fill"></div></div>
</div>
```
- 切换桌面/移动端宽度：设置 `.kiln-serp` 的 `data-device="desktop|mobile"`；计量条按 `data-min` / `data-ideal-max` / `data-max` 自动切换 `low / good / warn / over` 状态色。
- **带缩略图卡片变体**：`.kiln-serp.kiln-serp--card` 内放置 `.kiln-serp__thumb`（`64×64`）与 `.kiln-serp__content`。

#### 多图相册、行内小图/色卡、拖拽排序与移动端预览壳
- **多图相册网格**：`.kiln-gallery-grid` > `.kiln-gallery-tile`（支持 `.is-dragging` / `.is-drop-target`、角标 `.kiln-gallery-tile__badge`、右上移除 `.kiln-gallery-tile__del`、左下动作 `.kiln-gallery-tile__action`）。加 `data-kiln-gallery` 自动开启原生拖拽排序与点击「设为主图」置顶，自动维护首图角标并派发 `kiln:gallery-change`。
- **主图和空相册**：给网格追加 `.kiln-gallery-grid--hero`，首张图片占两行两列。网格末尾用 `button.kiln-gallery-add`，无图时用 `button.kiln-gallery-empty` 替代整个网格。业务侧负责增删、调整顺序和同步主图角标。
- **行内小图与色卡触发块**：`.kiln-inline-thumb`（`36px`；紧凑版 `.kiln-inline-thumb--sm` `32px`；状态类 `.has-img` / `.has-swatch` / `.has-override`）与 `8px` 行内色点 `.kiln-color-dot`。
- **拖拽排序与方形裁切**：列表项使用 `.kiln-sortable-item`（`.is-dragging` / `.is-drop-before` / `.is-drop-after`）+ `.kiln-drag-handle`；1:1 媒体焦点裁切画布使用 `.kiln-crop-square`。
- **移动端实时预览壳**：`.kiln-phone-wrap` + `.kiln-phone`（嵌入紧凑版 `.kiln-phone--slim`），内部组合 `.kiln-phone__bezel` > `.kiln-phone__chrome`（内嵌地址栏 `.kiln-phone__url` 与右侧轻量刷新按钮）+ `.kiln-phone__screen`（内置相册 `.kiln-phone-gallery` > `.kiln-phone-gallery__stage`、`.kiln-phone-gallery__img`、`.kiln-phone-gallery__tag` 与缩略图条 `.kiln-phone-gallery__thumbs` > `.kiln-phone-gallery__thumb`）+ `.kiln-phone__dock`（`.kiln-phone__dock-meta`、`.kiln-phone__dock-label`、`.kiln-phone__dock-price`、`.kiln-phone__dock-cta`）。

#### Combobox 搜索多选/单选下拉

在原生 `<select>`（可带 `multiple`）上添加 `data-kiln-combobox`，自动渲染可搜索浮层与可删标签回显，并同步原生 `change` 事件与脏表单守卫：

```html
<select data-kiln-combobox multiple data-placeholder="选择配送渠道…" data-search-placeholder="搜索渠道…">
  <option value="express" selected>顺丰特快</option>
  <option value="cold">冷链专线</option>
</select>
```

#### Batch 批量任务进度卡、Diff 对比 & Log 日志流

- **批量任务进度卡**：`.kiln-batch`（状态类 `is-running` / `is-done` / `is-warning` / `is-error`），内部组合 `.kiln-batch__head`（`.kiln-batch__dot` + `.kiln-batch__title-wrap` 含 `.kiln-batch__title` 与 `.kiln-batch__meta` + `.kiln-batch__actions`）、`.kiln-progress` 与 `.kiln-batch__metrics`（单项 `.kiln-batch__metric`，语义修饰 `.kiln-batch__metric--success` / `.kiln-batch__metric--warning` / `.kiln-batch__metric--danger`）。
- **双栏变更对比**：`.kiln-diff` 内放置两个 `.kiln-diff__pane`（可加 `.kiln-diff__pane--removed` / `.kiln-diff__pane--added`，每栏含 `.kiln-diff__head` 与 `.kiln-diff__body`，行内高亮用 `<del class="kiln-diff__del">` 与 `<ins class="kiln-diff__ins">`）。
- **结构化日志流**：`.kiln-log` > `.kiln-log__head` + `.kiln-log__body`，每行 `.kiln-log__row`（支持 `.kiln-log__row--success` / `.kiln-log__row--warning` / `.kiln-log__row--error`）包含 `.kiln-log__time`、`.kiln-log__level`、`.kiln-log__msg`。

---

### 4.7 其他（Affix 固钉 / BorderBeam 边框流光 / AI 构建特效 / 全局配置）

#### Affix 固钉（纯 CSS 零 JS）
```html
<!-- 吸顶：自动避让 --kiln-host-top（独立后台 64px / WP #wpadminbar 32px） -->
<div class="kiln-affix">…</div>
<!-- 吸底 -->
<div class="kiln-affix kiln-affix--bottom">…</div>
```
- 通过 `--kiln-affix-offset` 微调与顶/底边缘的间距；在局部滚动容器中使用时覆写 `--kiln-host-top: 0px`。

#### BorderBeam 边框流光（纯 CSS 零 JS，仅装饰）
```html
<div class="kiln-card">
  <!-- 默认单光束 | .kiln-border-beam--dual（对称双光束） | .kiln-border-beam--subtle（柔和微光） -->
  <div class="kiln-border-beam" aria-hidden="true"></div>
  <div class="kiln-card__body">AI 助手或重点推荐内容</div>
</div>
```
- 可调 CSS 变量：`--kiln-beam-color`、`--kiln-beam-color-end`、`--kiln-beam-duration`（默认 `5.5s`）、`--kiln-beam-width`（默认 `1.5px`）、`--kiln-beam-size`（默认 `120px`）、`--kiln-beam-radius`（默认 `var(--kiln-radius-lg)`）、`--kiln-beam-outset`（默认 `0px`）。
- **约束**：纯装饰性强调，严禁替代焦点环或校验报错边框；同屏建议克制 1–2 处；`prefers-reduced-motion: reduce` 下自动隐藏。

#### AI 构建特效（纯 CSS 工具类 + `KilnUI.aiStage.mount` + `KilnUI.aiStream`）
```html
<!-- 中 · 思考流光文字 -->
<span class="kiln-ai-shimmer">AI 正在分析结构与卖点…</span>

<!-- 轻 · 流式新块柔和浮现 + 光标（默认竖线，加 .kiln-ai-cursor--dot 切换为圆点） -->
<p class="kiln-ai-reveal">首屏标题建议突出核心差异点。<span class="kiln-ai-cursor kiln-ai-cursor--dot" aria-hidden="true"></span></p>

<!-- 中 · 真实 SSE 流式回复排版容器（配合 KilnUI.aiStream 使用） -->
<div class="kiln-ai-stream" id="ai-reply"></div>

<!-- 中 · 思考过程折叠块（原生 details） -->
<details class="kiln-ai-thought" open>
  <summary class="kiln-ai-thought__head">
    <span>已深度思考 1.8s</span>
    <svg class="kiln-icon kiln-icon--sm kiln-ai-thought__caret" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#chevron-right"></use></svg>
  </summary>
  <div class="kiln-ai-thought__body"><p>读取近 30 日转化漏斗与核心卖点。</p></div>
</details>

<!-- 中 · 局部改写确认柔光（改完字段/卡片后一次性附加 .kiln-ai-flash，1.2s 后移除） -->
<div class="kiln-card kiln-ai-flash">…</div>
```
- **中 · 流式输出渲染器**：`const stream = KilnUI.aiStream(container, { speed: 36, cursor: 'dot' | 'bar' | false, thinking, onComplete })`，对接 SSE 分块直接调用 `stream.push(chunk)` / `stream.end()`（支持 `### ` 标题、`- ` 列表、`**粗体**` 与行内 `` `code` `` 增量安全解析，输出完成光标自动淡出收起）。
- **重 · 整页/区块构建揭幕**：调用 `KilnUI.aiStage.mount(container, options)`（内置于核心 `kiln-ui.js`，默认 `theme: 'light'` 浅瓷磨砂，可选 `theme: 'dark'` 暮光暗夜；`palette: 'aurora'` 七彩极光或 `'brand'` 跟随 `--kiln-primary`；无 WebGL2 或 `prefers-reduced-motion: reduce` 时自动回退纯 CSS 柔光层）。
- 公开类：`.kiln-ai-shimmer`、`.kiln-ai-cursor`、`.kiln-ai-cursor--dot`、`.kiln-ai-reveal`、`.kiln-ai-stream`、`.kiln-ai-thought`（含 `__head` / `__caret` / `__body`）、`.kiln-ai-flash`；`aiStage` 运行时节点属内部生成结构，严禁手写。
- **三档选型**：轻装饰用 `.kiln-border-beam` / `.kiln-ai-cursor`（`--dot`）/ `.kiln-ai-reveal`；中等待、思考折叠、局部改写柔光与流式回复用 `.kiln-ai-shimmer` / `.kiln-ai-thought` / `.kiln-ai-flash` + `KilnUI.aiStream()`；重整页/邮件/代码生成与扫波揭幕用 `KilnUI.aiStage.mount`。

#### Watermark 水印（防截屏平铺 + 防删防改）
```html
<!-- 声明式：支持 data-kiln-watermark（主文案）、data-kiln-watermark-sub（副文案）、data-kiln-watermark-opacity（默认 0.11）、data-kiln-watermark-gap（默认 180） -->
<div class="kiln-card" data-kiln-watermark="Kiln UI 内部资料" data-kiln-watermark-sub="林溪" data-kiln-watermark-opacity="0.12" data-kiln-watermark-gap="180">
  <div class="kiln-card__body">敏感财务或档案内容</div>
</div>
```
- 命令式：`const wm = KilnUI.watermark.mount(container, { text, sub, opacity, gap, rotate, color });`，返回 `{ update(next), destroy() }`。优先 Canvas 渲染（无 Canvas 环境自动回退 SVG 瓦片），内部启用 `MutationObserver` 自动恢复被删除或篡改的水印节点（运行时内部节点属 `internal` 类，禁止手写）。

---

## 5. 完整 JavaScript API（TypeScript 签名）

[可用方法索引](ai/public.json)的 `methods` 以 `KilnUI` 为根（2.0.0 已移除历史全局别名 `window.KilnToast` / `window.KilnModal` / `window.KilnConfirm`，统一通过 `KilnUI.*` 调用）。静态检查识别直接调用，别名和动态取值需自行验证。

**浮层与动态字段**　打开抽屉或弹窗时节点会移动到 Portal。初始化时保留浮层根引用，后续用 `drawer.querySelector(...)` 取字段，将表单事件绑定在表单或浮层内。不要在原页面根反复查找已移走的字段。切换记录后核对 ID、草稿、关闭焦点和再次打开。`kiln:modal-open` 和 `kiln:modal-close` 从浮层冒泡，`kiln:modal-discard` 由被放弃的表单自身接收，勿模拟派发来跳过确认。

**媒体选择**　现代 Web Admin 可在选择器上监听 `kiln:media-pick`，调用 `event.preventDefault()` 接管选择，再用 `event.detail.apply({ id, url, filename, meta })` 回填。默认本地预览不会上传。WP 由适配层接管并依赖该页加载的媒体库。

```ts
interface ToastAction {
  label: string;
  dismiss?: boolean;
  onClick?: (item: { id: string }) => void;
}

interface KilnUI {
  readonly __kilnLoaded: true;
  readonly version: string;
  readonly buildId: string;

  /** 全局或按指定 .kiln-admin 根容器配置 spriteUrl、toastPosition、brand（全屏启动 Logo）、locale（内置 zh/en）与 i18n 文案 */
  configure(options: {
    root?: Element | null;
    spriteUrl?: string;
    toastPosition?: 'top' | 'bottom-right';
    brand?: { logo?: string; name?: string; card?: boolean } | string | null | false;
    locale?: 'zh' | 'en';
    i18n?: Partial<Record<string, string>>;
  }): KilnUI;

  /** 读取当前（或指定 .kiln-admin 根容器的）完整合并后 i18n 词典 */
  getI18n(root?: Element | null): Record<string, string>;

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

  popconfirm(trigger: Element, opts?: string | {
    title?: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    placement?: 'top' | 'bottom';
  }): Promise<boolean>;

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

  command: {
    open(target?: string | Element | null, trigger?: HTMLElement | null): boolean;
    close(restoreFocus?: boolean): boolean;
    toggle(target?: string | Element | null, trigger?: HTMLElement | null): boolean;
  };

  /** 全屏/容器内品牌启动加载层（自动读取 configure({ brand })，无 Logo 或非法 URL 自动降级 .kiln-spinner--lg） */
  loading: {
    show(opts?: string | {
      text?: string;
      hint?: string;
      logo?: string | false;
      alt?: string;
      name?: string;
      card?: boolean;
      bar?: boolean;
      backdrop?: boolean;
      container?: Element | null;
      root?: Element | null;
    }): HTMLElement;
    update(opts?: string | {
      text?: string;
      hint?: string;
      logo?: string | false;
      alt?: string;
      name?: string;
      card?: boolean;
      bar?: boolean;
      backdrop?: boolean;
      root?: Element | null;
    }): boolean;
    hide(immediate?: boolean): void;
    isVisible(): boolean;
  };

  /** AI 构建揭幕舞台（OKLab WebGL2 扫波揭幕，默认 light 浅瓷磨砂；无 WebGL2/减少动态自动降级纯 CSS 柔光层） */
  aiStage: {
    mount(container: Element, opts?: {
      title?: string;
      step?: string;
      steps?: string[];
      theme?: 'light' | 'dark';
      palette?: 'aurora' | 'brand';
      elapsed?: boolean;
      stopLabel?: string;
      onStop?: () => void;
      forceFallback?: boolean;
      root?: Element | null;
    }): {
      readonly element: HTMLElement;
      readonly isFallback: boolean;
      setTitle(text: string): void;
      setStep(text: string): void;
      reveal(onMidSwap?: () => void): void;
      stop(): void;
      destroy(): void;
    } | null;
  };

  /** 轻量 AI 流式回复渲染器（平滑 SSE 缓冲 + 标题/列表/粗体安全增量解析 + 光标自动收起） */
  aiStream(container: Element, opts?: {
    speed?: number;
    cursor?: 'dot' | 'bar' | false;
    thinking?: string;
    onComplete?: () => void;
  }): {
    readonly element: Element;
    thinking(text?: string): this;
    push(chunk: string): this;
    end(): this;
    flush(): this;
    clear(): void;
    destroy(): void;
    isStreaming(): boolean;
  } | null;

  /** 防截屏平铺水印（Canvas 瓦片 + SVG 降级 + MutationObserver 防删防改） */
  watermark: {
    mount(target: Element | string, options?: {
      text?: string;
      sub?: string;
      opacity?: number;
      gap?: number;
      rotate?: number;
      color?: string;
    }): {
      update(next?: Record<string, unknown>): void;
      destroy(): void;
    };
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
7. **`wpOnly` 类严禁用于纯 Web Admin**：`.kiln-admin--fullbleed`、`.kiln-admin--metabox` 与 `.kiln-metabox-result` 定义在 `12-wp-compat.css` 中，仅在加载了 WP 适配层的 WordPress 后台生效。
