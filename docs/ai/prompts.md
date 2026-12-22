# AI 接入提示词（在线一键接入 & 离线模板）

唯一总入口为根目录 [`AGENTS.md`](../../AGENTS.md)。

## 0. Agent 一键接入（默认首选）

无需手工替换目录占位符，直接在业务项目中向 Agent 发送以下提示词，Agent 会自动拉取最新规范、识别当前宿主（现代 Web Admin / WordPress）并完成初始化与静态审计：

```text
请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目接入并配置 Kiln UI。
```

## 1. 离线环境：整项目 / 整插件全量后台改造

> 请将 `<PROJECT_DIR>` 的全部后台页面整体改造迁移为 Kiln UI 2.0.0（宿主：［现代 Web Admin / WordPress 插件后台］，Kiln UI 目录：`<KILN_DIR>`）。
> 请严格按以下 4 阶段执行，不要跳过第 1 阶段直接改代码：
> 1. **只读盘点与方案确认**：先阅读 `<KILN_DIR>/AGENTS.md` 与 `<KILN_DIR>/docs/ai/registry.md`，只读扫描 `<PROJECT_DIR>` 全部后台页面、路由/菜单入口、权限与 nonce、表单字段、异步局部渲染点、旧 CSS/JS 依赖，以及需排除的前台/邮件/第三方目录；输出「旧页面 → Kiln 骨架映射表」与分批计划，等我确认后再动手改代码。
> 2. **初始化静态资源**：如项目尚未安装 Kiln UI 资源，先运行 `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <插件前缀>]` 拷贝静态产物并生成挂载脚手架。
> 3. **按确认批次逐页改造**：对照 `<KILN_DIR>/docs/templates/` 下最接近的商城后台样板组织骨架，按 `<KILN_DIR>/docs/SPEC.md` 顶部行号导航表按需切片读取组件 HTML/JS API（无需整篇通读；仅在审计报未知类名时核对 `docs/ai/public.json`）。100% 复用公开 `.kiln-*` 类名与 152 个 UI 图标白名单；完整保留原路由、权限、nonce、字段 `name` 与后端保存契约；局部 DOM 重绘前调用 `KilnUI.destroy`、重绘后调用 `KilnUI.init`；验收通过后清理已替换范围内的旧样式。
> 4. **严格静态审计与实测**：运行 `node <KILN_DIR>/scripts/audit-plugin.mjs <后台目录> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` 达到 `static-pass`（0 错误、0 警告）；如需排除前台/邮件/未改造旧目录，使用 `--exclude <目录或模式>` 或配置 `.kiln/audit.json`（`include`/`exclude`）。完成后实测窄屏重排、键盘 `Esc` 关闭浮层与焦点归还、保存回读及失败重试。

## 2. 离线环境：从零新建后台页面

> 请使用 Kiln UI 2.0.0 为 `<PROJECT_DIR>` 从零开发［填写页面名称与核心业务操作］（宿主：［现代 Web Admin / WordPress 插件后台］，Kiln UI 目录：`<KILN_DIR>`）。
> 1. 阅读 `<KILN_DIR>/AGENTS.md`；如项目尚未安装 Kiln UI 资源，先运行 `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <插件前缀>]` 一键初始化静态产物与挂载代码。
> 2. 按 `<KILN_DIR>/docs/ai/registry.md` 挑选公开组件，对照 `<KILN_DIR>/docs/templates/` 下最接近的商城后台样板组织骨架，按 `<KILN_DIR>/docs/SPEC.md` 顶部行号导航表按需切片查阅 HTML/JS API（无需整篇通读；仅在审计报未知类名时核对 `docs/ai/public.json`）。
> 3. 100% 复用公开 `.kiln-*` 类名与 152 个 UI 图标白名单，禁止引入外部 UI 框架、手写通用控件 CSS、使用原生 `alert/confirm` 或漏写 `<button type="button">`。
> 4. 交付前运行 `node <KILN_DIR>/scripts/audit-plugin.mjs <后台目录> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` 确保 `static-pass`（0 错误、0 警告），并验证窄屏重排、键盘 `Esc` 关闭浮层与焦点归还、保存回读及失败重试。

## 3. 离线环境：单页改造或局部组件接入

> 请在 `<PROJECT_DIR>` 的［目标文件与位置］改造单页或局部接入 Kiln UI 2.0.0 的［如：自适应数据表格 / 侧滑详情抽屉 / 双栏编辑工作台 / 吸底保存条］（宿主：［现代 Web Admin / WordPress 插件后台］，Kiln UI 目录：`<KILN_DIR>`）。
> 1. 阅读 `<KILN_DIR>/AGENTS.md`，先核对 `<PROJECT_DIR>/assets/kiln-ui/manifest.json` 版本；如尚未安装资源，先运行 `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <插件前缀>]` 完成初始化。
> 2. 查 `<KILN_DIR>/docs/ai/registry.md` 选型，按 `<KILN_DIR>/docs/SPEC.md` 顶部行号导航表切片读取目标组件 HTML/JS API；保留原路由、权限、nonce 与字段 `name`，局部嵌入使用 `.kiln-admin--embedded`（不额外套整页外壳），异步重绘前调用 `KilnUI.destroy`、重绘后调用 `KilnUI.init`。
> 3. 交付前运行 `node <KILN_DIR>/scripts/audit-plugin.mjs <目标目录或文件> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` 达到 `static-pass`（0 错误、0 警告），并确认焦点归还、表单同步与窄屏可用。
