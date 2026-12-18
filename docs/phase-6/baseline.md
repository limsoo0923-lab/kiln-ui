# 本轮只读核验 · 2026-12-17

[阶段总览](README.md) · [旧项目迁移](migration.md) · [候选分发](release.md)

## 1. 当前身份与资源

仓库 HEAD 为 b8b31b9。package.json、工作区运行脚本与最新变更记录均指向 1.3.0。本轮开始时存在 14 个已跟踪文件的未提交差异，规划材料尚未纳入 Git 跟踪。直接从 HEAD 导出不能代表当前工作区。没有发现已冻结的 2.0 候选包。

以下为本轮重新读取的本地文件 SHA-256 前 12 位。工作区 A 与插件 B 的版本号相同。LocalizeWP 1.8.0 和 SEO for LocalizeWP 7.3.0 所带六个文件逐项摘要一致。

| 资产 | 工作区 A | 两插件 B |
|---|---|---|
| 普通 CSS | 4fc9d4500402 | 1a3b24f61a0e |
| 压缩 CSS | dc4966110c0f | e88dec414ec5 |
| 普通 JS | 0b4ee7ef0fcd | 9c6fbf9d9f6b |
| 压缩 JS | 3d91ed2ea8aa | 3b8862591ff7 |
| SVG 图标 | 35b4eade5ad1 | 35b4eade5ad1 |
| 图标许可 | b495047bd93a | b495047bd93a |

工作区压缩 CSS、压缩 JS 与图标原始合计 285,276 字节。各文件按相同方式 gzip 后分别为 23,928、26,535、2,310 字节，合计 52,773 字节。此值仅作后续同口径回归，未测网络传输或 2.0 体积。

LocalizeWP 使用 kiln-ui 句柄，按 SCRIPT_DEBUG 选普通版或压缩版。SEO 插件使用 seo-for-localizewp-kiln-ui 和压缩文件，缓存参数为 1.3.2。两个句柄并存时仍需按[第二阶段](../phase-2/verification.md)检查实际网络请求与运行对象。三套本地站点 kiln-starter、slicedock、hoppixi 的两个插件目录分别指回相同源码。本轮未登录后台或重测站点，也未接触线上实例。

## 2. LocalizeWP 潜在迁移问题

对本机 LocalizeWP 的三个目录运行[现有审计工具](../../scripts/audit-plugin.mjs)严格检查。工具默认采用当前工作区 A，随后对下列五个名称在 A、B 两组普通 CSS 与 JS 中逐字复查，均未发现这些原名。该结果说明缺少相应库定义，不能直接判定画面已损坏。

| 目录 | 扫描文件 | 工具错误 | 工具警告 |
|---|---:|---:|---:|
| src | 56 | 4 | 1 |
| assets/js | 7 | 0 | 0 |
| assets/css | 11 | 5 | 81 |
| 合计 | 74 | 9 | 82 |

9 个错误归并为 5 个类名。82 个警告包括 70 处硬编码颜色、9 项样式体量提示、2 处半像素字号和 1 处内联排版。扫描范围含访客样式和可能属于业务数据的色值，需按作用域复核。脚本扫描通过不能证明所有动态生成的类名已覆盖。

| 名称 | 本地证据，相对 LocalizeWP 根目录 | 迁移建议 |
|---|---|---|
| .kiln-btn--ghost-danger | src/Admin/Pages/SettingsPage.php 第 195 行，assets/css/workflows.css 第 214–215 行 | 业务 CSS 自行处理悬停与焦点。A 组已有 .kiln-btn--danger-ghost，B 组没有。仅在确认目标包支持并验证禁用、焦点和危险操作后替换。还原时一并恢复原模板与样式 |
| .kiln-grid--2 | SettingsPage.php 第 256、275 行 | 两处同时带 .kiln-grid，B 组基础网格已默认两列。候选中复核桌面两列和移动单列，再去掉冗余名称 |
| .kiln-notice__body | src/Content/PostTranslations.php 第 3205 行 | 与 [SPEC §4.5](../SPEC.md) 的 .kiln-notice__content 比较结构，验证编辑器提示、换行与按钮位置 |
| .kiln-page-body | workflows.css 第 257 行 | 当前命中加载态选择器。检查动态输出和页面切换是否仍使用，确认无引用才移除 |
| .kiln-disclosure__meta | workflows.css 第 790–791 行 | 核对折叠摘要与浮层中的辅助文字。能用现有布局组合时复用，仍有共性需求再登记变体 |

## 3. 检查边界

Node 26.7.0 的现有语法检查、压缩 JS 语法检查及 PHP 8.5.8 CLI 对示例和助手文件的语法检查均通过。运行 13 项只读 Node 测试，13 项通过。排除会重建 dist 和写临时审计样本的两项。未构建、打包、切换任何业务插件、开展第二种 AI 试验或执行还原。以上结果不代替目标 WP/PHP 组合或浏览器回归。
