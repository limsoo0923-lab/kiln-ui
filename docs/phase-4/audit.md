# Web 与 WordPress 安装副本审计

[接入入口](start.md) · [选型表](registry.md) · [私有规则登记](feedback.md) · [审计脚本](../../scripts/audit-plugin.mjs)

适用 2.0.0-dev.5。使用同版本接入包和 Node.js。在包目录运行，使用实际业务路径和安装副本。接入包会核对 kit.json 中的手册、审计脚本、公开清单与构建清单摘要。与分发方提供的 kit.json 摘要比对可以识别错包。

```sh
node scripts/audit-plugin.mjs ../admin --host web --assets ../admin/assets/kiln-ui --expect index.html --strict --json
node scripts/audit-plugin.mjs ../plugin --host wp --assets ../plugin/assets/kiln-ui --expect plugin.php --expect views/list.php --strict
```

## 结论如何读取

- 先列相关页面、共享入口、业务 CSS 和脚本。可重复传 `--expect` 声明相对路径。`--assets` 指向含 manifest.json 的安装目录。省略时只在业务目录下的 assets/kiln-ui、dist 和根查找唯一清单。不能用工具自身的 dist 冒充另一项目的安装版本。核对完整版本、构建号、核心 CSS/JS、SVG 和许可的 SHA-256。WP 还要查适配 CSS/JS。磁盘匹配之后，再核对页面请求和 `KilnUI.buildId`。
- `uncovered` 退出 2。缺宿主、空扫描、关键路径缺失、版本或摘要不符、未支持模板等都需要补查。旧版缺清单请找对应版本资料。禁止为通过审计而改标版本。`error` 退出 1。`review` 是待复核，严格模式退出 1。`static-pass` 退出 0，只适用于已覆盖的静态范围。
- `--json` 保留 identity、scanned、skipped、errors、warnings、exceptions、gaps、manual。逐项记录复核结论、修复与复查结果。工具只对公开接口表中的静态类和属性作判断，内部生成节点不可手写。枚举覆盖表格模式、浮层对齐。文档壳仅允许在本包自带的模板目录内使用。没有全局类名放行。
- 静态范围含 PHP、HTML、HTM、JS、MJS、CJS、TS、JSX、TSX 和 CSS。可检查静态 class/className、图标、按钮、内联布局、样式表、部分外部 UI 资源、示例站依赖、直接调用的 KilnUI 方法和原生弹窗。方法别名、模板表达式和动态属性要人工补查。CSS 规则先审查是否越界，再匹配精确登记。项目专属的复合根选择器可设置主色变量，普通 Web 还可提供固定顶栏占位 `--kiln-host-top`。超过 30 行仅提醒复核。运行数据色、框架生成结构和匹配歧义应留下人工证据。
- 依赖、构建目录、符号链接、未识别后缀和库文件会列出跳过原因。动态模板、DOM 拼接、CSS 嵌套及运行时样式均有静态检测局限。补测焦点、键盘、手机、权限、失败路径、提交 ID 和回读。发现假成功、越权、丢草稿或隐藏唯一操作时，阻断交付。
