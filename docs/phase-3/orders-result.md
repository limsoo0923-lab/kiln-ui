# 第四步 · 自适应数据表格与订单处理

2026-12-18 · 2.0.0-dev.3 · [公开用法](../SPEC.md#adaptive-table) · [接入指南](../INTEGRATION.md) · [原验收清单](verification.md)

普通 Web 和隔离 WordPress 7.1.5 共用[表格与抽屉](../examples/orders.php)、[业务交互](../examples/orders.js)和[合成订单服务](../examples/order-service.php)。两端浏览器加载的核心指纹均为 `f07f04c58a71512db16c34a9973d60a963d5b7a731e371af5919d80823e92c6c`。本次为本地开发验收，未操作实际订单，也未执行第六阶段的正式独立交付。

## 如何复测

- 运行 `npm run build` 和 `npm run preview:app`。默认[独立 Web](http://127.0.0.1:18917/)和[已有后台示例](http://127.0.0.1:18917/existing/orders)共用 D101–D108。已在已有后台翻到第二页并打开 D108。WP 按接入指南安装到隔离站，登录后进入「工具 → Kiln 订单」。[Web 默认页](evidence/orders/web-demo.png) · [WP 默认页](evidence/orders/wp-demo.png)
- 内部复测使用[独立验收数据](../../tests/fixtures/order-pilot.php)。[Web 验收入口](http://127.0.0.1:18917/?kiln_lab=1)从仓库读取该文件。仅在隔离 WP 插件目录额外放入 `order-pilot.php` 后才可访问 [WP 验收入口](http://127.0.0.1:18916/wp-admin/tools.php?page=kiln-orders&kiln_lab=1)。该文件、本文和验收截图不交给独立接入试验的执行者。
- 每组开始前打开「演示与复位」，选择标准演示或指定异常后复位。Web 使用本机数据目录内独立的 `pilot.json`，与 `orders.json` 分开。WP 用当前测试账号的独立用户元数据。每次写入后发起独立读取。演示保留最近一次归档任务，翻页不丢失，发起新批次会替换旧任务。复位更换数据版本，旧页面不能覆盖新数据。
- [Web 请求记录](evidence/orders/web-trace.json) · [WP 请求记录](evidence/orders/wp-trace.json)。浏览器在发出请求时记录请求标识、操作、订单 ID 和回读的版本、计数或结果。未保存 Cookie、凭据、nonce 和备注正文。

## 七项表格回归

| 项目 | 结果与证据 |
| --- | --- |
| 容器独立变化 | 固定 1280px 视口，直接调整数据容器做分栏复测。940、650、309、279、940px 顺序下，两端主表内容宽度均与容器相等，资源请求增量为 0。480px 抽屉另行排布。[Web 宽](evidence/orders/web-wide.png) · [WP 宽](evidence/orders/wp-wide.png) · [Web 中](evidence/orders/web-650.png) · [WP 中](evidence/orders/wp-650.png) |
| 智能折叠与列表 | 先收备注，再把客户、日期合到订单下方，窄屏直接选择并打开订单。末页全选仅含 K09、K10、K11。[Web 360](evidence/orders/web-360.png) · [WP 360](evidence/orders/wp-360.png) · [Web 390](evidence/orders/web-390.png) · [WP 390](evidence/orders/wp-390.png) · [Web 279 容器](evidence/orders/web-279.png) · [WP 279 容器](evidence/orders/wp-279.png) |
| 对比报表 | 360px 视口下，表内可视 302px、内容 518px。两端均用右方向键移动，模拟触摸滑到末列，第一列左侧偏移为 0。加宽后提示自动消失。[Web 起点](evidence/orders/web-compare.png) · [末列](evidence/orders/web-last.png) · [WP 起点](evidence/orders/wp-compare.png) · [末列](evidence/orders/wp-last.png) |
| 紧凑短表 | 在隔离 WP 仪表盘临时挂载 312px [原生元框](evidence/orders/wp-embedded.png)，长中文、连续英文与八位整数金额完整显示。K08 详情展示尺寸文字与独立 SVG，缺尺寸时只给说明，K07 无尺寸区。[Web 抽屉](evidence/orders/web-drawer.png) · [WP 抽屉](evidence/orders/wp-drawer.png) |
| 查询与批量栏 | 从第 2 页搜索“黑色”只得 K01、K05、K09。最近七天共 7 笔，叠加“透明”只剩 K08、K12。日期反向聚焦结束日并保留上次结果。常规与减少动效下快速全选、反选、再勾选并重复初始化，最终选中数 1，操作栏可见可用。原规则列表模板快速搜索 K99 再清空，批量栏保持可见。查询 2,418 不再误中投递量，重置后聚焦搜索框且清空选择。修复位于[核心选择逻辑](../../src/js/08-forms.js)。 |
| 焦点与草稿 | K05 延迟结果没有覆盖 K06 或 K08。K06 短表区域放大至 150% 后可用宽度 238px，内容未超宽。第 2 页选中 K05、K08，修改 K08 备注后切换五次容器宽度，草稿和两项选择保留。Esc 取消放弃后可继续编辑，确认放弃后焦点回 K08。无匹配重置后焦点回搜索框且选中为零。[Web 无匹配](evidence/orders/web-none.png) · [WP 无匹配](evidence/orders/wp-none.png) |
| 异常与恢复 | 空库隐藏数据操作，首次失败可重读。刷新失败保留原页、停用批量提交，重试按失败的第 2 页查询恢复。提交时权限撤回，服务拒绝写入，列表切回只读。WP 无 nonce 请求返回 403。[Web 刷新失败](evidence/orders/web-refresh-failed.png) · [WP 刷新失败](evidence/orders/wp-refresh-failed.png) · [Web 权限变化](evidence/orders/web-denied-write.png) · [WP 权限变化](evidence/orders/wp-denied-write.png) |

## 写入与恢复

1. K02 修改为“周五下午送达”。首次模拟超时后回读版本 1，保留草稿并允许重试。第二次回读版本 2，关闭再开仍为新值。回执丢失时通过读取确认，首次核对失败时只提供重新核对。冲突保留输入，确认后才允许覆盖。[Web 草稿](evidence/orders/web-timeout.png) · [WP 草稿](evidence/orders/wp-timeout.png)
2. K01、K03 确认前取消没有写请求。首次只有 K01 成功，已付款、待处理、已归档分别为 5、5、2。翻页后只重试 K03，结果为 4、5、3。归档列表仅含 K01、K03、K12。另测归档已付款末页 K09、K11 后自动回到第 1 页，保留 4 笔。[Web 部分失败](evidence/orders/web-partial.png) · [恢复](evidence/orders/web-recovered.png) · [WP 部分失败](evidence/orders/wp-partial.png) · [恢复](evidence/orders/wp-recovered.png)
3. 合成服务通过受控返回值模拟超时、回执丢失、只读和写入冲突，详情乱序用客户端延迟交付模拟。实际 Web 文件和 WP 用户元数据均有读写。未接生产服务，未模拟断电或真实链路故障。手机和触摸使用 Ego Lite Chromium 模拟，未覆盖移动实机和跨浏览器矩阵。

自动检查执行 `npm run build && npm run check && npm test`。新增[订单服务回归](../../tests/orders.test.mjs)，含日期、查询、版本冲突、权限与失败恢复。WP 仪表盘临时测试组件和临时管理员已清理。

下一步按[实施顺序](../REVIEW-Kiln-UI-2.0.md)扩展独立编辑与预览、概览、长设置、登录和系统状态。
