# Changelog

## 2.0.0-dev.5 · 文档站与 Demo

- 文档首页增加普通 Web、WordPress、按任务选组件、后台 Demo 和 AI 接入。保留原组件片段与模板地址。
- 按钮、Listbox、自适应表格、抽屉和 Toast 提供可调示例、当前片段、完整 Web 页面及同构建 AI 指令。
- 增加按宿主和视口检查列表的预览。修复清空搜索后误跳、任务抽屉显示错行、列表模板翻页不换记录。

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
