# Kiln UI 2.0 双宿主实战接入指南

[AI 总入口](../AGENTS.md) · [组件选型表](ai/registry.md) · [全组件字典](SPEC.md) · [静态审计规则](ai/audit.md)

接入前可通过 `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <插件前缀>]` 一键完成静态产物拷贝与挂载模板初始化，也可按下述规范手动接入。安装目录须保留 [`dist/manifest.json`](../dist/manifest.json) 及 `css/`、`js/`、`icons/` 相对层级，以便运行时自动定位图标与静态审计核验 SHA-256。

## 1. 现代 Web Admin 接入

仅需引入核心 CSS 与 JS（**切勿**加载 `kiln-ui-wp.*`、`wp-sim.js` 或 `docs.css`）：

```html
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
```

<a id="admin-pages"></a>

### 三种常见宿主形态

| 业务场景 | 根容器与结构写法 | 导航与登录归属 | 参考文件 |
| --- | --- | --- | --- |
| **从零新建独立后台** | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | 使用内置 [App Shell](SPEC.md#app-shell) 折叠侧栏、面包屑顶栏及 `.kiln-entry` 登录/403/404/503 页 | [`examples/web.php`](examples/web.php) · [`examples/entry.php`](examples/entry.php) |
| **嵌入已有 Web 后台** | 在宿主业务内容区包裹 `<div class="kiln-admin"><div class="kiln-shell">…</div></div>`（若有固定顶栏遮挡可设 `--kiln-host-top: 56px`） | 保留宿主原有顶栏、侧栏、路由与登录鉴权，避免重复主标题 | [`templates/list-page.html`](templates/list-page.html) |
| **WordPress 插件后台** | 整页 `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>`；局部嵌入见下节 | 复用 WordPress 原生菜单、权限能力（capability）与 nonce | [`examples/kiln-example.php`](examples/kiln-example.php) |

## 2. WordPress 插件后台接入

支持 WordPress 6.3+ 与 PHP 7.4+。推荐使用 `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix <插件前缀>` 自动拷贝 `assets/kiln-ui/` 并生成改好专属命名空间的 `includes/KilnAssets.php`（二次运行若已存在 `includes/KilnAssets.php` 默认跳过覆盖并自动检测 `VERSION` 常量是否漂移；**升级版本时须同步更新 `includes/KilnAssets.php` 的 `VERSION` 常量或传 `--force` 覆盖，否则 `enqueue()` 会因版本不匹配静默跳过**；也可手动复制并修改 [`wp-helper.php`](wp-helper.php) 的 `namespace`）。

### 页面外壳助手 `open_page()` 参数说明

`Kiln_UI_Helper::open_page()` 支持按需传入插件专属根类 `$root_class`（用于覆写主色变量）与页头右侧操作按钮区 `$actions_html`（渲染 `.kiln-page-actions`），完全向后兼容原有 3 参调用：

```php
Kiln_UI_Helper::open_page(
    '店铺设置',
    '管理支付与物流策略',
    'kiln-shell--narrow', // 可选画幅修饰类：'' | 'kiln-shell--narrow' | 'kiln-shell--dashboard' | 'kiln-shell--wide'
    'my-shop-plugin',     // 可选自定义根类（拼入 <div class="wrap kiln-admin my-shop-plugin">）
    '<button type="button" class="kiln-btn kiln-btn--primary">新建规则</button>' // 可选页头右侧操作区
);
```

### 资源加载顺序与隔离原则

1. **按需精准入队**：在 `admin_menu` 保存 `add_menu_page` / `add_options_page` 返回的 `$hook_suffix`，在 `admin_enqueue_scripts` 中**仅匹配目标页面**时加载资源，严禁全后台全局加载。
2. **固定依赖顺序**：
   - 样式：`kiln-ui.min.css` → `kiln-ui-wp.min.css` → 插件专属主色变量样式（可选）
   - 脚本：`kiln-ui-wp.min.js` → `kiln-ui.min.js` → 插件业务脚本（确保 WP 顶栏偏移与 `wp.media` 桥接先就绪）
3. **媒体库联动**：使用 `[data-kiln-media-picker]` 的页面额外调用一次 `wp_enqueue_media()`。
4. **CDN 或路径重写**：若打包工具改变了 `js/` 与 `icons/` 的相对路径，在核心脚本之后调用 `KilnUI.configure({ spriteUrl: 'https://.../kiln-ui.svg' })`。

<a id="wp-embedded"></a>

### 嵌入 WordPress 原生编辑页（元框 / 列表列 / 分类字段）

在文章 `add_meta_box`、列表自定义列或分类字段回调中，使用 `.kiln-admin--embedded` 沿用宿主背景与紧凑间距，同时在 `admin_enqueue_scripts` 中同时匹配 `$hook`（如 `post.php`、`post-new.php`、`edit.php`）与 `get_current_screen()->post_type`：

```html
<div class="kiln-admin kiln-admin--embedded my-plugin">
  <label class="kiln-choice">
    <input class="kiln-switch" type="checkbox" role="switch" name="my_plugin_enabled" value="1">
    <span>启用当前文章同步</span>
  </label>
</div>
```

> **切记**：WordPress 原生编辑页外层已有 `<form id="post">`，元框内部**严禁**再嵌套 `<form>`；若弹窗移入 `.kiln-portal` 后需随宿主表单提交，给控件加 `form="post"` 关联即可。

## 3. 异步 DOM 更新与浮层生命周期

整页首次加载自动完成初始化。当通过 AJAX、REST 或前端框架局部替换 DOM 时，遵循「**先销毁旧块 → 替换节点 → 初始化父容器**」三步标准写法：

```js
function replacePanel(host, nextNode) {
  if (host.firstElementChild) KilnUI.destroy(host.firstElementChild);
  host.replaceChildren(nextNode);
  KilnUI.init(host);
}
```

- **浮层复用与焦点归还**：`.kiln-modal` 与 `.kiln-drawer` 初始化时会自动移入 `body > .kiln-portal`。将它们声明在列表局部刷新容器**外部**并复用同一实例；调用 `KilnUI.modal.open(id, triggerBtn)` 或 `KilnUI.drawer.open(id, triggerBtn)` 时传入触发按钮，关闭后焦点会自动归还。
- **保存防误关与脏状态复位**：异步提交期间在弹窗根节点设 `aria-busy="true"` 可阻止误关；收到服务端成功响应后，先调用 `KilnUI.forms.markClean(form)` 清除未保存守卫，再调用 `KilnUI.modal.close()`。
- **错误恢复**：请求失败时保留用户已填表单值，设置字段 `aria-invalid="true"` + `.kiln-error` 并聚焦首个错误控件，切勿在未落库前先弹成功 Toast。

## 4. 常见问题秒查表

| 现象 | 排查重点 |
| --- | --- |
| 样式未生效或复选框出现双勾号 | 检查外层是否包裹了 `.kiln-admin`，WordPress 页面是否漏加载 `kiln-ui-wp.min.css`。 |
| SVG 图标显示空白 | 核对图标名是否在 [152 个白名单](SPEC.md) 内、`icons/kiln-ui.svg` 同源可访问，或配置 `KilnUI.configure({ spriteUrl })`。 |
| 动态增行按钮（Repeater）点击无反应 | 检查 `[data-kiln-repeater]` 内部是否漏写 `<template data-kiln-repeater-template>` 克隆模板。 |
| 局部重绘后下拉或标签组件失效 | 替换 DOM 前对旧节点调用 `KilnUI.destroy(oldEl)`，挂载新节点后对父容器调用 `KilnUI.init(host)`。 |

## 5. 交付前静态审计

业务项目接入或改造完成后，统一运行严格静态审计并确保返回 `static-pass`（0 错误、0 警告）：

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <后台目录或文件> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict
```

如需排除前台、邮件模板或未改造旧目录，可追加 `--exclude <目录或模式>` 或在目标项目根目录配置 `.kiln/audit.json`（详见 [静态审计规则](ai/audit.md)）。
