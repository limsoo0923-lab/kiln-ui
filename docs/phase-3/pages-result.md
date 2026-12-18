# 第五步 · 后台页面与验收记录

2026-12-18 · 2.0.0-dev.4 · 本地开发验收

订单列表仍是默认首页。[接入指南](../INTEGRATION.md#admin-pages)列出所有入口。Web 和 WP 使用同一份[订单视图](../examples/orders.php)、[订单交互](../examples/orders.js)和[日志表单](../examples/log-settings.php)。身份验证、权限、业务数据和持久化交给项目。公共核心增加[工作台布局](../../src/css/09c-workbench.css)与[预览切换](../../src/js/11-workbench.js)，不依赖具体订单字段。

## 复测方法

- 默认 Web 示例使用 D101–D108。内部验收进入[独立订单页](http://127.0.0.1:18917/?kiln_lab=1)，或在隔离 WP 示例旁附加[合成数据](../../tests/fixtures/order-pilot.php)，登录后访问 `tools.php?page=kiln-orders&kiln_lab=1`。复位只用于测试数据。标准场景为 K01–K12。
- 首轮在隔离 WordPress 7.1.5 和普通 Web 交叉验证。收尾阶段在 OrbStack 的 WordPress 7.2 沙盒重新走通概览、筛选、列表、抽屉、编辑、回读、长设置、尺寸图和异常重试。两端实际加载的 `KilnUI.buildId` 为 `fe2314a93ee1c8848ae898295df43b1b3cf42190365f5535ca09a5692f499970`。WP 图记录首轮，末次复测将页签并排放置，刷新失败时只保留重试入口。
- 本轮只使用合成数据。登录、403、404 与服务异常由[独立 Web 入口](../examples/entry.php)展示。WordPress 使用原生登录及权限，已有后台保留宿主导航。本轮未上线，也未进行独立 AI 接入或真实业务验收。

## 验收结果

| 检查 | 结果 | 画面 |
| --- | --- | --- |
| 概览与筛选 | 12 笔中待处理 5、已付款 6、已归档 1。点击已付款后列表为 1–4 / 共 6 笔，第二页两笔，返回概览后范围一致。 | [Web](evidence/pages/web-overview.png) · [WP](evidence/pages/wp-overview.png) |
| 加载与权限 | 首次失败可重试，刷新失败保留 6 笔已付款的上次结果。重试成功后焦点回到标题。无待办只显示说明，无订单时统计为零。无查看权限时移除统计和明细。 | [Web](evidence/pages/web-refresh.png) · [WP 首轮](evidence/pages/wp-refresh.png) |
| 分组保存 | 上限 7000、阈值 8000 时聚焦阈值。改为 5500 后保存，刷新页面回读，再改短设置开关，扩展值仍为 7000 和 5500。WP 7.2 绕过前端校验提交 3000 和 4500，服务端拒绝并保留草稿。放弃后恢复 7000 和 6000，成功通知刷新后消失。 | [Web 长表单](evidence/pages/web-policy.png) · [WP 长表单](evidence/pages/wp-policy.png) · [Web 错误](evidence/pages/web-policy-error.png) · [WP 错误](evidence/pages/wp-policy-error.png) |
| 两个编辑入口 | 390px 从 K08 列表进入详情，打开独立工作台。选择预约送货并修改备注，保存后刷新核对。返回保留筛选，焦点回到 K08。抽屉再改备注，工作台仍为预约送货。已有 Web 外壳的入口同样可从概览进入并回到原行。 | [Web](evidence/pages/web-editor.png) · [WP](evidence/pages/wp-editor.png) |
| 预览与保护 | 1121px 默认并排，1120px 默认单栏。两端在 1121、1120 和 390px 切换预览，输入换行、当前页签和草稿均保留。手机 Esc 返回编辑。取消离开后可继续保存。 | [1121px](evidence/pages/web-1121.png) · [1120px](evidence/pages/web-1120.png) · [Web 手机](evidence/pages/web-preview.png) · [WP 手机](evidence/pages/wp-preview.png) |
| 尺寸图 P3-PRIVATE-01 | 两端 390px 下 K08 显示净宽、高度、方向及 324px 宽的项目 SVG。缺失场景显示“暂无尺寸信息”，图形宽度为 0。K07 整区隐藏。坐标只存在于 `order_summary()`，没有全局图形选择器。 | [含图页面](evidence/pages/web-editor.png) · [实现与文字说明](../examples/orders.php) |
| 登录和恢复 | 错误演示码在输入框提示，成功后固定返回概览。403 和未知地址分别返回 HTTP 403、404，可回订单列表。503 可重新加载概览。页面无后台导航，不建立真实会话。 | [登录错误](evidence/pages/web-login.png) · [服务异常](evidence/pages/web-status-503.png) |

自动回归见[订单](../../tests/orders.test.mjs)、[工作台与日志策略](../../tests/pages.test.mjs)和[日志保存](../../tests/log-settings.test.mjs)。运行 `npm run build && npm run check && npm test`，对示例目录和沙盒插件分别运行严格审计。
