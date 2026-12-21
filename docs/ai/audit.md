# Web 与 WordPress 安装副本静态审计

[AI 总入口](../../AGENTS.md) · [组件选型表](registry.md) · [私有样式登记](feedback.md) · [审计脚本](../../scripts/audit-plugin.mjs)

适用 `2.0.0`。针对**实际业务源码目录或文件**运行（不能用工具自身的 `dist/` 冒充业务项目的安装副本），支持同时传入多个目标路径：

```sh
# 现代 Web Admin 严格审计
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR> --host web --assets <PROJECT_DIR>/assets/kiln-ui --expect index.html --strict

# WordPress 插件严格审计（支持多目录 + --exclude 排除前台/邮件/旧目录）
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR>/admin <PROJECT_DIR>/includes/admin-views --host wp --assets <PROJECT_DIR>/assets/kiln-ui --exclude public/ --exclude emails/ --strict
```

## 范围控制：`--exclude` 与 `.kiln/audit.json`

整项目分批改造或前后台混仓时，可通过 CLI 参数或项目配置文件精准限定后台扫描边界：

- **命令行可重复排除**：传入多个 `--exclude <pattern>`（支持目录名、相对路径或通配符，如 `--exclude public/ --exclude emails/ --exclude "*.scss"`）。
- **项目级配置文件**：在目标项目根目录放置 `.kiln/audit.json`（或用 `--config <路径>` 指定），声明纳入与排除规则：
  ```json
  {
    "include": ["admin/", "includes/admin-views/"],
    "exclude": ["public/", "emails/", "vendor/", "*.scss"]
  }
  ```
- **边界保障**：被排除的路径不再触发 `uncovered`（如未支持后缀 `.scss` / `.vue`）或旧前台样式违例；但纳入范围内的后台代码仍保持 `--strict` 零容忍，不降低任何审计标准。
- **子目录资产定位**：仅扫描子目录（如 `admin/`）且未传 `--assets` 时，脚本会向上查找项目根目录下的 `assets/kiln-ui/manifest.json`；推荐显式传 `--assets <PROJECT_DIR>/assets/kiln-ui`。

## 状态码与拦截规则

- **`static-pass`（退出码 `0`）**：版本与 `dist/manifest.json` SHA-256 校验通过，且静态扫描 **0 错误、0 待复核警告**。
- **`error` / `--strict` 下的 `review`（退出码 `1`）**：命中以下任一违例需立即修复：
  - 杜撰未知 `.kiln-*` 类名、`data-kiln-*` 属性、枚举值或 `KilnUI.*` 方法，或手写 `internal` 运行时私有类；
  - 引用 152 个 UI 图标与 8 个品牌图标白名单之外的 SVG `#symbol`；
  - 漏写非提交按钮 `type="button"`、`[data-kiln-repeater]` 漏写 `<template data-kiln-repeater-template>`、`[data-kiln-tag-input]` 漏写 `[data-kiln-tag-value]`；
  - 盒中套盒（`.kiln-card__body` 未加 `--flush` 直接包表格/筛选栏，或 `.kiln-drawer__body` 直接套 `.kiln-card`）；
  - 使用原生 `alert()` / `confirm()` / `prompt()`、引入外部 UI 框架、拷入文档演示脚本（`wp-sim.js` / `suite-store.js` / `docs.*`）、内联排版 `style="..."` 或越界覆盖公共选择器。
- **`uncovered`（退出码 `2`）**：缺少 `--host`、扫描文件数为 0、`--expect` 关键文件缺失、已安装资源 SHA-256 不匹配或存在未被排除且未支持的单文件组件模板（如 `.vue`），须先补齐覆盖范围或正确配置排除项。
- **人工必查项**：静态审计通过后，仍须在浏览器实测窄屏自适应、键盘 `Esc` 关闭浮层与焦点归还、真实权限校验、保存回读及失败重试。
