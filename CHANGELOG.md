# Changelog

## 2.4.5 — 2027-01-01

### 统一单入口 Agent Skill 架构（消除多顶层 Skill 触发撞车与上下文冗余）
- **单顶层 `skills/kiln-ui` 路由 + 按需 `references/{check,update}.md` 子卷**：将原 3 个独立顶层 Skill 收敛为行业标准单入口 `skills/kiln-ui/SKILL.md`（内置 4 路强制意图路由表：只读体检配型 Track A、受控换包 Track B、迁移与多页规划 Track C、锁定已装版本日常改页 Track D），并将三层体检与受控升级手册收归同目录 `references/check.md` 与 `references/update.md`（无顶层 YAML frontmatter，随单目录同步分发零越界链接），彻底消除 `kiln-ui` 与 `kiln-check` 同时匹配 `manifest.json` 造成的双触发冲突与全局技能槽位冗余。

## 2.4.4 — 2027-01-01

### 跨项目真实落地全链路打通（防 `npx` 冻版、跨版本只读审计、`verify` 排除与模板骨架补全）
- **破除 `~/.npm/_npx` 固定 URL 缓存冻版与跨版本契约锁定**：三大全局 Skill（`kiln-ui` / `kiln-check` / `kiln-update`）升级为先读取线上 `manifest.json` 版本号再调用不可变版本归档包 `releases/kiln-admin-ui-<ver>.tgz`（已有项目日常改页不升包时自动锁定到 `installed.version` 同版归档包），彻底消除 `npx` 固定 URL 永久缓存旧版 CLI 及全局 Skill `../../` 相对死链；文档补充 ESM 版本化 tarball 安装说明防误装无关 npm 包。
- **跨版本只读体检（`audit --allow-version-mismatch`）与 `verify` 排除规则统一**：`audit`（及 MCP `kiln_audit`）新增 `--allow-version-mismatch`，在 `/kiln-check` 只读体检旧版安装项目时校验项目自身资产完整性并照常执行 100% 业务代码扫描（同时兼容旧版 `installed.buildId` 的 `.kiln/private-styles.json` 豁免）；`verify`（及 MCP `kiln_verify`）全面支持自动读取 `.kiln/audit.json`（`include`/`exclude`）及 `--exclude` / `--config` 参数，消除前后台混合仓与 WordPress 插件误报。
- **`spec` 伞状父章节防爆、直出官方助手模板与全量相对链接脱敏**：修复 `spec-lookup.mjs` 未截断含子标题父章节导致泛词搜索单次倾泻 101 KB 的问题；新增 `kiln-ui spec --wp-helper`（直出官方 WordPress `KilnAssets.php` 合并模板）与 `kiln-ui spec --feedback`（直出 `.kiln/private-styles.json` 13 字段契约）；为普通 `spec <query>` 切片与 `registryRows` 补齐本地相对链接脱敏；统一 CLI/MCP 冲突参数校验与 `verify`/`inspect` 异常退出码 `2` + `--json` 错误输出。
- **4 套商城模板静态示例行补全与 `--max-chars` 精确边界**：为 `products`、`list-page`、`refunds`、`entry-states` 补齐零外部依赖的标准静态示例 `<tr>`（使剥离脚本后的 `products` 骨架直接示范方形缩略图与声明式 `data-kiln-popconfirm` 行内气泡删除），并修复 `template --max-chars` 末尾换行 `+1` 越界。

## 2.4.3 — 2026-12-31

### AI 组件配型链路打通（`spec --registry`）与三大 Skill 轻重分流
- **跨项目选型决策表直出（`kiln-ui spec --registry` & MCP `kiln_spec`）**：新增 `spec --registry`（支持 `--full`、`--max-chars <n>`、`--json`）及 MCP `kiln_spec({ registry: true })`（避免顶层 `anyOf`/`oneOf` 确保全宿主兼容），直接输出脱敏全部本地相对路径后的整页骨架选型表、8 组组件决策矩阵、43 个易混变体与非目标红线，解决外部项目全局 Skill 无法读取仓内 `docs/ai/registry.md` 的断链。
- **12 页模板公开组件清单对账与输出**：修正 `TEMPLATE_CATALOG.components` 中混入的运行时内部类名与仅存在于内联脚本的类名，补齐静态骨架真实包含的公开类名/属性并在 `kiln-ui template --list` 中直接打印 `Components:` 清单，新增单测与 `public.json` 严格对账锁死。
- **`kiln-update` / `kiln-check` / `kiln-ui` 轻重分流与独立盲审门禁**：`/kiln-update` 回归纯粹的受控原地换包与回归门禁，不强塞全站配型重活；在老项目迁移、多页规划与 `/kiln-check` 全站体检中落地 **4-Gate 全量列页与组件配型协议**（零抽样列页 → 路由/WP 钩子交叉对账 `0 omitted` → `template --list` + `spec --registry` 逐页配型并保留原表单 `name`/权限/nonce 契约 → `>=3` 页拉起冷启动只读子代理对抗盲审防漏页与过度设计，单代理宿主提供显式二次复核降级）；离线包 `audit-policy.mjs` 同步校验 `skills/kiln-update/SKILL.md`。

## 2.4.2 — 2026-12-31

### 零 CLS / 零闪烁加固、流畅滑动动效与组件成熟度全面收口
- **全站零 CLS 加固、主题色零闪烁与滑块动效打磨**：通过 `:where()` 低优先级预占位与 `12-wp-compat.css` 配对规则消除 Web/WP 筛选栏与分页栏 `Listbox` 水合跳动；首屏预渲染商城模板与文档站侧栏频道/主题色（`<head>` 同步恢复 `data-kiln-accent`，彻底消灭跨页刷新与中英文切换蓝闪，连续换色气泡常开零位移）；补偿 `.kiln-breadcrumb a` 负水平边距杜绝短中文面包屑异常断行；为 `.kiln-section-nav`、`.kiln-canvas-tabs` 与文档顶栏补齐 GPU 滑动指示条并加入飞行期 `ResizeObserver` 防掐断保护。
- **灯箱与媒体组件体验重构**：修复放大后图片遮挡底部工具栏、右上关闭钮与翻页钮的层叠缺陷（固定顶层毛玻璃工具栏并同步缩放/重置按钮边界禁用态）；支持单击图片 `1x ↔ 2x` 快速缩放与放大态指针 `1:1` 拖拽平移（`translate3d` 防松手误关灯箱）及舞台留白点击关闭；新增横图 `90°/270°` 旋转视口对调防裁切（`data-lb-quarter`）与无像素宽高 `viewBox` SVG 自适应兜底尺寸；`[data-kiln-gallery]` 原生支持点击图块按实时顺序打开多图灯箱。
- **12 页商城 Demo 公开入口与 5 套模板高级升级**：在英/中官网首页（顶栏 + 页脚）与组件文档站（桌面顶栏 + 移动端抽屉）正式开放 12 页商城后台 Demo 入口；升级 `products`（`Listbox` + 行内 `Popconfirm`）、`list-page`（`DateRange` 过滤 + `Combobox` 搜索）、`workbench`（`Gallery` 主图联动 + 外部 `data-kiln-serp`）、`settings-page`（方形 Logo `Media Picker`）与 `entry-states`（6 位 `OTP` + `503/403` `.kiln-result` 状态页）。
- **表单重置、键盘漫游、高对比度与静态审计扩展**：`Repeater` 支持 `data-max-rows` 上限与含 `SVGElement`/`Listbox` 子项的原生 `form.reset()` 无损恢复；`Segmented` 支持 `[data-kiln-segmented-value]` 隐藏域同步与 `form.reset()` 归位；`DatePicker`/`DateRange` 42 格日历升级为单焦点锚点 Roving `tabindex`；补齐 `Popover`/`Dropdown` 边界 `Tab` 收起、`tr[data-kiln-row-click]` 键盘激活与 `@media (forced-colors: active)` 系统高对比度兜底；`types/kiln-ui.d.ts` 补全 25 项 `KilnCustomEventMap`；`audit-plugin.mjs` 豁免卡片内 `.kiln-stat-grid--grouped` 并新增 7 条 `*-missing-attr` 漏写激活属性拦截规则。

## 2.4.1 — 2026-12-31

### 全组件库视觉质感、微触感与 Apple HIG 无障碍精修
- **动态字号（Dynamic Type）、高对比度与减透回退**：`00-tokens.css` 将 `--kiln-text-xs..3xl` 与 `--kiln-h-sm/md/lg/input` 全量迁至精确二进制 `rem`（默认 `16px` 根字号下像素零漂移，浏览器字号放大时等比缩放不裁字）；`@media (prefers-contrast: more)` 控件边框加深至 `#7c8f9c`（白底 `3.28:1`、灰底 `3.04:1`，跨越 WCAG 1.4.11 `3:1` 门槛）；为 `.kiln-save-bar`、移动端编辑底坞、加载遮罩与媒体角标补齐 `@media (prefers-reduced-transparency: reduce)` 纯色回退。
- **移动端自适应表格、单行编辑底坞与日期时间 Bottom Sheet**：修复 `.kiln-btn--link` 居中不换行导致的向左反向溢出压复选框问题；重构 `07b-responsive-table.css` 移动端卡片网格（主列横跨满宽 2 行截断、状态与金额同行对位、废除拦腰劈词的 `anywhere`）；`<=600px` 下 `.kiln-editor-bar` 顶栏瘦身为 `46px` 单行标题并将动作区下沉为 `61px` 单行安全区工具坞；`<=600px` 下 `DatePicker` / `DateRange` 自动切换 `data-placement="sheet"` 满宽对称底部抽屉（配备抓手条、内嵌圆角时间栏与对称触控底栏）。
- **浮层景深、控件立体层次与智能排版**：启用克制的 `--kiln-backdrop-blur: blur(4px)` 覆盖 `Modal`、`Drawer` 与 `⌘K` `Command Palette`（升级立体键盘帽 `<kbd>` 与冷墨多层阴影）；按钮、关闭钮与数字步进器补齐按压物理微缩回弹（遵守 `prefers-reduced-motion`）；升级 `Segmented` 与水平 `Pill Tabs` 内凹槽 + 悬浮白滑块、`Slider` 内凹滑轨、`Listbox`/`Combobox`/`Dropdown` 同心圆角、`.kiln-status` 柔光圆点与 `.kiln-stepper` `26px` 圆标；`.kiln-kv__row dd` 实现纯 CSS“短值贴右、多行长段落自动左齐”；相册支持触屏轻点揭示操作钮，`KilnUI.aiField.setLoading(field, loading, statusText?)` 新增 `aria-live` 状态播报参数。

## 2.4.0 — 2026-12-31

### 构建瘦身与配套 `core.css` 轻量包
- **开发期 `esbuild` 真压缩 + 零依赖自动回退**：`scripts/build.mjs` 引入仅开发期 `devDependencies.esbuild@0.28.2`（运行时、CLI 与离线包仍保持 100% 零依赖，缺少 `esbuild` 时自动回退内置保守压缩），保留 WP `SCRIPT_DEBUG` 未压缩产物与全部 CSS 兼容回退（`vh`/`dvh`、`-webkit-backdrop-filter`、`appearance: textfield`），并将 JS 原始体积压缩约 30%；文档站与首页改由 `scripts/build-docs.mjs` 动态注入实时 gzip 体积。
- **成对轻量样式包 `kiln-admin-ui/core.css`**：在 `dist/esm/` 新增 `kiln-ui-core.min.css`（~38.4 KB gzip，剔除 `11c-preview-frame.css` 与 `11e-other.css`，不污染 WP `manifest.json`），与 `kiln-admin-ui/core`（~54.1 KB JS gzip）成对交付约 **92.6 KB gzip** 轻量核。

### 新组件、官方模板示范与 AI 审计闭环
- **单日期与日期时间选择器（`.kiln-date-picker`）**：抽象复用 `12-date-range.js` 共享日历核，新增 `[data-kiln-date-picker]` 单日及 `[data-kiln-time]` 日期时间模式（支持 `data-kiln-minute-step`、可选 `data-kiln-presets`、`min`/`max` 钳制、完整键盘导航、`kiln:date-change` 事件、`form.reset()` 与多根中英双语），已落地双语画廊 `#date-range`（`#date-picker`）及商城模板 `docs/templates/marketing.html`。
- **轻量权限/分类树与通用打印样式**：新增 `.kiln-tree[data-kiln-tree]`（`--compact`/`--bordered`/`--lined`，WAI-ARIA 方向键漫游、父子三态勾选联动、`aria-multiselectable` 与 `form.reset()` 同步）以及内置 `@media print` 通用打印样式和 `.kiln-no-print` / `.kiln-print-only` 工具类；已落地双语画廊 `#tree` / `#print` 与商城模板 `docs/templates/entry-states.html`、`docs/templates/detail-drawer.html`。
- **AI 升级链与审计防呆加固**：新增 `kiln-ui update` 受控原地升级命令与 `skills/kiln-update/SKILL.md`；`scripts/audit-plugin.mjs` 新增 `empty-with-stepper`、`missing-date-picker-input`、`missing-date-range-inputs`、`tree-missing-attr`、`tree-bare-item` 规则与 `kiln-ui-core.min.css` 白名单；`tests/ai-eval.test.mjs` 扩展至 **11 场景**压测。

### 移动端全面适配与 2× 真机视觉精修
- **19 模块移动端深度加固与 172 项真机 E2E 门禁**：全量排查并修复 `320px/360px/390px/768px/782px` 下的溢出、OTP/分段器/设置行/日志行挤压、对比表粘性列宽上限、垂向页签折行、浮层视口钳制、安全区（`env(safe-area-inset-*)`）、Toast 与 Save Bar 避让、WP 16px 防 iOS 自动缩放与 44px 触控热区；新增 `tests/mobile-adaptation.test.mjs` 与 `npm run test:mobile`（172 项 Chromium 移动端检查）并接入 CI。
- **2× Retina 视觉走查像素精修**：校准 `.kiln-tree--lined` 竖向引导线与折叠箭头中心至 `0.00px`、为日期时间 `<select>` 统一瓷白自定义箭头、改用纯 `translateY` 消除向上弹层 `-1.4px` 重叠、修正 `Last 30 days` 预设换行与移动端 3 预设孤行、修复 `--sm` 触控热区优先级及 `.kiln-badge` 在 `.kiln-stack` 中的 100% 拉伸问题。

## 2.3.0 — 2026-12-26

### 开源合规与发行分发
- 新增根目录 [LICENSE](LICENSE)（标准 MIT License，`Copyright (c) 2026 Kiln UI Contributors (limsoo0923-lab)`），在 `package.json` 声明 `"license": "MIT"`，并将 `LICENSE` 纳入 `package.json` `files`、离线包 `scripts/pack-ai.mjs` 及站点发布清单 `ops/deploy-web.sh`。
- 完善 `kiln-admin-ui` npm 包元数据与子路径导出（保留 `kiln-ui` / `kiln-admin-ui` 双 CLI 别名），上线免 Git 直链分发 `https://kilnui.r-66.cn/cli.tgz` 与 `cli.sha256` 校验（同步纳入 `docs/ai/eval-report.md`）。

### ESM 模块包、组件体验与英文示范统一
- 新增零依赖、SSR 安全的 ESM 产物 `dist/esm/`：完整版 `kiln-admin-ui`（约 67 KB JS gzip）与轻量核 `kiln-admin-ui/core`（约 54 KB JS gzip，剔除 `aiStage`、`aiStream`、`watermark`、`countUp`）。
- **Toast 字符串入参兼容**：`KilnUI.toast.show(title, opts?)` 与 `KilnUI.toast.update(id, title, opts?)` 新增字符串首参重载（保留对象签名与非法入参安全返回 `null`），同步更新 `types/kiln-ui.d.ts` 与 `docs/SPEC.md`。
- **排版、控件光影与移动端浮层打磨**：调整 `font-synthesis: weight` 优化 Windows 微软雅黑 500/600 字重，重置 `:lang(zh) .kiln-title` 字距为 `0`；对齐 Web/WP 主按钮内阴影与 `.kiln-select` 阴影；新增移动端 `popconfirm` 底部抽屉式呈现并优化 `save-bar` 与 `toast` 避让间距；优化核心 CSS、文档站壳层与官网响应式细节。
- **12 页商城 Demo 与双语 README**：将 12 页联动商城 Demo 与外壳脚本统一为英文；重新设计中英文 `README.md` / `README.zh-CN.md` 版面并补充 MIT 许可证说明。

### AI 工具链、静态审计与运行时校验
- **Web 初始化附带类型与按需切片**：`kiln-ui init --host web` 默认拷贝 `assets/kiln-ui/types/kiln-ui.d.ts`（支持 `--ts` / `--no-types`）；`spec` 与 `template` 新增 `--compact` / `--section` / `--max-chars` 切片参数并安全闭合代码块。
- **CLI 默认语言统一与 `KILN_LANG` 支持**：`audit`、`verify` 与 MCP `kiln_audit` / `kiln_verify` 统一默认英文（`en`），支持 `--lang en|zh` 与 `KILN_LANG=en|zh`（参数优先）。
- **模板输出净化与评测沉淀**：`scripts/template-lookup.mjs` 清除演示品牌词与演示域名、改写跨页 `.html` 死链为中性锚点并取消短副标题截断（覆盖 48 份输出回归测试）；发布 `v2.2.0` 跨厂商多模型盲考成绩单与 Phase 5 10 场景压测报告（`docs/ai/eval-report.md`）。
- **审计与校验加固**：`audit-plugin.mjs` 与 `verify-runtime.mjs` 跳过 `.d.ts`、校验动态类名绑定（JSX `className` / Vue `:class` / Svelte `class:` / `classList.*`）、识别 PHP helper 弹窗/抽屉 ID、扫描独立 `.js/.mjs/.cjs/.ts` 脚本（`native-dialog-in-script`、`invalid-toast-call`、`cross-origin-sprite` 与跨文件目标核验）、标记裸 `card-list`/`kv` 结构、归一化 `--expect` 路径、检测嵌套 `vendor` 重复拷贝，并修复多脚本符号链接入口判定及 2 项盲考发现的问题。
- **规范与文档补齐**：在 `AGENTS.md` 新增非后台站点保护护栏并厘清一键接入提示词；补齐 `spec "secret"` 无障碍 `<label for>` 示范与 `confirm` / `media-picker` 文档说明。

### 测试与 CI 门禁
- 新增无外部依赖的 CDP Chromium 浏览器冒烟测试 `scripts/smoke-browser.mjs` 并扩展至 19 个场景（含 360px 兼容边界验证）；在 GitHub Actions CI 中接入 E2E 与 `tsc` 类型检查门禁。

### 跨浏览器与 WordPress 边界加固
- **CSS `vh` / `dvh` 配对回退**：为全部 26 处 `dvh` 声明（`02-layout.css`、`06-listbox.css`、`08-data-display.css`、`09b-app.css`、`09c-workbench.css`、`10-overlays.css`、`10b-command.css`、`11c-preview-frame.css`、`11d-date-range.css`、`12-wp-compat.css`）补齐前置 `vh` 回退，兼容旧版 Safari / iOS / Firefox / WebView。
- **Safari / Firefox 兼容细节**：`11c-preview-frame.css` 统一 `-webkit-backdrop-filter` 在 `backdrop-filter` 之前；`05-forms.css` 数字框与无步进框补齐标准 `appearance: textfield` 配对 `-moz-appearance: textfield`；为移动端 `.kiln-modal--full .kiln-modal__foot`、`.kiln-lightbox`、`.kiln-command` 补齐 `env(safe-area-inset-bottom, 0px)`；为 `.kiln-popover__panel` 与桌面端 `.kiln-date-range__panel` 补齐 `max-height`、`overflow-y: auto` 与 `overscroll-behavior: contain`。
- **WordPress 多插件共存隔离**：`12-wp-compat.css` 补齐 WP 表单控件 `box-sizing: border-box` / `margin: 0` / `font-family: var(--kiln-font-sans)`、`.kiln-btn` `margin: 0` 与 `:focus-visible` 焦点环隔离（抵消 WP `common.css`/`forms.css` 高优先级冲突），以及 `.kiln-modal__head` / `.kiln-drawer__head` / `.kiln-card__head` 内标题 `margin: 0; padding: 0;`。
- **滚动锁与 WebKit 位置恢复**：`00-core.js` 在首次锁定时记录 `scrollX`/`scrollY`、仅在最终解锁且位置偏移时按 `behavior: 'instant'`（旧浏览器回退双参 `scrollTo`）无感恢复；`02-modal.js` 补齐独立 `Command`/`Loading` 持锁时的背景 `wheel`/`touchmove` 拦截（放行 `.kiln-command__list` 与 `[data-kiln-scrollable]`）。
- **`aiStage` WebGL2 健壮降级**：`17-ai-stage.js` 校验创建时 `gl.isContextLost?.()`，保护 shader/program/buffer/uniform 初始化与每帧 `resize()`/`tick()`；运行时 `webglcontextlost` 或绘制抛错统一经 `fallbackToCss()` 释放资源、挂载 `.kiln-ai-stage__fallback`、更新 `ctrl.isFallback === true`，并在 `finishing` 阶段正常触发 `reveal` 回调退出。
- **窄屏浮层防溢出与多根生命周期清理**：`00-core.js` `positionFloating()` 与 `07-tooltip.js` `positionNow()` 增加 `vw`/`vh` 回退、`matchWidth` 视口钳制与防负值反转；`01-toast.js` `destroy(scope)` 立即清理所属 `exitingItem`；`02-modal.js` 在 `registerCleanup` 中同步检测 `removed(modal)` 避免孤儿 Portal 弹窗泄漏锁/`inert`；`00-core.js` `watchSize` 与 `src/hosts/wp.js` 保护 `typeof ResizeObserver === 'function'`，并在 WP 媒体框关闭时校验 `picker.isConnected`。
- **回归测试与 E2E 加固**：`tests/runtime-regressions.test.mjs` 新增 5 项确定性单测（共 135 项全绿），`scripts/smoke-browser.mjs` 新增 `/__smoke__/compat-edge.html` 覆盖 360px 滚动锁恢复、Popover 视口钳制、`aiStage` `webglcontextlost` 降级与多根隔离。

## 2.2.0 — 2026-12-25

### AI 工具链与工程闭环
- 新增零依赖统一 CLI（`bin/kiln-ui.mjs`：`check` / `init` / `spec` / `template` / `audit` / `verify` / `mcp`）、本地 stdio MCP 6 工具、`llms.txt` 与薄指针 Skill（`skills/kiln-ui/SKILL.md`）。
- 新增模板骨架提取器（`kiln-ui template <query> --skeleton-only`）、TypeScript 类型声明（`types/kiln-ui.d.ts`）与 `package.json` 子路径 `exports`。

### 静态审计、自动修复与运行时校验
- 新增运行时静态验真 CLI `scripts/verify-runtime.mjs` 与 6 场景 AI 回归评测套件；12 套官方商城后台模板（Web/WP 双宿主）全部通过严格 `audit` + `verify` 100/100 验收。
- `audit-plugin.mjs` 新增确定性 `--fix` / `--dry-run` 自动修复（MCP 支持只读 `fixPreview`）、Vue 3 / Svelte SFC 原生扫描、JSX 精准内联样式白名单、标签栈结构审计与中英双语严格输出；新增 React / Vue 3 / Svelte 官方框架接入示例（`docs/examples/`）。

### 组件与双语文档站升级
- 新增数字滚动动效 `KilnUI.countUp` / `[data-kiln-countup]` 与 `<html lang>` 自动语言检测（支持单根多实例 `i18n` 与多宿主边界修复）。
- 官网与组件文档站升级为默认英文（`/`）+ 简体中文（`/zh/`）静态双语编译（`scripts/build-docs.mjs`）与 100% 本地化防漏译门禁；优化自托管字体与排版、消除 CLS 布局偏移、补齐 `#shell` 独立入口（Entry）登录/403/404/503 四态交互预览与 HTML 代码抽屉。

## 2.1.0 — 2026-12-24

### 新增组件与交互
- 新增 AI 构建特效家族（「其他 → AI 构建特效」）：内置 OKLab WebGL2 扫波揭幕引擎 `KilnUI.aiStage.mount()`（默认浅瓷磨砂 `theme: 'light'`、可选 `dark` 暮光暗夜、支持 `'aurora'` 七彩极光与 `'brand'` 动态跟随 `--kiln-primary`、无 WebGL2 或减少动态效果自动降级纯 CSS 柔光层）、轻量流式输出渲染器 `KilnUI.aiStream()`（支持 SSE 平滑缓冲、思考态自动切换、标题/列表/粗体/行内代码增量安全解析与完成后光标自动淡出收起），以及思考过程折叠块 `.kiln-ai-thought`、局部改写柔光 `.kiln-ai-flash`、`.kiln-ai-shimmer`、`.kiln-ai-cursor`（`--dot`）、`.kiln-ai-reveal`、`.kiln-ai-stream` 公开类。
- 新增气泡确认（`KilnUI.popconfirm` / `[data-kiln-popconfirm]`）、步进数字（`.kiln-number` / `[data-kiln-number]`）、滑块（`.kiln-slider` / `[data-kiln-slider]`）与结果状态（`.kiln-result` / `--success` / `--warning` / `--danger` / `--info` / `--sm`），覆盖表格行尾轻量确认、数量/参数录入与操作结果反馈。
- 新增验证码输入（`.kiln-otp` / `.kiln-otp--sm` / `[data-kiln-otp]`），支持数字与字母数字模式、自动跳格、短信填充与粘贴清洗、隐藏表单域同步及校验状态反馈。
- 新增「其他」类目：边框流光（`.kiln-border-beam` / `--dual` / `--subtle`，纯 CSS 零 JS）、固钉（`.kiln-affix` / `--bottom`，自动联动 `--kiln-host-top` 避让独立顶栏与 WP `#wpadminbar`），以及「全局配置与工具」交互演练页（`KilnUI.configure()` / 常用工具类 / 生命周期速查）。
- 新增全屏加载与品牌启动组件（`.kiln-loading-screen` / `--backdrop` / `--contained` / `__brand--card` 及 `KilnUI.configure({ brand })` / `KilnUI.loading.show()/update()/hide()/isVisible()`），默认自带 GPU 合成斜向流光扫过与双光束无缝流体进度条，无 Logo 时自动降级为 `.kiln-spinner--lg`，同时优化 `.kiln-progress--indeterminate` 消除中点顿挫。
- 新增命令面板组件（`.kiln-command` / `data-kiln-command` / `KilnUI.command`），支持 `⌘K` / `Ctrl+K` 全局唤起、分组检索、键盘方向键导航与 `Esc` 关闭归还焦点。
- 新增区间日期选择器（`.kiln-date-range` / `data-kiln-date-range`），支持快捷预设、反向点击自动交换与跨度角标。
- 新增 AI 辅助输入（`.kiln-ai-field` / `data-kiln-ai-field`）、纵向步骤条（`.kiln-stepper--vertical`）、选图器一壳四态与多图拖拽相册（`[data-kiln-gallery]`），以及行业色板、对比度与触控热区优化。

### AI 接入与工程质量
- 补齐 `init-project.mjs --check` 四态诊断（`fresh` / `legacy-1x` / `outdated` / `up-to-date`）、WP `KilnAssets.php` 版本漂移检测与 `.kiln/private-styles.json` 旧 `buildId` 提醒。
- 新增 GitHub Actions CI 工作流（`.github/workflows/ci.yml`），自动执行构建、产物一致性校验、语法检查与全量单测。

### 国际化与边界修复
- 在 `KilnUI.configure({ locale: 'en' | 'zh' })` 中内置完整英文语言预设（与默认中文词典 64 键一一对应），支持按 `.kiln-admin` 根容器独立配置并叠加局部 `i18n` 覆写。
- 清理 `09-patterns.js` 媒体选图格式/体积报错与 `12-date-range.js` 日历年月标题的硬编码中文，统一通过 `i18n` 与 `formatI18n` 渲染；同时修复 `09-patterns.js` 报错分支误调未定义 `toastEngine` 导致抛出 `ReferenceError` 的隐患（改为 `toastApi.show({ ..., root: picker })`）。
- 抽离引用计数式共享滚动锁（`acquireScrollLock` / `releaseScrollLock`）供 Modal 与 Command 共用，避免嵌套开合提前解除锁滚动；修复 Command 面板移入 Portal 后 `KilnUI.destroy(scope)` 无法回收及锚点归位的问题。

## 2.0.0 — 2026-12-18

- **统一产品定位与组件站瘦身**：确立「面向现代 Web Admin 的轻量级后台 UI，深度适配 WordPress」定位；组件展示站（`index.html`）采用清爽现代浅色外壳，移除冗余代码框、属性调参台与安装长文，改版为「核心规格条 + 分组组件目录」的极简概览（独立拆分「场景选型」与「AI 接入」专页），补齐应用壳（`.kiln-app`）、双栏工作台（`.kiln-workbench`）及自适应/对比表格演示。
- **扩充图标体系**：核心 UI 图标库（`kiln-ui.svg`）扩充至 152 个精选 1.8px 线宽 Lucide 图标，并新增可选单色平台品牌标识（`kiln-brands.svg` + `.kiln-icon--brand`，覆盖 8 个主流 AI 与搜索平台）。
- **12 页全业务联动商城后台 Demo**：`docs/templates/` 升级为「岚物生活商城」12 页真实业务后台（经营概览、商品管理、双栏商品发布工作台、分类与库存盘点、订单管理与代客下单、订单详情与装箱单打印、售后退款维权、客户 360° 档案与 VIP 矩阵、优惠券与促销横幅、资金对账与提现、店铺支付物流设置、员工权限与登录状态），支持跨页 `localStorage` 持久化联动、CSV 报表导出及顶栏「现代后台 / WordPress 后台」一键外壳切换，全量通过双宿主零违例静态审计。
- **文档极致降噪与一键接入脚手架**：归档研发期历史过程稿至 `docs/_archive/`，将 AI 规范统一收口至唯一根入口 `AGENTS.md` 与 `docs/ai/`，为 `docs/SPEC.md` 增设按行切片目录，在 `index.html` 组件页右上角提供「HTML」侧栏代码查看与一键复制能力，并新增 `scripts/init-project.mjs` 三秒项目初始化脚本与 Repeater/TagInput 必填结构静态审计。

## 1.3.0 — 2026-12-04

- 新增概览页容器、卡片内分组指标和带分隔线的卡片列表，用于概览、设置和任务摘要。
- 增加宽幅工作区弹窗，统一 WordPress 后台嵌入式开关尺寸。
- 确认框支持说明清单和输入确认文字，用于批量操作和删除确认。

## 1.2.1 — 2026-12-04

- 精简确认框的布局和提示。关闭有未保存修改的弹窗时，优先显示「继续编辑」，保留明确的「放弃修改」操作。

## 1.2.0 — 2026-12-04

- 新增 WordPress 元框、列表单元格与原生表单的局部容器，保留宿主的布局并修正后台开关尺寸。
- 弹窗与抽屉共用关闭请求，支持保存中阻止关闭、可取消的关闭事件、二次确认和从 Portal 菜单恢复焦点。

## 1.1.0 — 2026-12-04

- 增加行内等待点、未知时长进度条、局部刷新遮罩及表格骨架组合，提供失败与重试示例。
- 增加 WordPress 插件接入指南、可运行的设置页和加载状态速查，修正图标数量与布局参数。

## 1.0.0 — 2026-12-04

### 架构与构建
- 拆分为模块化源码 `src/css/`（13 模块）、`src/js/`（10 模块）与 `src/icons/`（47 个通用 Lucide 图标）。
- 新增零依赖 Node 构建脚本 `scripts/build.mjs`，输出 `dist/css/kiln-ui(.min).css`、`dist/js/kiln-ui(.min).js` 与 `dist/icons/kiln-ui.svg`（总计约 26 KB gzip）。
- 新增多插件防重加载保护（`KilnUI.__kilnLoaded`）与 `KilnUI.destroy(root)` Portal 回收机制。

### 设计系统统一
- 收束整数像素字阶（`12 / 13 / 14 / 16 / 24px`）与 3 级光学圆角（控件 `6px` / 浮层与内嵌块 `8px` / 卡片与弹窗 `10px`）。
- 统一全系统柔和焦点环、3 级边框色阶（`border` / `border-control` / `border-strong`）、同排控件微阴影质感与禁用态。
- 支持单插件覆写 `--kiln-primary*` 并通过 `KilnUI.syncTheme()` 自动同步至 `.kiln-portal` 与 `.kiln-bulk-bar`。

### 组件与交互
- 重做 Toast 为深墨浮条（自适应内容宽度、纯色语义图标、支持 `toastPosition: 'top' | 'bottom-right'`）。
- 补齐 Drawer 抽屉、Popover 气泡、Dropdown 下拉菜单、Tabs 标签页、Progress 进度条、Stepper 步骤条、排序表头、Stat 指标卡、Choice Cards、Segmented、Dropzone、Skeleton、Timeline。
- 补齐 Dropdown / Popover / Listbox / Tooltip 平滑进退场动画与 WAAPI 无跳动折叠区；修复 Tooltip 首帧 `(0,0)` 闪现、搜索框双 `×`、Input Group 接缝圆角、WP `forms.css` 双勾号冲突与表格筛选全选误选隐藏行。

### 文档与模板
- 重构 `index.html` 为「一组件一目录 + 单组件聚焦 + 文字降噪」交互文档站。
- 3 套 WordPress 后台页面模板升级为 1:1 WordPress 顶栏与左侧菜单壳层预览；补充 `docs/SPEC.md` 契约手册与 `docs/wp-helper.php` PHP 接入助手。
