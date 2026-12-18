# Kiln UI

**2.0.0-dev.5 开发版**。普通 Web 和 WordPress 共用原生 CSS、JavaScript 与 SVG。WordPress 按页面追加适配资源。已有 1.3.0 项目继续使用与安装包相符的说明，升级时核对[冻结基线](docs/phase-1/baseline/README.md)。

**交给 AI 接入**　先读[同版入口](docs/phase-4/start.md)，按[业务选型](docs/phase-4/registry.md)，查[审计规则](docs/phase-4/audit.md)与[缺口反哺](docs/phase-4/feedback.md)。运行 `npm run kit` 生成可离线读取的版本包。将它作为开发资料放在业务源码目录之外，在目标项目 README 中注明路径。生产只引入匹配的运行资源。可直接复制[新插件接入或旧项目改造提示词](docs/phase-4/prompts.md)。见[第六步成员列表盲测与审计记录](docs/phase-4/result.md)。

从[日志设置双端示例](docs/phase-2/log-settings-result.md)开始。接入时按顺序查阅 [AI 开发指南](docs/AI-DEVELOPMENT-GUIDE.md)、[接入指南](docs/INTEGRATION.md)和[组件手册](docs/SPEC.md)。[独立后台外壳](docs/phase-3/shell-result.md)已接入[自适应订单列表](docs/phase-3/orders-result.md)，支持日期筛选、备注编辑、归档和失败恢复。

[第五步页面与验收记录](docs/phase-3/pages-result.md)覆盖概览、长设置、编辑预览、登录与系统异常。先用 `npm run build` 生成完整资源，再用 `npm run dev` 启动本机示例。打开[订单概览](http://127.0.0.1:18917/overview)、[日志策略](http://127.0.0.1:18917/policy)、[编辑与预览](http://127.0.0.1:18917/?kiln_edit=D101)或[演示登录](http://127.0.0.1:18917/login)。

[浏览文档站](http://127.0.0.1:4182/)或打开仓库根目录的 index.html。用 `npm run preview` 启动静态站，页面含双宿主接入、组件选型、五个交互示例及模板预览。完整业务 Demo 由 `npm run dev` 提供。见[第七步验收记录](docs/phase-5/result.md)。

## 特性

- **零前端框架依赖**：无需 React/Vue/Tailwind 构建链，构建产物可直接拷贝进任意 WordPress 插件。
- **样式作用域隔离**：主题变量和基础排版限定在 `.kiln-admin` 与 `.kiln-portal` 内，不会污染 WordPress 原生后台页面；WP 适配层负责 WP 原生 `.button`。
- **完整后台组件矩阵**：覆盖页面骨架、面包屑、指标卡、数据表格（筛选栏/批量勾选/紧凑密度/分页）、增强下拉（Listbox）、开关/分段器/单选卡片/上传区、Tabs、平滑折叠区、Notice、Toast、Modal、自动挂载的异步 Confirm、Drawer 抽屉、Dropdown 菜单、Popover 与 Tooltip。
- **统一的 `KilnUI` API**：支持动态 AJAX 渲染 DOM 后的幂等初始化 `KilnUI.init(root)`、自定义图标地址与文案国际化。

## 快速开始

### 构建与本地预览

```sh
# 零依赖 Node 脚本拼装并压缩输出至 dist/
npm run build

# 启动交互式组件文档站与页面模板预览（默认 http://127.0.0.1:4182/）
npm run preview

# 语法检查与自动化测试
npm run check
npm test
```

### 在普通 Web 中接入

加载 `dist/css/kiln-ui.min.css` 和 `dist/js/kiln-ui.min.js`，保留同目录层级下的 `icons/`。使用 `.kiln-admin` 包裹内容，独立页可给 body 添加 `.kiln-standalone`。以 PHP 启动本地示例时运行 `npm run preview:app`，访问 [独立后台](http://127.0.0.1:18917/)、[已有外壳示例](http://127.0.0.1:18917/existing/orders) 或 [日志设置](http://127.0.0.1:18917/logs)。前端无需 PHP，示例用 PHP 渲染与读写本机数据。

### 在 WordPress 插件中接入

将完整 `dist/` 的内容（含 manifest.json、核心、WP 适配和图标）一起复制到目标插件的 `assets/kiln-ui/`。在菜单注册时保存返回的页面 hook，仅在插件使用组件的页面加载。整页用 `.wrap.kiln-admin` 和 `.kiln-shell`，元框、列表单元格和分类表单用 `.kiln-admin.kiln-admin--embedded`。[接入指南](docs/INTEGRATION.md) · [示例主文件](docs/examples/kiln-example.php)

加载反馈可以先在[交互示例](index.html#progress)里切换首次读取、局部刷新和失败重试，再从[加载状态选型](docs/SPEC.md#loading-patterns)选择对应实现。

### 按插件自定义主题主色

只需在插件专属样式中覆盖 `--kiln-primary*` 变量：

```css
.my-plugin-root.kiln-admin {
  --kiln-primary: #2271b1;
  --kiln-primary-hover: #135e96;
  --kiln-primary-active: #0a4b78;
  --kiln-primary-soft: rgba(34, 113, 177, 0.09);
  --kiln-primary-border: rgba(34, 113, 177, 0.26);
}
```

## JavaScript API

完整组件属性、事件契约与 WordPress 宿主防冲突说明见 [docs/SPEC.md](docs/SPEC.md)；可直接拷贝进插件的 PHP 注册与渲染助手范例见 [docs/wp-helper.php](docs/wp-helper.php)。

| 接口 | 说明 |
| --- | --- |
| `KilnUI.init(root = document)` | 幂等初始化指定容器内的所有交互组件（自动回收断连 Portal 节点，适用于 AJAX 局部刷新） |
| `KilnUI.destroy(root)` | 清理指定容器内（或已断连）的 Portal 浮层与观察器，防止 AJAX 替换造成孤儿节点 |
| `KilnUI.configure({ spriteUrl, toastPosition, i18n })` | 覆盖 SVG 雪碧图路径、Toast 位置（`'top'` / `'bottom-right'`）或默认文案 |
| `KilnUI.syncTheme(sourceEl)` | 将 `.kiln-admin` 当前主题主色变量实时同步至 `.kiln-portal` 浮层 |
| `KilnUI.toast.show({ id, type, title, message, duration })` | 显示轻提示（支持 `info` / `success` / `warning` / `error` / `loading`） |
| `KilnUI.toast.update(id, options)` / `dismiss(id)` / `clear()` | 动态更新 Loading 提示为结果，或关闭指定/全部通知 |
| `KilnUI.modal.open(id, trigger)` / `close()` | 打开或关闭居中弹窗（支持焦点陷阱、背景 `inert` 与多弹窗栈） |
| `KilnUI.drawer.open(id, trigger)` / `close()` | 打开或关闭侧滑抽屉（支持右侧默认/大号与左侧筛选抽屉） |
| `KilnUI.modal.requestClose()` / `KilnUI.drawer.requestClose()` | 请求关闭当前浮层，检查保存状态、可取消事件和未保存表单 |
| `KilnUI.confirm(options, trigger)` | 异步确认框，返回 `Promise<boolean>`，无需在页面预写确认框 HTML |
| `KilnUI.copy(text, options)` | 写入剪贴板（带降级方案与自动 Toast 反馈） |
| `KilnUI.forms.markClean(form)` / `isDirty(form)` | 配合 `form[data-kiln-unsaved-guard]` 管理未保存脏状态 |

## 目录结构

```text
kiln-ui/
├── AGENTS.md          # AI 编程助手入口规范与开发铁律
├── src/
│   ├── css/           # 模块化样式源文件（tokens → base → components → wp-compat）
│   ├── js/            # 模块化交互脚本源文件
│   └── icons/         # 49 个精选 Lucide SVG 图标与许可证
├── scripts/build.mjs  # 零依赖 Node 构建脚本（合并、压缩、统计 gzip 体积）
├── dist/              # 构建产物（插件直接分发此目录）
├── docs/              # SPEC.md 全组件手册 + wp-helper.php + 4 套后台页面模板 + 真 WP 导航壳
├── tests/             # 自动化构建与组件规范测试
└── index.html         # 组件库交互文档首页
```
