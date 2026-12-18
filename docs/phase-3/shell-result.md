# 第三步 · 独立后台外壳验收

2026-12-18 · 2.0.0-dev.2 · [实施顺序](../REVIEW-Kiln-UI-2.0.md) · [外壳结构](../SPEC.md#app-shell) · [接入指南](../INTEGRATION.md)

同一份[只读订单列表](../examples/orders.php)在三个本机入口运行。三个页面均只有一套主导航、一个 h1，首次显示相同的五笔订单。浏览器读取的 `KilnUI.buildId` 均为 `d9ee677e58bf49b2b361a461864037a3f6be58165b4ffb04d05541829c68293f`。本次只更新组件库和本机隔离示例，未发布到业务项目。

| 入口 | 导航与权限 | 浏览器截图 |
| --- | --- | --- |
| [独立 Web](http://127.0.0.1:18917/) | 默认进入订单管理。可切换[日志设置](http://127.0.0.1:18917/logs)，右上角展示演示账户的查看和修改范围 | [展开](evidence/shell/web-1280.png) · [收起](evidence/shell/compact-1280.png) · [窄屏](evidence/shell/web-390.png) · [移动菜单](evidence/shell/menu-390.png) |
| [已有 Web 外壳示例](http://127.0.0.1:18917/existing/orders) | 用商户中心顶栏模拟已有项目。复用其导航与主内容区，没有新增侧栏 | [1280px](evidence/shell/existing-1280.png) |
| [隔离 WordPress](http://127.0.0.1:18916/wp-admin/tools.php?page=kiln-orders) | 实际 WP 7.1.5，需本地管理员登录。沿用原生菜单，工具 → Kiln 订单。仅在示例页加载对应资源 | [1280px](evidence/shell/wp-1280.png) |

## 复测方法与本次结果

1. 在仓库执行 `npm run build` 和 `npm run preview:app`。WP 按[安装说明](../INTEGRATION.md)复制五个文件及资源。Web 根路径从第二步的日志设置切换为订单列表，日志 API 仍为 `/settings`。
2. 桌面用 Tab 和 Enter 跳到主标题，切换业务管理分组和侧栏。收起后保留名称、选中态和键盘入口，刷新保持 96px 宽，再次展开恢复 232px。账户抽屉关闭后焦点回到账户按钮。
3. 在 390px 宽度打开菜单，焦点进入关闭按钮，Shift+Tab 回到最后一个链接。Esc 恢复菜单按钮。选择日志设置和返回订单管理后，焦点均落在目标 h1。修改日志开关后尝试跳转，取消离开会保留草稿、返回菜单按钮。复测后还原开关，没有提交。
4. 菜单打开时在 820px 与 821px 间往返五轮。变宽后背景解除隔离、滚动锁清除，当前项获得焦点。变窄后焦点移到菜单按钮。连续 20 次初始化、打开和销毁后重新挂载，仍只有一个导航和一个菜单抽屉。
5. 三端都能翻到第 2 页并查看 D108 详情。独立 Web 切换待处理得到 3 笔，含原第 2 页的 D106。已有 Web 和 WP 查 D103 返回相同记录，WP 翻页与查询均保留 `page=kiln-orders`。WP 日志设置页仍有表单，仪表盘未加载 Kiln UI。
6. 自动检查用 `npm run build && npm run check && npm test`，含[外壳生命周期与订单渲染](../../tests/app-shell.test.mjs)。PHP 测试需 PHP CLI。分别对 `docs/examples` 和隔离插件目录运行 `node scripts/audit-plugin.mjs <目录> --strict`。

## 边界与下一步

[公共样式](../../src/css/09b-app.css)和[交互](../../src/js/10-app.js)使用同一侧栏与现有抽屉。示例没有私有 CSS。项目负责权限和路由，演示账户不提供登录或身份验证。已有 Web 的入口是本仓库样例，未改动外部项目。移动端验收使用浏览器视口模拟。

订单使用 D101–D108 合成数据。窄屏保留首列详情入口，次要列目前需在表内横向滚动。第四步再按[自适应表格](responsive-table.md)和[订单流程](orders.md)验证列优先级、选择、备注保存、批量归档与异常恢复。
