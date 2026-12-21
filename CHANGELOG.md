# Changelog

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
