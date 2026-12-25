/* Looma Store Admin — Complete Simulated E-Commerce Database & Transactional Engine */
(() => {
  const STORAGE_KEY = 'kiln_looma_store_db_v6';

  function artSvg(bg1, bg2, accent, shape, label) {
    let motif = '';
    if (shape === 'ring') {
      motif = `<circle cx="160" cy="118" r="46" fill="none" stroke="${accent}" stroke-width="10"/><circle cx="160" cy="118" r="16" fill="${accent}" opacity="0.35"/>`;
    } else if (shape === 'arch') {
      motif = `<rect x="116" y="72" width="88" height="96" rx="44" fill="${accent}" opacity="0.88"/><rect x="136" y="96" width="48" height="72" rx="24" fill="${bg1}" opacity="0.55"/>`;
    } else if (shape === 'vessel') {
      motif = `<rect x="122" y="78" width="76" height="88" rx="18" fill="${accent}" opacity="0.9"/><rect x="138" y="64" width="44" height="14" rx="6" fill="${accent}"/>`;
    } else if (shape === 'lamp') {
      motif = `<path d="M112 132 Q160 66 208 132 Z" fill="${accent}"/><rect x="155" y="132" width="10" height="38" fill="${accent}" opacity="0.8"/><rect x="132" y="168" width="56" height="8" rx="4" fill="${accent}"/>`;
    } else {
      motif = `<rect x="110" y="78" width="100" height="84" rx="16" fill="${accent}" opacity="0.86"/><circle cx="144" cy="120" r="14" fill="${bg1}" opacity="0.5"/><circle cx="180" cy="120" r="14" fill="${bg1}" opacity="0.5"/>`;
    }
    const safeLabel = String(label || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">`
      + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>`
      + `<rect width="320" height="240" fill="url(#g)"/>${motif}`
      + `<text x="160" y="208" text-anchor="middle" fill="${accent}" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-size="16" font-weight="600">${safeLabel}</text></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  const PRESET_GALLERY_POOL = [
    { label: '哑光曜石黑', url: artSvg('#1e293b', '#0f172a', '#e2e8f0', 'ring', 'Matte Obsidian') },
    { label: '拉丝香槟金', url: artSvg('#785a28', '#422f11', '#fde68a', 'arch', 'Brushed Gold') },
    { label: '极地冰川银', url: artSvg('#334155', '#1e293b', '#bae6fd', 'vessel', 'Glacier Silver') },
    { label: '胡桃原木色', url: artSvg('#5c3a21', '#3b2313', '#fed7aa', 'lamp', 'Walnut Edition') },
    { label: '雾凇苔藓绿', url: artSvg('#14532d', '#052e16', '#bbf7d0', 'vessel', 'Moss Ceramic') },
    { label: '暖砂亚麻白', url: artSvg('#e7e5e4', '#d6d3d1', '#44403c', 'arch', 'Warm Linen') },
  ];

  const ROLE_META = {
    owner: { label: '店长（全权限）', short: '店长', badge: 'success', perms: ['catalog', 'orders', 'marketing', 'finance', 'settings'] },
    catalog: { label: '商品运营', short: '商品运营', badge: 'info', perms: ['catalog', 'marketing'] },
    service: { label: '客服与发货专员', short: '客服发货', badge: 'info', perms: ['orders'] },
    finance: { label: '财务对账员（业务只读）', short: '财务对账', badge: 'warning', perms: ['finance'] },
  };

  const ORDER_STATUS = {
    unpaid: { label: '待付款', tone: 'warning', step: 1 },
    unshipped: { label: '待发货', tone: 'info', step: 2 },
    shipped: { label: '已发货', tone: 'info', step: 3 },
    completed: { label: '已完成', tone: 'success', step: 4 },
    closed: { label: '已关闭', tone: 'neutral', step: 1 },
  };

  const REFUND_STATUS = {
    pending: { label: '待商家审核', tone: 'warning' },
    returning: { label: '待退货验收', tone: 'info' },
    refunded: { label: '已退款完成', tone: 'success' },
    rejected: { label: '已拒绝申请', tone: 'neutral' },
  };

  const VIP_META = {
    member: { label: '普通会员', badge: 'neutral' },
    silver: { label: '银卡会员', badge: 'info' },
    gold: { label: '金卡会员', badge: 'warning' },
    black: { label: '黑金 VIP', badge: 'success' },
  };

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function downloadCsv(filename, headers, rows) {
    const sanitize = (v) => {
      const s = String(v ?? '');
      return /^(?:[\t\r\n]|[\s]*[=+\-@])/.test(s) ? "'" + s : s;
    };
    const cell = (v) => '"' + sanitize(v).replace(/"/g, '""') + '"';
    const lines = [headers.map(cell).join(','), ...rows.map((r) => r.map(cell).join(','))];
    const csv = '\uFEFF' + lines.join('\r\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      window.KilnUI?.toast.show({ type: 'success', title: `已导出 ${filename}（共 ${rows.length} 条记录）` });
      return true;
    } catch {
      return false;
    }
  }

  function shortTime() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `今天 ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function createSeedDB() {
    const p1Img1 = artSvg('#1e293b', '#0f172a', '#e2e8f0', 'ring', 'Aura Shower · Black');
    const p1Img2 = artSvg('#785a28', '#422f11', '#fde68a', 'ring', 'Aura Shower · Gold');
    const p2Img1 = artSvg('#e2e8f0', '#cbd5e1', '#1e293b', 'vessel', 'Nordic Mist Pro');
    const p3Img1 = artSvg('#3f3f46', '#18181b', '#d4d4d8', 'vessel', 'Kanso Titanium Kettle');
    const p4Img1 = artSvg('#5c3a21', '#3b2313', '#fde68a', 'lamp', 'Lumen MagLamp');
    const p5Img1 = artSvg('#27272a', '#09090b', '#fca5a5', 'box', 'Brev Dual Boiler');
    const p6Img1 = artSvg('#14532d', '#052e16', '#bbf7d0', 'vessel', 'Cedar & Amber Diffuser');
    const p7Img1 = artSvg('#1e3a8a', '#172554', '#93c5fd', 'box', 'ProDock TB5 Hub');
    const p8Img1 = artSvg('#065f46', '#022c22', '#a7f3d0', 'vessel', 'Uji Ceremonial Matcha');
    const p9Img1 = artSvg('#f5f5f4', '#e7e5e4', '#57534e', 'arch', 'Organic Sleep Sack');
    const p10Img1 = artSvg('#713f12', '#422006', '#fef08a', 'arch', 'Walnut & Brass Stand');

    return {
      seq: { product: 111, order: 15, refund: 906, customer: 109, tx: 5009, cat: 5 },
      session: {
        authenticated: true,
        staffId: 'STF-01',
        lastProductId: 'PRD-101',
        lastOrderId: 'SN2026121901',
      },
      settings: {
        storeName: '岚物生活商城',
        slogan: '器物有魂 · 现代家居与生活美学自营店',
        supportEmail: 'service@looma-store.example',
        supportPhone: '400-820-6690',
        currency: 'CNY',
        freeShippingThreshold: 199,
        defaultShippingFee: 15,
        returnAddress: '浙江省杭州市滨江区岚物电商智造园 B 栋 104 退货仓（赵敏 收）',
        maintenance: false,
        payments: {
          wechat: true,
          alipay: true,
          stripe: true,
          applepay: true,
          stripeKey: 'rk_live_98a7c601be42d091f3a2',
        },
        shippingRules: [
          { region: '江浙沪皖核心区', firstFee: '8', extraFee: '2' },
          { region: '京津冀 / 珠三角地区', firstFee: '12', extraFee: '4' },
          { region: '港澳台及海外跨境直发', firstFee: '48', extraFee: '18' },
        ],
        notifyOrderPaid: true,
        notifyOrderShipped: true,
        notifyLowStock: true,
        updatedAt: '今天 09:00',
      },
      promoBanner: {
        enabled: true,
        badge: '年末礼遇季',
        text: '全场满 ¥199 顺丰包邮 · 输入优惠码 WELCOME50 立减 ¥50，黑金会员享 88 折叠加礼遇',
        linkSlug: '/collections/winter-gift',
      },
      staff: [
        { id: 'STF-01', name: '林溪', email: 'linxi@looma-store.example', role: 'owner', active: true, lastLogin: '今天 09:10' },
        { id: 'STF-02', name: '苏航', email: 'suhang@looma-store.example', role: 'catalog', active: true, lastLogin: '今天 08:45' },
        { id: 'STF-03', name: '赵敏', email: 'zhaomin@looma-store.example', role: 'service', active: true, lastLogin: '今天 09:32' },
        { id: 'STF-04', name: '陈默', email: 'chenmo@looma-store.example', role: 'finance', active: true, lastLogin: '昨天 18:20' },
      ],
      categories: [
        { id: 'cat-bath', name: '智能厨卫', code: 'smart-bath', sort: 1, visible: true, desc: '恒温淋浴、感应洁具与浴室五金' },
        { id: 'cat-living', name: '家居美学', code: 'home-living', sort: 2, visible: true, desc: '桌面照明、空气护理与原木书房器物' },
        { id: 'cat-aroma', name: '香氛个护', code: 'aroma-care', sort: 3, visible: true, desc: '植物精油扩香、手工蜡烛与亲肤织物' },
        { id: 'cat-tea', name: '茶咖生活', code: 'tea-coffee', sort: 4, visible: true, desc: '意式咖啡设备、纯钛手冲壶与产地茶饮' },
      ],
      products: [
        {
          id: 'PRD-101',
          title: 'Aura 智能恒温暗装淋浴花洒套装',
          subtitle: '38℃ 精密陶瓷恒温阀芯 · 增压空气注入顶喷',
          sku: 'AURA-SHW-01',
          categoryId: 'cat-bath',
          price: 1280,
          comparePrice: 1599,
          cost: 620,
          stock: 46,
          sales: 318,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '镇店爆款,顺丰包邮,五年质保',
          slug: 'aura-thermostatic-shower',
          gallery: [
            { label: '哑光曜石黑', url: p1Img1 },
            { label: '拉丝香槟金', url: p1Img2 },
          ],
          variants: [
            { name: '哑光曜石黑 · 标准套装', sku: 'AURA-BLK-STD', price: 1280, stock: 34 },
            { name: '拉丝香槟金 · 礼盒套装', sku: 'AURA-GLD-PRO', price: 1560, stock: 12 },
          ],
          updatedAt: '今天 09:20',
        },
        {
          id: 'PRD-102',
          title: 'Nordic 极简无雾静音加湿器 Pro',
          subtitle: '22dB 睡眠级低噪 · 银离子抑菌水箱 4.5L',
          sku: 'NRD-HUM-02',
          categoryId: 'cat-living',
          price: 699,
          comparePrice: 899,
          cost: 310,
          stock: 5,
          sales: 462,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '冬季热销,库存预警,顺丰包邮',
          slug: 'nordic-mistless-humidifier',
          gallery: [{ label: '云母极简白', url: p2Img1 }],
          variants: [
            { name: '云母白 · 4.5L 抑菌版', sku: 'NRD-WHT-45', price: 699, stock: 5 },
          ],
          updatedAt: '今天 10:05',
        },
        {
          id: 'PRD-103',
          title: 'Kanso 手工锤纹纯钛细口手冲壶',
          subtitle: '99.8% 纯钛无涂层 · 天鹅颈精准控流 600ml',
          sku: 'KNS-TIT-03',
          categoryId: 'cat-tea',
          price: 880,
          comparePrice: 1080,
          cost: 390,
          stock: 28,
          sales: 215,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '匠人手作,礼盒装',
          slug: 'kanso-titanium-kettle',
          gallery: [{ label: '原色锤纹钛', url: p3Img1 }],
          variants: [
            { name: '600ml 胡桃木柄款', sku: 'KNS-600-WLN', price: 880, stock: 18 },
            { name: '600ml 黑檀木柄款', sku: 'KNS-600-EBN', price: 920, stock: 10 },
          ],
          updatedAt: '昨天 18:40',
        },
        {
          id: 'PRD-104',
          title: 'Lumen 悬浮磁吸无线充电阅读台灯',
          subtitle: 'Ra97 全光谱护眼 · 无极触控调光',
          sku: 'LMN-LMP-04',
          categoryId: 'cat-living',
          price: 520,
          comparePrice: 650,
          cost: 210,
          stock: 64,
          sales: 389,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '书房美学,新品首发',
          slug: 'lumen-magnetic-desk-lamp',
          gallery: [{ label: '北美黑胡桃', url: p4Img1 }],
          variants: [
            { name: '北美黑胡桃底座', sku: 'LMN-WLN-01', price: 520, stock: 40 },
            { name: '阳极深空灰底座', sku: 'LMN-GRY-02', price: 490, stock: 24 },
          ],
          updatedAt: '昨天 15:10',
        },
        {
          id: 'PRD-105',
          title: 'Brev 紧凑型双锅炉意式半自动咖啡机',
          subtitle: 'PID 独立双温控 · 58mm 商用冲煮头',
          sku: 'BRV-ESP-05',
          categoryId: 'cat-tea',
          price: 4680,
          comparePrice: 5280,
          cost: 2450,
          stock: 4,
          sales: 76,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '高客单,库存预警,含上门延保',
          slug: 'brev-dual-boiler-espresso',
          gallery: [{ label: '拉丝不锈钢黑', url: p5Img1 }],
          variants: [
            { name: '曜石黑商用标准版', sku: 'BRV-BLK-PRO', price: 4680, stock: 4 },
          ],
          updatedAt: '今天 08:50',
        },
        {
          id: 'PRD-106',
          title: '森屿 · 雪松琥珀天然火山石无火扩香礼盒',
          subtitle: '法国格拉斯进口精油 · 持续留香 90 天',
          sku: 'SEN-ARO-06',
          categoryId: 'cat-aroma',
          price: 268,
          comparePrice: 328,
          cost: 88,
          stock: 112,
          sales: 640,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '高复购,伴手礼首选',
          slug: 'cedar-amber-stone-diffuser',
          gallery: [{ label: '苔藓绿陶罐装', url: p6Img1 }],
          variants: [
            { name: '雪松琥珀 · 200ml 礼盒', sku: 'SEN-CED-200', price: 268, stock: 72 },
            { name: '雨后无花果 · 200ml 礼盒', sku: 'SEN-FIG-200', price: 268, stock: 40 },
          ],
          updatedAt: '3 天前',
        },
        {
          id: 'PRD-107',
          title: 'ProDock 雷电 5 全铝合金桌面扩展坞',
          subtitle: '140W PD 反向快充 · 双 8K 显示输出 · 2.5G 网口',
          sku: 'PDK-TB5-07',
          categoryId: 'cat-living',
          price: 1690,
          comparePrice: 1990,
          cost: 890,
          stock: 0,
          sales: 154,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '断货待补,数码极客',
          slug: 'prodock-thunderbolt-5-dock',
          gallery: [{ label: '深空蓝铝机身', url: p7Img1 }],
          variants: [
            { name: '国标 + 美规双电源版', sku: 'PDK-TB5-STD', price: 1690, stock: 0 },
          ],
          updatedAt: '昨天 20:15',
        },
        {
          id: 'PRD-108',
          title: '宇治山政小山园 · 一番茶冷藏抹茶双罐装',
          subtitle: '石臼慢磨 40g×2 · 氮气保鲜冷链直达',
          sku: 'UJI-MTC-08',
          categoryId: 'cat-tea',
          price: 360,
          comparePrice: 420,
          cost: 165,
          stock: 52,
          sales: 295,
          status: 'active',
          shippingType: 'template',
          return7d: false,
          tags: '冷链直发,食品不退换',
          slug: 'uji-ceremonial-matcha-duo',
          gallery: [{ label: '宇治青绿双罐礼盒', url: p8Img1 }],
          variants: [
            { name: '松风 + 小仓山 40g×2', sku: 'UJI-DUO-80', price: 360, stock: 52 },
          ],
          updatedAt: '2 天前',
        },
        {
          id: 'PRD-109',
          title: '云朵 A 类有机长绒棉四季恒温分腿睡袋',
          subtitle: 'GOTS 认证有机棉 · 双向防夹拉链',
          sku: 'CLD-SLP-09',
          categoryId: 'cat-aroma',
          price: 398,
          comparePrice: 498,
          cost: 145,
          stock: 39,
          sales: 182,
          status: 'active',
          shippingType: 'free',
          return7d: true,
          tags: '母婴严选,亲肤A类',
          slug: 'organic-cotton-sleep-sack',
          gallery: [{ label: '暖砂燕麦色', url: p9Img1 }],
          variants: [
            { name: 'M 码（身高 80-95cm）', sku: 'CLD-SLP-M', price: 398, stock: 21 },
            { name: 'L 码（身高 95-110cm）', sku: 'CLD-SLP-L', price: 398, stock: 18 },
          ],
          updatedAt: '4 天前',
        },
        {
          id: 'PRD-110',
          title: '实心黄铜书签与黑胡桃木桌面阅读架套装',
          subtitle: '五档倾角调节 · 手工植物木蜡油涂装',
          sku: 'WLN-STD-10',
          categoryId: 'cat-living',
          price: 298,
          comparePrice: 368,
          cost: 112,
          stock: 18,
          sales: 94,
          status: 'draft',
          shippingType: 'template',
          return7d: true,
          tags: '春季预售草稿,文创联名',
          slug: 'walnut-reading-stand-brass',
          gallery: [{ label: '黑胡桃配实心黄铜', url: p10Img1 }],
          variants: [
            { name: '阅读架 + 银杏叶黄铜书签', sku: 'WLN-STD-SET', price: 298, stock: 18 },
          ],
          updatedAt: '昨天 11:20',
        },
      ],
      stockLogs: [
        { id: 'STK-1', time: '今天 10:05', productId: 'PRD-102', productTitle: 'Nordic 极简无雾静音加湿器 Pro', type: '订单扣减', delta: -2, balance: 5, actor: '系统自动' },
        { id: 'STK-2', time: '今天 09:20', productId: 'PRD-101', productTitle: 'Aura 智能恒温暗装淋浴花洒套装', type: '采购入库', delta: 20, balance: 46, actor: '苏航' },
        { id: 'STK-3', time: '昨天 20:15', productId: 'PRD-107', productTitle: 'ProDock 雷电 5 全铝合金桌面扩展坞', type: '订单扣减', delta: -3, balance: 0, actor: '系统自动' },
        { id: 'STK-4', time: '昨天 16:30', productId: 'PRD-106', productTitle: '森屿 · 雪松琥珀天然火山石无火扩香礼盒', type: '退货回库', delta: 1, balance: 112, actor: '赵敏' },
      ],
      customers: [
        { id: 'CUS-101', name: '许知夏', phone: '138-1192-4088', email: 'zhixia.xu@example.com', tier: 'black', points: 4820, city: '上海市静安区', address: '上海市静安区南京西路 1266 号恒隆广场 28 楼', tags: '高复购,香氛控,企业礼品', note: '偏好顺丰派送，礼盒订单需附空白手写贺卡。', joinedAt: '2025-06-12', baseOrders: 8, baseSpent: 14680 },
        { id: 'CUS-102', name: '顾言', phone: '139-2840-7712', email: 'guyan.lab@example.com', tier: 'black', points: 6290, city: '深圳市南山区', address: '深圳市南山区粤海街道科技南十二路 18 号', tags: '咖啡发烧友,VIP黑金', note: '独立精品咖啡馆主理人，多次复购茶咖设备。', joinedAt: '2025-04-03', baseOrders: 6, baseSpent: 19200 },
        { id: 'CUS-103', name: '周野', phone: '136-5501-9234', email: 'zhouye.design@example.com', tier: 'gold', points: 2350, city: '杭州市西湖区', address: '杭州市西湖区留和路 139 号东信和创园 31 栋', tags: '家居设计师,软装集采', note: '经常采购台灯与卫浴五金用于样板间。', joinedAt: '2025-09-19', baseOrders: 4, baseSpent: 7840 },
        { id: 'CUS-104', name: '唐棠', phone: '186-0193-6650', email: 'tangtang@example.com', tier: 'gold', points: 1890, city: '北京市朝阳区', address: '北京市朝阳区酒仙桥路 4 号 798 艺术区 D 区', tags: '冬季保暖,老客推荐', note: '对包装洁净度要求较高。', joinedAt: '2025-11-02', baseOrders: 3, baseSpent: 5120 },
        { id: 'CUS-105', name: '沈括', phone: '135-8872-1094', email: 'shenkuo.dev@example.com', tier: 'silver', points: 1120, city: '苏州市工业园区', address: '苏州市工业园区诚品生活居所 1203 室', tags: '数码极客,桌面美学', note: '关注雷电 5 扩展坞补货通知。', joinedAt: '2026-02-14', baseOrders: 2, baseSpent: 3280 },
        { id: 'CUS-106', name: '宋佳宁', phone: '159-2108-3349', email: 'jianing.song@example.com', tier: 'silver', points: 960, city: '成都市锦江区', address: '成都市锦江区中纱帽街 8 号太古里东里', tags: '母婴严选,有机棉', note: '宝妈客户，偏好上午 10 点后派件。', joinedAt: '2026-05-20', baseOrders: 2, baseSpent: 1980 },
        { id: 'CUS-107', name: '陆川', phone: '137-6429-8810', email: 'luchuan@example.com', tier: 'member', points: 420, city: '广州市天河区', address: '广州市天河区天河路 383 号太古汇一座 15 楼', tags: '新客首单', note: '通过微信小程序领券下单。', joinedAt: '2026-11-28', baseOrders: 1, baseSpent: 699 },
        { id: 'CUS-108', name: '何夕', phone: '150-9931-4502', email: 'hexi.book@example.com', tier: 'member', points: 310, city: '南京市鼓楼区', address: '南京市鼓楼区广州路 173 号先锋书店旁文创楼', tags: '书房器物', note: '', joinedAt: '2026-12-10', baseOrders: 0, baseSpent: 0 },
      ],
      vipTiers: [
        { key: 'member', name: '普通会员', minSpend: 0, discount: 100, freeShip: false, pointsRate: '1.0x', perks: '注册即享积分抵现与生日月满减券' },
        { key: 'silver', name: '银卡会员', minSpend: 2000, discount: 98, freeShip: true, pointsRate: '1.2x', perks: '全场正价 98 折 + 无门槛顺丰包邮' },
        { key: 'gold', name: '金卡会员', minSpend: 6000, discount: 95, freeShip: true, pointsRate: '1.5x', perks: '全场正价 95 折 + 免费礼品包装 + 优先发货' },
        { key: 'black', name: '黑金 VIP', minSpend: 15000, discount: 88, freeShip: true, pointsRate: '2.0x', perks: '全场 88 折 + 1 对 1 专属管家 + 30 天无忧退换' },
      ],
      coupons: [
        { id: 'CPN-01', code: 'WELCOME50', title: '新客首单满 500 减 50', type: 'amount', value: 50, minSpend: 500, totalQuota: 500, claimed: 342, used: 186, active: true, expireAt: '2027-01-31' },
        { id: 'CPN-02', code: 'WINTER120', title: '冬季居家礼遇满 1200 减 120', type: 'amount', value: 120, minSpend: 1200, totalQuota: 300, claimed: 218, used: 129, active: true, expireAt: '2027-01-15' },
        { id: 'CPN-03', code: 'VIP88', title: '黑金会员专享 88 折券', type: 'percent', value: 88, minSpend: 800, totalQuota: 200, claimed: 94, used: 67, active: true, expireAt: '2027-03-31' },
        { id: 'CPN-04', code: 'TEA30', title: '茶咖器物专区满 300 减 30', type: 'amount', value: 30, minSpend: 300, totalQuota: 400, claimed: 175, used: 88, active: true, expireAt: '2027-02-28' },
        { id: 'CPN-05', code: 'FREESHIP', title: '全场无门槛免运费券', type: 'shipping', value: 15, minSpend: 0, totalQuota: 1000, claimed: 610, used: 405, active: true, expireAt: '2027-06-30' },
        { id: 'CPN-06', code: 'DOUBLE11', title: '双十一返场满 2000 减 300', type: 'amount', value: 300, minSpend: 2000, totalQuota: 150, claimed: 150, used: 142, active: false, expireAt: '2026-11-15' },
      ],
      orders: [
        {
          id: 'SN2026121901',
          customerId: 'CUS-101',
          buyerName: '许知夏',
          buyerPhone: '138-1192-4088',
          city: '上海市',
          address: '上海市静安区南京西路 1266 号恒隆广场 28 楼',
          channel: '微信小程序商城',
          payMethod: '微信支付',
          status: 'unshipped',
          items: [
            { productId: 'PRD-101', title: 'Aura 智能恒温暗装淋浴花洒套装', spec: '拉丝香槟金 · 礼盒套装', sku: 'AURA-GLD-PRO', price: 1560, qty: 1, thumb: p1Img2 },
            { productId: 'PRD-106', title: '森屿 · 雪松琥珀天然火山石无火扩香礼盒', spec: '雪松琥珀 · 200ml 礼盒', sku: 'SEN-CED-200', price: 268, qty: 2, thumb: p6Img1 },
          ],
          goodsAmount: 2096,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1976,
          buyerMemo: '麻烦附两张空白烫金贺卡，送客户用，谢谢！',
          sellerNote: 'VIP 黑金老客，仓库打包时记得放烫金贺卡。',
          courier: '',
          trackingNo: '',
          createdAt: '今天 10:28',
          paidAt: '今天 10:29',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '今天 10:29', level: 'success', title: '买家已完成微信支付（实付 ¥1,976.00）', desc: '已自动核销优惠码 WINTER120（立减 ¥120），订单进入待发货队列。' },
            { time: '今天 10:28', level: 'primary', title: '买家提交订单并锁定商品库存', desc: '共 2 款 3 件商品库存已预扣减。' },
          ],
        },
        {
          id: 'SN2026121902',
          customerId: 'CUS-103',
          buyerName: '周野',
          buyerPhone: '136-5501-9234',
          city: '杭州市',
          address: '杭州市西湖区留和路 139 号东信和创园 31 栋',
          channel: '品牌独立站 Web',
          payMethod: '支付宝',
          status: 'unshipped',
          items: [
            { productId: 'PRD-102', title: 'Nordic 极简无雾静音加湿器 Pro', spec: '云母白 · 4.5L 抑菌版', sku: 'NRD-WHT-45', price: 699, qty: 2, thumb: p2Img1 },
          ],
          goodsAmount: 1398,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1278,
          buyerMemo: '工作室急用，烦请今天下午顺丰发出。',
          sellerNote: '杭州同城顺丰次晨可达。',
          courier: '',
          trackingNo: '',
          createdAt: '今天 10:05',
          paidAt: '今天 10:05',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '今天 10:05', level: 'success', title: '买家通过支付宝完成付款（¥1,278.00）', desc: '触发加湿器库存低水位预警（剩余 5 台）。' },
          ],
        },
        {
          id: 'SN2026121903',
          customerId: 'CUS-102',
          buyerName: '顾言',
          buyerPhone: '139-2840-7712',
          city: '深圳市',
          address: '深圳市南山区粤海街道科技南十二路 18 号云端咖啡实验室',
          channel: '品牌独立站 Web',
          payMethod: 'Stripe 信用卡',
          status: 'unshipped',
          items: [
            { productId: 'PRD-105', title: 'Brev 紧凑型双锅炉意式半自动咖啡机', spec: '曜石黑商用标准版', sku: 'BRV-BLK-PRO', price: 4680, qty: 1, thumb: p5Img1 },
            { productId: 'PRD-103', title: 'Kanso 手工锤纹纯钛细口手冲壶', spec: '600ml 胡桃木柄款', sku: 'KNS-600-WLN', price: 880, qty: 1, thumb: p3Img1 },
          ],
          goodsAmount: 5560,
          discountAmount: 667,
          couponCode: 'VIP88',
          shippingFee: 0,
          paidAmount: 4893,
          buyerMemo: '咖啡机需要开增值税专用发票，税号已发客服。',
          sellerNote: '高值设备请打防倾倒木架并全额保价发顺丰或京东大件。',
          courier: '',
          trackingNo: '',
          createdAt: '今天 09:42',
          paidAt: '今天 09:43',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '今天 09:43', level: 'success', title: 'Stripe 信用卡预授权扣款成功（¥4,893.00）', desc: '黑金 VIP 88 折优惠券 VIP88 已抵扣 ¥667。' },
          ],
        },
        {
          id: 'SN2026121904',
          customerId: 'CUS-108',
          buyerName: '何夕',
          buyerPhone: '150-9931-4502',
          city: '南京市',
          address: '南京市鼓楼区广州路 173 号文创楼 302',
          channel: '微信小程序商城',
          payMethod: '微信支付',
          status: 'unpaid',
          items: [
            { productId: 'PRD-104', title: 'Lumen 悬浮磁吸无线充电阅读台灯', spec: '北美黑胡桃底座', sku: 'LMN-WLN-01', price: 520, qty: 2, thumb: p4Img1 },
          ],
          goodsAmount: 1040,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 990,
          buyerMemo: '正在和财务确认报销金额，稍后付款。',
          sellerNote: '客户咨询两盏能否再抹零优惠 ¥30，可在后台改价。',
          courier: '',
          trackingNo: '',
          createdAt: '今天 09:15',
          paidAt: '',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '今天 09:15', level: 'warning', title: '买家已拍下订单，等待付款（应付 ¥990.00）', desc: '30 分钟内未支付可提醒买家或由商家手工改价优惠。' },
          ],
        },
        {
          id: 'SN2026121805',
          customerId: 'CUS-104',
          buyerName: '唐棠',
          buyerPhone: '186-0193-6650',
          city: '北京市',
          address: '北京市朝阳区酒仙桥路 4 号 798 艺术区 D 区白昼空间',
          channel: 'iOS App 商城',
          payMethod: 'Apple Pay',
          status: 'shipped',
          items: [
            { productId: 'PRD-101', title: 'Aura 智能恒温暗装淋浴花洒套装', spec: '哑光曜石黑 · 标准套装', sku: 'AURA-BLK-STD', price: 1280, qty: 2, thumb: p1Img1 },
          ],
          goodsAmount: 2560,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 2440,
          buyerMemo: '',
          sellerNote: '已发顺丰航空特快。',
          courier: '顺丰速运',
          trackingNo: 'SF1689204418',
          createdAt: '昨天 16:10',
          paidAt: '昨天 16:11',
          shippedAt: '昨天 17:45',
          addressDiff: {
            before: '北京市朝阳区望京 SOHO T2 1105',
            after: '北京市朝阳区酒仙桥路 4 号 798 艺术区 D 区白昼空间（发货前买家申请改址）',
          },
          timeline: [
            { time: '今天 08:20', level: 'primary', title: '快件已到达【北京顺义集散中心】，正发往酒仙桥营业部', desc: '顺丰速运 SF1689204418 预计今日 15:00 前派送。' },
            { time: '昨天 17:45', level: 'success', title: '商家已发货 · 顺丰速运 SF1689204418', desc: '发货人：赵敏 · 包裹出库称重 9.2 kg。' },
            { time: '昨天 16:11', level: 'success', title: 'Apple Pay 支付成功（¥2,440.00）', desc: '订单付款核验通过。' },
          ],
        },
        {
          id: 'SN2026121806',
          customerId: 'CUS-105',
          buyerName: '沈括',
          buyerPhone: '135-8872-1094',
          city: '苏州市',
          address: '苏州市工业园区诚品生活居所 1203 室',
          channel: '品牌独立站 Web',
          payMethod: 'Stripe 信用卡',
          status: 'shipped',
          items: [
            { productId: 'PRD-107', title: 'ProDock 雷电 5 全铝合金桌面扩展坞', spec: '国标 + 美规双电源版', sku: 'PDK-TB5-STD', price: 1690, qty: 2, thumb: p7Img1 },
          ],
          goodsAmount: 3380,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 3330,
          buyerMemo: '',
          sellerNote: '最后 2 台现货发出后该 SKU 已售罄，需跟进工厂补货。',
          courier: '京东物流',
          trackingNo: 'JDVA88310294',
          createdAt: '昨天 19:50',
          paidAt: '昨天 19:52',
          shippedAt: '昨天 20:30',
          addressDiff: null,
          timeline: [
            { time: '今天 07:40', level: 'primary', title: '京东快递员【周师傅 138****2210】正在苏州园区派件中', desc: '运单号 JDVA88310294。' },
            { time: '昨天 20:30', level: 'success', title: '商家已发货 · 京东物流 JDVA88310294', desc: '防静电塑封完好出库。' },
          ],
        },
        {
          id: 'SN2026121807',
          customerId: 'CUS-106',
          buyerName: '宋佳宁',
          buyerPhone: '159-2108-3349',
          city: '成都市',
          address: '成都市锦江区中纱帽街 8 号太古里东里',
          channel: '微信小程序商城',
          payMethod: '微信支付',
          status: 'unshipped',
          items: [
            { productId: 'PRD-109', title: '云朵 A 类有机长绒棉四季恒温分腿睡袋', spec: 'M 码（身高 80-95cm）', sku: 'CLD-SLP-M', price: 398, qty: 2, thumb: p9Img1 },
          ],
          goodsAmount: 796,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 746,
          buyerMemo: '宝宝皮肤敏感，请发最新生产批次。',
          sellerNote: '质检合格证复印件随箱寄出。',
          courier: '',
          trackingNo: '',
          createdAt: '今天 08:35',
          paidAt: '今天 08:36',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '今天 08:36', level: 'success', title: '微信支付完成（¥746.00）', desc: '等待仓库拣货打单。' },
          ],
        },
        {
          id: 'SN2026121708',
          customerId: 'CUS-107',
          buyerName: '陆川',
          buyerPhone: '137-6429-8810',
          city: '广州市',
          address: '广州市天河区天河路 383 号太古汇一座 15 楼',
          channel: '微信小程序商城',
          payMethod: '微信支付',
          status: 'shipped',
          items: [
            { productId: 'PRD-108', title: '宇治山政小山园 · 一番茶冷藏抹茶双罐装', spec: '松风 + 小仓山 40g×2', sku: 'UJI-DUO-80', price: 360, qty: 2, thumb: p8Img1 },
          ],
          goodsAmount: 720,
          discountAmount: 30,
          couponCode: 'TEA30',
          shippingFee: 0,
          paidAmount: 690,
          buyerMemo: '',
          sellerNote: '顺丰冷链冰袋包装。',
          courier: '顺丰冷运',
          trackingNo: 'SF1689100329',
          createdAt: '2 天前 14:20',
          paidAt: '2 天前 14:21',
          shippedAt: '2 天前 16:00',
          addressDiff: null,
          timeline: [
            { time: '昨天 11:30', level: 'primary', title: '广州天河冷链站点派送途中（温控 4.8℃）', desc: '运单号 SF1689100329。' },
          ],
        },
        {
          id: 'SN2026121609',
          customerId: 'CUS-101',
          buyerName: '许知夏',
          buyerPhone: '138-1192-4088',
          city: '上海市',
          address: '上海市静安区南京西路 1266 号恒隆广场 28 楼',
          channel: '微信小程序商城',
          payMethod: '微信支付',
          status: 'completed',
          items: [
            { productId: 'PRD-106', title: '森屿 · 雪松琥珀天然火山石无火扩香礼盒', spec: '雨后无花果 · 200ml 礼盒', sku: 'SEN-FIG-200', price: 268, qty: 4, thumb: p6Img1 },
          ],
          goodsAmount: 1072,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 1022,
          buyerMemo: '',
          sellerNote: '已签收好评。',
          courier: '顺丰速运',
          trackingNo: 'SF1688721904',
          createdAt: '3 天前 11:00',
          paidAt: '3 天前 11:01',
          shippedAt: '3 天前 15:10',
          addressDiff: null,
          timeline: [
            { time: '昨天 10:15', level: 'success', title: '买家已确认收货，订单资金结算入账', desc: '交易圆满完成，累计发放 1,022 商城积分。' },
          ],
        },
        {
          id: 'SN2026121510',
          customerId: 'CUS-102',
          buyerName: '顾言',
          buyerPhone: '139-2840-7712',
          city: '深圳市',
          address: '深圳市南山区粤海街道科技南十二路 18 号',
          channel: '品牌独立站 Web',
          payMethod: '支付宝',
          status: 'completed',
          items: [
            { productId: 'PRD-103', title: 'Kanso 手工锤纹纯钛细口手冲壶', spec: '600ml 黑檀木柄款', sku: 'KNS-600-EBN', price: 920, qty: 2, thumb: p3Img1 },
          ],
          goodsAmount: 1840,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1720,
          buyerMemo: '',
          sellerNote: '',
          courier: '顺丰速运',
          trackingNo: 'SF1688500291',
          createdAt: '4 天前 15:30',
          paidAt: '4 天前 15:31',
          shippedAt: '4 天前 18:00',
          addressDiff: null,
          timeline: [
            { time: '2 天前 14:00', level: 'success', title: '客户前台签收并确认完成', desc: '运单 SF1688500291 已归档。' },
          ],
        },
        {
          id: 'SN2026121411',
          customerId: 'CUS-103',
          buyerName: '周野',
          buyerPhone: '136-5501-9234',
          city: '杭州市',
          address: '杭州市西湖区留和路 139 号东信和创园 31 栋',
          channel: '品牌独立站 Web',
          payMethod: '支付宝',
          status: 'completed',
          items: [
            { productId: 'PRD-104', title: 'Lumen 悬浮磁吸无线充电阅读台灯', spec: '阳极深空灰底座', sku: 'LMN-GRY-02', price: 490, qty: 3, thumb: p4Img1 },
          ],
          goodsAmount: 1470,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1350,
          buyerMemo: '',
          sellerNote: '',
          courier: '中通标快',
          trackingNo: 'ZT7829104432',
          createdAt: '5 天前 09:40',
          paidAt: '5 天前 09:42',
          shippedAt: '5 天前 13:20',
          addressDiff: null,
          timeline: [
            { time: '3 天前 16:40', level: 'success', title: '订单签收完成并完成结算', desc: '实付 ¥1,350.00 已转入可提现余额。' },
          ],
        },
        {
          id: 'SN2026121412',
          customerId: 'CUS-107',
          buyerName: '陆川',
          buyerPhone: '137-6429-8810',
          city: '广州市',
          address: '广州市天河区太古汇一座 15 楼',
          channel: '微信小程序商城',
          payMethod: '微信支付',
          status: 'closed',
          items: [
            { productId: 'PRD-106', title: '森屿 · 雪松琥珀天然火山石无火扩香礼盒', spec: '雪松琥珀 · 200ml 礼盒', sku: 'SEN-CED-200', price: 268, qty: 1, thumb: p6Img1 },
          ],
          goodsAmount: 268,
          discountAmount: 0,
          couponCode: '',
          shippingFee: 0,
          paidAmount: 268,
          buyerMemo: '选错香型了，重拍无花果味。',
          sellerNote: '买家未拆封申请仅退款，已原路退回并关闭原单。',
          courier: '',
          trackingNo: '',
          createdAt: '5 天前 10:10',
          paidAt: '5 天前 10:11',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '5 天前 10:25', level: 'warning', title: '全额退款完成（¥268.00），交易关闭', desc: '库存 +1 已自动回滚至商品库。' },
          ],
        },
      ],
      refunds: [
        {
          id: 'RFD-901',
          orderId: 'SN2026121805',
          customerId: 'CUS-104',
          buyerName: '唐棠',
          productId: 'PRD-101',
          productTitle: 'Aura 智能恒温暗装淋浴花洒套装',
          spec: '哑光曜石黑 · 标准套装',
          qty: 1,
          type: '退货退款',
          amount: 1220,
          reason: '家里主卫水电改造改为明装管路，其中一套暗装花洒无法安装，申请退回 1 套（未拆封）。',
          status: 'pending',
          rejectReason: '',
          createdAt: '今天 09:50',
          handledAt: '',
        },
        {
          id: 'RFD-902',
          orderId: 'SN2026121901',
          customerId: 'CUS-101',
          buyerName: '许知夏',
          productId: 'PRD-106',
          productTitle: '森屿 · 雪松琥珀天然火山石无火扩香礼盒',
          spec: '雪松琥珀 · 200ml 礼盒',
          qty: 1,
          type: '仅退款',
          amount: 268,
          reason: '还没发货，朋友临时改送茶叶礼盒了，麻烦帮我退掉其中 1 盒扩香，花洒和另 1 盒正常发。',
          status: 'pending',
          rejectReason: '',
          createdAt: '今天 10:36',
          handledAt: '',
        },
        {
          id: 'RFD-903',
          orderId: 'SN2026121411',
          customerId: 'CUS-103',
          buyerName: '周野',
          productId: 'PRD-104',
          productTitle: 'Lumen 悬浮磁吸无线充电阅读台灯',
          spec: '阳极深空灰底座',
          qty: 1,
          type: '退货退款',
          amount: 450,
          reason: '样板间多买了一盏深空灰，顺丰寄回单号 SF1680099123，请收货验收后退款。',
          status: 'returning',
          rejectReason: '',
          createdAt: '昨天 14:15',
          handledAt: '',
        },
        {
          id: 'RFD-904',
          orderId: 'SN2026121412',
          customerId: 'CUS-107',
          buyerName: '陆川',
          productId: 'PRD-106',
          productTitle: '森屿 · 雪松琥珀天然火山石无火扩香礼盒',
          spec: '雪松琥珀 · 200ml 礼盒',
          qty: 1,
          type: '仅退款',
          amount: 268,
          reason: '拍错香型重拍。',
          status: 'refunded',
          rejectReason: '',
          createdAt: '5 天前 10:20',
          handledAt: '5 天前 10:25',
        },
        {
          id: 'RFD-905',
          orderId: 'SN2026121708',
          customerId: 'CUS-107',
          buyerName: '陆川',
          productId: 'PRD-108',
          productTitle: '宇治山政小山园 · 一番茶冷藏抹茶双罐装',
          spec: '松风 + 小仓山 40g×2',
          qty: 1,
          type: '仅退款',
          amount: 345,
          reason: '不想要了申请无理由退。',
          status: 'rejected',
          rejectReason: '冷藏生鲜茶品已冷链发出且商品页明示不支持无理由退换，如有破损请补传照片。',
          createdAt: '昨天 12:00',
          handledAt: '昨天 12:35',
        },
      ],
      transactions: [
        { id: 'TRX-5008', time: '今天 10:29', type: 'income', channel: '微信支付', orderId: 'SN2026121901', title: '商品销售入账 · 许知夏（Aura 花洒等 3 件）', amount: 1976 },
        { id: 'TRX-5007', time: '今天 10:05', type: 'income', channel: '支付宝', orderId: 'SN2026121902', title: '商品销售入账 · 周野（Nordic 加湿器 ×2）', amount: 1278 },
        { id: 'TRX-5006', time: '今天 09:43', type: 'income', channel: 'Stripe 信用卡', orderId: 'SN2026121903', title: '商品销售入账 · 顾言（Brev 双锅炉咖啡机等）', amount: 4893 },
        { id: 'TRX-5005', time: '今天 08:36', type: 'income', channel: '微信支付', orderId: 'SN2026121807', title: '商品销售入账 · 宋佳宁（有机棉恒温睡袋 ×2）', amount: 746 },
        { id: 'TRX-5004', time: '昨天 19:52', type: 'income', channel: 'Stripe 信用卡', orderId: 'SN2026121806', title: '商品销售入账 · 沈括（ProDock 雷电 5 扩展坞 ×2）', amount: 3330 },
        { id: 'TRX-5003', time: '昨天 16:11', type: 'income', channel: 'Apple Pay', orderId: 'SN2026121805', title: '商品销售入账 · 唐棠（Aura 恒温花洒 ×2）', amount: 2440 },
        { id: 'TRX-5002B', time: '2 天前 14:21', type: 'income', channel: '微信支付', orderId: 'SN2026121708', title: '商品销售入账 · 陆川（一番茶冷藏抹茶双罐装 ×2）', amount: 690 },
        { id: 'TRX-5002', time: '3 天前 18:00', type: 'withdraw', channel: '招商银行企业户 (8821)', orderId: '', title: '商家账户余额提现结算（批次 #WD-20261216）', amount: -5000 },
        { id: 'TRX-5001', time: '3 天前 11:01', type: 'income', channel: '微信支付', orderId: 'SN2026121609', title: '商品销售入账 · 许知夏（森屿扩香礼盒 ×4）', amount: 1022 },
        { id: 'TRX-5000', time: '4 天前 15:31', type: 'income', channel: '支付宝', orderId: 'SN2026121510', title: '商品销售入账 · 顾言（Kanso 纯钛手冲壶 ×2）', amount: 1720 },
        { id: 'TRX-4999A', time: '5 天前 10:11', type: 'income', channel: '微信支付', orderId: 'SN2026121412', title: '商品销售入账 · 陆川（森屿扩香礼盒 ×1）', amount: 268 },
        { id: 'TRX-4999', time: '5 天前 10:25', type: 'refund', channel: '微信支付原路退回', orderId: 'SN2026121412', title: '售后退款支出 · 售后单 #RFD-904（陆川）', amount: -268 },
        { id: 'TRX-4998', time: '5 天前 09:42', type: 'income', channel: '支付宝', orderId: 'SN2026121411', title: '商品销售入账 · 周野（Lumen 阅读台灯 ×3）', amount: 1350 },
      ],
    };
  }

  function loadDB() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedDB();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
        const seeded = createSeedDB();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      return parsed;
    } catch {
      return createSeedDB();
    }
  }

  let db = loadDB();

  function emit(reason) {
    window.dispatchEvent(new CustomEvent('storedb:change', { detail: { reason, db } }));
  }

  function persistOnly() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore storage quota errors
    }
  }

  function save(reason = 'update') {
    persistOnly();
    emit(reason);
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      db = loadDB();
      emit('storage');
    }
  });

  function currentStaff() {
    return db.staff.find((s) => s.id === db.session.staffId) || db.staff[0];
  }

  function requirePerm(domain) {
    if (!db.session.authenticated) {
      window.KilnUI?.toast.show({
        type: 'warning',
        title: '店员会话未登录',
        message: '请先前往登录页输入验证码 2468 登录商城后台。',
        action: { label: '去登录', onClick: () => { window.location.href = 'entry-states.html#login'; } },
      });
      return false;
    }
    const staff = currentStaff();
    const role = ROLE_META[staff.role] || ROLE_META.owner;
    if (domain && !role.perms.includes(domain)) {
      const domainNames = { catalog: '商品与库存写入', orders: '订单发货与售后处理', marketing: '营销优惠券管理', finance: '资金提现审批', settings: '店铺核心设置与员工管理' };
      window.KilnUI?.toast.show({
        type: 'error',
        title: '角色权限受限（HTTP 403）',
        message: `当前登录身份为「${staff.name} · ${role.short}」，无「${domainNames[domain] || domain}」权限。`,
        action: { label: '切回店长', onClick: () => { switchStaff('STF-01'); } },
      });
      return false;
    }
    return true;
  }

  function computeDashboard(range = '30d') {
    const paidOrders = db.orders.filter((o) => o.status !== 'unpaid' && o.status !== 'closed');
    const unshipped = db.orders.filter((o) => o.status === 'unshipped');
    const shipped = db.orders.filter((o) => o.status === 'shipped');
    const unpaid = db.orders.filter((o) => o.status === 'unpaid');
    const completed = db.orders.filter((o) => o.status === 'completed');

    const basePaidGmv = paidOrders.reduce((s, o) => s + Number(o.paidAmount || 0), 0);
    const scale = range === 'today' ? 0.42 : (range === '7d' ? 0.78 : 1);
    const gmv = range === '30d' ? basePaidGmv : Math.round(basePaidGmv * scale);
    const orderCount = range === '30d' ? paidOrders.length : Math.max(1, Math.round(paidOrders.length * scale));
    const avgTicket = orderCount ? Math.round(gmv / orderCount) : 0;

    const pendingRefunds = db.refunds.filter((r) => r.status === 'pending' || r.status === 'returning');
    const activeProducts = db.products.filter((p) => p.status === 'active');
    const lowStockProducts = db.products.filter((p) => p.status === 'active' && p.stock <= 8);
    const soldOutProducts = db.products.filter((p) => p.stock <= 0);
    const activeCoupons = db.coupons.filter((c) => c.active);

    const grossIncome = db.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalRefunded = db.transactions.filter((t) => t.type === 'refund').reduce((s, t) => s + Math.abs(t.amount), 0);
    const totalWithdrawn = db.transactions.filter((t) => t.type === 'withdraw').reduce((s, t) => s + Math.abs(t.amount), 0);
    const pendingSettlement = [...unshipped, ...shipped].reduce((s, o) => s + Number(o.paidAmount || 0), 0);
    const availableBalance = Math.max(0, grossIncome - totalRefunded - totalWithdrawn - Math.round(pendingSettlement * 0.35));

    const categoryBreakdown = db.categories.map((cat) => {
      const prods = db.products.filter((p) => p.categoryId === cat.id);
      const stockSum = prods.reduce((s, p) => s + Number(p.stock || 0), 0);
      const rev = prods.reduce((s, p) => s + Number(p.price || 0) * Math.round(Number(p.sales || 0) * 0.12), 0);
      return { ...cat, productCount: prods.length, stockSum, rev };
    });
    const totalCatRev = categoryBreakdown.reduce((s, c) => s + c.rev, 0) || 1;
    categoryBreakdown.forEach((c) => { c.sharePct = Math.round((c.rev / totalCatRev) * 100); });

    const topProducts = [...db.products]
      .sort((a, b) => (b.sales * b.price) - (a.sales * a.price))
      .slice(0, 5);

    return {
      gmv,
      orderCount,
      avgTicket,
      unpaidCount: unpaid.length,
      unshippedCount: unshipped.length,
      shippedCount: shipped.length,
      completedCount: completed.length,
      pendingRefundCount: pendingRefunds.length,
      activeProductCount: activeProducts.length,
      lowStockCount: lowStockProducts.length,
      soldOutCount: soldOutProducts.length,
      activeCouponCount: activeCoupons.length,
      grossIncome,
      totalRefunded,
      totalWithdrawn,
      pendingSettlement,
      availableBalance,
      categoryBreakdown,
      topProducts,
    };
  }

  function findProduct(id) {
    if (id) {
      const hit = db.products.find((p) => p.id.toUpperCase() === String(id).toUpperCase());
      if (hit) return hit;
    }
    return db.products.find((p) => p.id === db.session.lastProductId) || db.products[0] || null;
  }

  function findOrder(id) {
    if (id) {
      const hit = db.orders.find((o) => o.id.toUpperCase() === String(id).toUpperCase());
      if (hit) return hit;
    }
    return db.orders.find((o) => o.id === db.session.lastOrderId) || db.orders[0] || null;
  }

  function saveProduct(payload) {
    if (!requirePerm('catalog')) return null;
    const staff = currentStaff();
    const variants = Array.isArray(payload.variants) && payload.variants.length
      ? payload.variants.map((v) => ({
          name: (v.name || '默认规格').trim(),
          sku: (v.sku || 'SKU-STD').trim(),
          price: Math.max(1, Number(v.price) || Number(payload.price) || 199),
          stock: Math.max(0, Number(v.stock) || 0),
        }))
      : [{ name: '标准规格', sku: payload.sku || 'SKU-01', price: Math.max(1, Number(payload.price) || 199), stock: Math.max(0, Number(payload.stock) || 20) }];

    const minPrice = Math.min(...variants.map((v) => v.price));
    const totalStock = variants.reduce((s, v) => s + v.stock, 0);
    const gallery = Array.isArray(payload.gallery) && payload.gallery.length
      ? payload.gallery
      : [PRESET_GALLERY_POOL[0]];

    let target = payload.id ? db.products.find((p) => p.id === payload.id) : null;
    if (target) {
      const prevStock = target.stock;
      Object.assign(target, {
        title: (payload.title || target.title).trim(),
        subtitle: (payload.subtitle ?? target.subtitle).trim(),
        sku: (payload.sku || variants[0].sku).trim(),
        categoryId: payload.categoryId || target.categoryId,
        price: minPrice,
        comparePrice: Math.max(minPrice, Number(payload.comparePrice) || minPrice),
        stock: totalStock,
        status: payload.status || target.status,
        shippingType: payload.shippingType || target.shippingType,
        return7d: payload.return7d !== undefined ? Boolean(payload.return7d) : target.return7d,
        tags: payload.tags !== undefined ? payload.tags : target.tags,
        slug: (payload.slug || target.slug).trim(),
        gallery,
        variants,
        updatedAt: shortTime(),
      });
      if (totalStock !== prevStock) {
        db.stockLogs.unshift({
          id: 'STK-' + Date.now(),
          time: shortTime(),
          productId: target.id,
          productTitle: target.title,
          type: '商品编辑调库',
          delta: totalStock - prevStock,
          balance: totalStock,
          actor: staff.name,
        });
      }
    } else {
      const newId = 'PRD-' + db.seq.product++;
      target = {
        id: newId,
        title: (payload.title || '新上架商城选品').trim(),
        subtitle: (payload.subtitle || '品质严选现货直发').trim(),
        sku: (payload.sku || variants[0].sku || newId).trim(),
        categoryId: payload.categoryId || db.categories[0].id,
        price: minPrice,
        comparePrice: Math.max(minPrice, Number(payload.comparePrice) || Math.round(minPrice * 1.2)),
        cost: Math.round(minPrice * 0.48),
        stock: totalStock,
        sales: 0,
        status: payload.status || 'active',
        shippingType: payload.shippingType || 'free',
        return7d: payload.return7d !== undefined ? Boolean(payload.return7d) : true,
        tags: payload.tags || '新品上架',
        slug: (payload.slug || newId.toLowerCase()).trim(),
        gallery,
        variants,
        updatedAt: shortTime(),
      };
      db.products.unshift(target);
      db.stockLogs.unshift({
        id: 'STK-' + Date.now(),
        time: shortTime(),
        productId: target.id,
        productTitle: target.title,
        type: '新品建档入库',
        delta: totalStock,
        balance: totalStock,
        actor: staff.name,
      });
    }
    db.session.lastProductId = target.id;
    save('product-saved');
    return target;
  }

  function toggleProductStatus(ids, nextStatus) {
    if (!requirePerm('catalog')) return 0;
    const set = new Set(ids);
    let count = 0;
    db.products.forEach((p) => {
      if (!set.has(p.id)) return;
      p.status = nextStatus;
      p.updatedAt = shortTime();
      count += 1;
    });
    if (count) save('product-status');
    return count;
  }

  function adjustProductStock(productId, delta, typeLabel = '采购补货入库', specName = '') {
    if (!typeLabel.includes('退货') && !typeLabel.includes('关闭回补') && !requirePerm('catalog')) return null;
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) return null;
    const num = Number(delta) || 0;
    if (!num) return prod;
    const targetVar = (specName && prod.variants.find((v) => v.name === specName || v.sku === specName)) || prod.variants[0];
    if (targetVar) {
      targetVar.stock = Math.max(0, targetVar.stock + num);
    }
    prod.stock = prod.variants.reduce((s, v) => s + v.stock, 0);
    prod.updatedAt = shortTime();
    db.stockLogs.unshift({
      id: 'STK-' + Date.now(),
      time: shortTime(),
      productId: prod.id,
      productTitle: prod.title,
      type: typeLabel,
      delta: num,
      balance: prod.stock,
      actor: currentStaff().name,
    });
    save('stock-adjusted');
    return prod;
  }

  function deleteProducts(ids) {
    if (!requirePerm('settings')) return 0;
    const set = new Set(ids);
    const before = db.products.length;
    db.products = db.products.filter((p) => !set.has(p.id));
    const removed = before - db.products.length;
    if (removed) save('products-deleted');
    return removed;
  }

  function saveCategory(payload) {
    if (!requirePerm('catalog')) return null;
    if (payload.id) {
      const cat = db.categories.find((c) => c.id === payload.id);
      if (!cat) return null;
      Object.assign(cat, {
        name: (payload.name || cat.name).trim(),
        code: (payload.code || cat.code).trim(),
        sort: Number(payload.sort) || cat.sort,
        visible: payload.visible !== undefined ? Boolean(payload.visible) : cat.visible,
        desc: (payload.desc ?? cat.desc).trim(),
      });
      save('category-saved');
      return cat;
    }
    const id = 'cat-' + db.seq.cat++;
    const created = {
      id,
      name: (payload.name || '新商品分类').trim(),
      code: (payload.code || id).trim(),
      sort: Number(payload.sort) || (db.categories.length + 1),
      visible: payload.visible !== undefined ? Boolean(payload.visible) : true,
      desc: (payload.desc || '商城自定义选品分类').trim(),
    };
    db.categories.push(created);
    save('category-created');
    return created;
  }

  function previewCoupon(code, goodsSubtotal, shippingFee) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, discount: 0, shippingDiscount: 0, msg: '' };
    const cpn = db.coupons.find((c) => c.code.toUpperCase() === clean);
    if (!cpn || !cpn.active) return { valid: false, discount: 0, shippingDiscount: 0, msg: '优惠码不存在或已停用' };
    const today = new Date().toISOString().slice(0, 10);
    if (cpn.expireAt && cpn.expireAt < today) {
      return { valid: false, discount: 0, shippingDiscount: 0, msg: `优惠码已于 ${cpn.expireAt} 过期` };
    }
    if (Number(cpn.used || 0) >= Number(cpn.totalQuota || 0)) {
      return { valid: false, discount: 0, shippingDiscount: 0, msg: '该优惠码核销名额已抢光' };
    }
    if (goodsSubtotal < cpn.minSpend) {
      return { valid: false, discount: 0, shippingDiscount: 0, msg: `未满最低消费门槛 ¥${cpn.minSpend}` };
    }
    if (cpn.type === 'shipping') {
      return { valid: true, coupon: cpn, discount: 0, shippingDiscount: shippingFee, msg: `已免除运费 ¥${shippingFee}` };
    }
    if (cpn.type === 'percent') {
      const cut = Math.round(goodsSubtotal * ((100 - cpn.value) / 100));
      return { valid: true, coupon: cpn, discount: cut, shippingDiscount: 0, msg: `已享 ${cpn.value / 10} 折立减 ¥${cut}` };
    }
    return { valid: true, coupon: cpn, discount: Math.min(goodsSubtotal, cpn.value), shippingDiscount: 0, msg: `已抵扣 ¥${cpn.value}` };
  }

  function createManualOrder(payload) {
    if (!requirePerm('orders')) return null;
    const prod = db.products.find((p) => p.id === payload.productId) || db.products[0];
    const cust = db.customers.find((c) => c.id === payload.customerId) || db.customers[0];
    if (!prod || !cust) return null;

    const qty = Math.max(1, Number(payload.qty) || 1);
    const vIdx = Math.max(0, Math.min((prod.variants?.length || 1) - 1, Number(payload.variantIndex) || 0));
    const variant = prod.variants[vIdx] || prod.variants[0] || { name: '标准规格', sku: prod.sku, price: prod.price, stock: prod.stock };
    if (variant.stock < qty) {
      window.KilnUI?.toast.show({
        type: 'error',
        title: '所选规格库存不足',
        message: `「${variant.name}」当前仅剩 ${variant.stock} 件，请调整数量或先补货。`,
      });
      return null;
    }
    const goodsAmount = variant.price * qty;
    const baseShip = goodsAmount >= db.settings.freeShippingThreshold || prod.shippingType === 'free'
      ? 0
      : db.settings.defaultShippingFee;
    const couponCheck = previewCoupon(payload.couponCode, goodsAmount, baseShip);
    const discountAmount = couponCheck.valid ? couponCheck.discount : 0;
    const shippingFee = couponCheck.valid ? Math.max(0, baseShip - couponCheck.shippingDiscount) : baseShip;
    const paidAmount = Math.max(1, goodsAmount - discountAmount + shippingFee);

    if (variant.stock > 0) {
      const deduct = Math.min(variant.stock, qty);
      variant.stock -= deduct;
      prod.stock = prod.variants.reduce((s, v) => s + v.stock, 0);
      db.stockLogs.unshift({
        id: 'STK-' + Date.now(),
        time: shortTime(),
        productId: prod.id,
        productTitle: prod.title,
        type: '下单扣减库存',
        delta: -deduct,
        balance: prod.stock,
        actor: currentStaff().name,
      });
    }
    prod.sales += qty;

    if (couponCheck.valid && couponCheck.coupon) {
      couponCheck.coupon.used += 1;
    }

    const seqStr = String(db.seq.order++).padStart(2, '0');
    const id = 'SN20261219' + seqStr;
    const isPaid = payload.paid !== false;
    const order = {
      id,
      customerId: cust.id,
      buyerName: cust.name,
      buyerPhone: cust.phone,
      city: cust.city,
      address: (payload.address || cust.address).trim(),
      channel: payload.channel || '商家后台代客下单',
      payMethod: payload.payMethod || '微信支付',
      status: isPaid ? 'unshipped' : 'unpaid',
      items: [{
        productId: prod.id,
        title: prod.title,
        spec: variant.name,
        sku: variant.sku,
        price: variant.price,
        qty,
        thumb: prod.gallery[0]?.url || PRESET_GALLERY_POOL[0].url,
      }],
      goodsAmount,
      discountAmount,
      couponCode: couponCheck.valid ? couponCheck.coupon.code : '',
      shippingFee,
      paidAmount,
      buyerMemo: (payload.buyerMemo || '').trim(),
      sellerNote: (payload.sellerNote || '后台手工创建订单').trim(),
      courier: '',
      trackingNo: '',
      createdAt: shortTime(),
      paidAt: isPaid ? shortTime() : '',
      shippedAt: '',
      addressDiff: null,
      timeline: [
        {
          time: shortTime(),
          level: isPaid ? 'success' : 'warning',
          title: isPaid ? `代客建单并收款成功（实付 ¥${paidAmount.toLocaleString()}）` : `代客建单成功，等待买家支付（应付 ¥${paidAmount.toLocaleString()}）`,
          desc: `商品：${prod.title} × ${qty}${couponCheck.valid ? ` · 已核销优惠码 ${couponCheck.coupon.code}` : ''}`,
        },
      ],
    };

    db.orders.unshift(order);
    db.session.lastOrderId = id;

    if (isPaid) {
      db.transactions.unshift({
        id: 'TRX-' + db.seq.tx++,
        time: shortTime(),
        type: 'income',
        channel: order.payMethod,
        orderId: id,
        title: `商品销售入账 · ${cust.name}（${prod.title} ×${qty}）`,
        amount: paidAmount,
      });
    }
    save('order-created');
    return order;
  }

  function shipOrder(orderId, courier, trackingNo) {
    if (!requirePerm('orders')) return null;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'unshipped') return null;
    const finalCourier = (courier || '顺丰速运').trim();
    const prefix = finalCourier.includes('京东') ? 'JDVA' : (finalCourier.includes('中通') ? 'ZT78' : 'SF1689');
    const finalTrack = (trackingNo || '').trim() || (prefix + Math.floor(100000 + Math.random() * 899999));

    order.status = 'shipped';
    order.courier = finalCourier;
    order.trackingNo = finalTrack;
    order.shippedAt = shortTime();
    order.timeline.unshift({
      time: shortTime(),
      level: 'success',
      title: `商家已发货 · ${finalCourier} ${finalTrack}`,
      desc: `发货操作人：${currentStaff().name} · 已向买家发送发货通知。`,
    });
    save('order-shipped');
    return order;
  }

  function batchShipUnshipped(ids, courier = '顺丰速运') {
    if (!requirePerm('orders')) return 0;
    let count = 0;
    ids.forEach((id) => {
      if (shipOrder(id, courier, '')) count += 1;
    });
    return count;
  }

  function markOrderCompleted(orderId) {
    if (!requirePerm('orders')) return false;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'shipped') return false;
    order.status = 'completed';
    order.timeline.unshift({
      time: shortTime(),
      level: 'success',
      title: '订单确认签收，交易完成并解冻结算资金',
      desc: `经办人：${currentStaff().name} · 积分已自动发放至买家账户。`,
    });
    save('order-completed');
    return true;
  }

  function adjustUnpaidOrderPrice(orderId, extraCut, note) {
    if (!requirePerm('orders')) return null;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'unpaid') return null;
    const cut = Math.max(0, Number(extraCut) || 0);
    const prevPaid = order.paidAmount;
    order.discountAmount = Math.min(order.goodsAmount - 1, cut);
    order.paidAmount = Math.max(1, order.goodsAmount - order.discountAmount + order.shippingFee);
    if (note) order.sellerNote = note.trim();
    order.timeline.unshift({
      time: shortTime(),
      level: 'primary',
      title: `${currentStaff().name} 调整了待付款订单金额（¥${prevPaid} → ¥${order.paidAmount}）`,
      desc: note || '商家后台手工改价优惠。',
    });
    save('order-repriced');
    return order;
  }

  function markUnpaidOrderPaid(orderId) {
    if (!requirePerm('orders')) return false;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'unpaid') return false;
    order.status = 'unshipped';
    order.paidAt = shortTime();
    order.timeline.unshift({
      time: shortTime(),
      level: 'success',
      title: `确认收到买家线下/扫码付款（¥${order.paidAmount.toLocaleString()}）`,
      desc: '订单已转入待发货队列。',
    });
    db.transactions.unshift({
      id: 'TRX-' + db.seq.tx++,
      time: shortTime(),
      type: 'income',
      channel: order.payMethod,
      orderId: order.id,
      title: `订单收款入账 · ${order.buyerName}（#${order.id}）`,
      amount: order.paidAmount,
    });
    save('order-paid');
    return true;
  }

  function updateOrderAddressAndNote(orderId, { buyerName, buyerPhone, address, sellerNote }) {
    if (!requirePerm('orders')) return null;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;
    if (address && address.trim() !== order.address) {
      order.addressDiff = {
        before: `${order.buyerName} ${order.buyerPhone} · ${order.address}`,
        after: `${(buyerName || order.buyerName).trim()} ${(buyerPhone || order.buyerPhone).trim()} · ${address.trim()}`,
      };
      order.address = address.trim();
    }
    if (buyerName) order.buyerName = buyerName.trim();
    if (buyerPhone) order.buyerPhone = buyerPhone.trim();
    if (typeof sellerNote === 'string') order.sellerNote = sellerNote.trim();
    order.timeline.unshift({
      time: shortTime(),
      level: 'primary',
      title: `${currentStaff().name} 更新了订单收货信息与商家备注`,
      desc: `${order.buyerName} · ${order.address}${order.sellerNote ? '（备注：' + order.sellerNote + '）' : ''}`,
    });
    save('order-address-updated');
    return order;
  }

  function closeOrder(orderId, reason = '超时未支付或买家取消') {
    if (!requirePerm('orders')) return false;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'unpaid') return false;
    order.status = 'closed';
    if (Array.isArray(order.items)) {
      order.items.forEach((it) => {
        if (it.productId && it.qty > 0) {
          const prod = adjustProductStock(it.productId, it.qty, `订单关闭回补 (#${order.id})`, it.sku || it.spec || '');
          if (prod) prod.sales = Math.max(0, Number(prod.sales || 0) - Number(it.qty || 0));
        }
      });
    }
    if (order.couponCode) {
      const cpn = db.coupons.find((c) => c.code === order.couponCode);
      if (cpn && cpn.used > 0) cpn.used -= 1;
    }
    order.timeline.unshift({
      time: shortTime(),
      level: 'warning',
      title: `订单已关闭：${reason}`,
      desc: `操作人：${currentStaff().name}`,
    });
    save('order-closed');
    return true;
  }

  function approveRefund(refundId, restock = true) {
    if (!requirePerm('orders')) return null;
    const rfd = db.refunds.find((r) => r.id === refundId);
    if (!rfd || (rfd.status !== 'pending' && rfd.status !== 'returning')) return null;
    const order = db.orders.find((o) => o.id === rfd.orderId);
    const alreadyRefunded = order
      ? db.refunds.filter((r) => r.orderId === order.id && r.status === 'refunded').reduce((s, r) => s + Math.abs(Number(r.amount || 0)), 0)
      : 0;
    if (order && alreadyRefunded + Math.abs(Number(rfd.amount || 0)) > Number(order.paidAmount || 0)) {
      window.KilnUI?.toast.show({
        type: 'error',
        title: '累计退款超过订单实付金额',
        message: `该订单实付 ¥${order.paidAmount.toLocaleString()}，已退 ¥${alreadyRefunded.toLocaleString()}，不可超额退款。`,
      });
      return null;
    }
    rfd.status = 'refunded';
    rfd.handledAt = shortTime();

    if (restock && rfd.productId) {
      adjustProductStock(rfd.productId, rfd.qty, `售后退货回库 (#${rfd.id})`, rfd.spec || '');
    }

    if (order) {
      order.timeline.unshift({
        time: shortTime(),
        level: 'warning',
        title: `售后单 #${rfd.id} 已同意退款（原路退回 ¥${rfd.amount.toLocaleString()}）`,
        desc: `${rfd.productTitle} × ${rfd.qty}${restock ? ' · 库存已自动回补' : ''}`,
      });
      if (alreadyRefunded + Math.abs(Number(rfd.amount || 0)) >= Number(order.paidAmount || 0)) {
        order.status = 'closed';
      }
    }

    db.transactions.unshift({
      id: 'TRX-' + db.seq.tx++,
      time: shortTime(),
      type: 'refund',
      channel: '原支付渠道退回',
      orderId: rfd.orderId,
      title: `售后退款支出 · 售后单 #${rfd.id}（${rfd.buyerName}）`,
      amount: -Math.abs(rfd.amount),
    });
    save('refund-approved');
    return rfd;
  }

  function rejectRefund(refundId, reason) {
    if (!requirePerm('orders')) return null;
    const rfd = db.refunds.find((r) => r.id === refundId);
    if (!rfd || (rfd.status !== 'pending' && rfd.status !== 'returning')) return null;
    rfd.status = 'rejected';
    rfd.rejectReason = (reason || '不符合无理由售后条件').trim();
    rfd.handledAt = shortTime();
    const order = db.orders.find((o) => o.id === rfd.orderId);
    if (order) {
      order.timeline.unshift({
        time: shortTime(),
        level: 'primary',
        title: `售后单 #${rfd.id} 已被驳回`,
        desc: `驳回原因：${rfd.rejectReason}`,
      });
    }
    save('refund-rejected');
    return rfd;
  }

  function createRefundFromOrder(orderId, { amount, type, reason }) {
    if (!requirePerm('orders')) return null;
    const order = findOrder(orderId);
    if (!order) return null;
    const firstItem = order.items[0];
    const rfd = {
      id: 'RFD-' + db.seq.refund++,
      orderId: order.id,
      customerId: order.customerId,
      buyerName: order.buyerName,
      productId: firstItem?.productId || '',
      productTitle: firstItem?.title || '订单商品',
      spec: firstItem?.spec || '默认规格',
      qty: firstItem?.qty || 1,
      type: type || '仅退款',
      amount: Math.min(order.paidAmount, Math.max(1, Number(amount) || order.paidAmount)),
      reason: (reason || '客服代客登记售后申请').trim(),
      status: 'pending',
      rejectReason: '',
      createdAt: shortTime(),
      handledAt: '',
    };
    db.refunds.unshift(rfd);
    order.timeline.unshift({
      time: shortTime(),
      level: 'warning',
      title: `已登记售后退款单 #${rfd.id}（申请金额 ¥${rfd.amount}）`,
      desc: rfd.reason,
    });
    save('refund-created');
    return rfd;
  }

  function getCustomersWithStats() {
    return db.customers.map((c) => {
      const orders = db.orders.filter((o) => o.customerId === c.id && o.status !== 'closed' && o.status !== 'unpaid');
      const liveSpent = orders.reduce((s, o) => s + Number(o.paidAmount || 0), 0);
      return {
        ...c,
        totalOrders: (c.baseOrders || 0) + orders.length,
        totalSpent: (c.baseSpent || 0) + liveSpent,
        recentOrders: db.orders.filter((o) => o.customerId === c.id),
      };
    });
  }

  function saveCustomer(payload) {
    const staff = currentStaff();
    const perms = ROLE_META[staff.role]?.perms || [];
    if (!db.session.authenticated || (!perms.includes('orders') && !perms.includes('marketing'))) {
      requirePerm('orders');
      return null;
    }
    if (payload.id) {
      const c = db.customers.find((x) => x.id === payload.id);
      if (!c) return null;
      Object.assign(c, {
        name: (payload.name || c.name).trim(),
        phone: (payload.phone || c.phone).trim(),
        email: (payload.email || c.email).trim(),
        tier: payload.tier || c.tier,
        points: Number(payload.points ?? c.points),
        tags: payload.tags !== undefined ? payload.tags : c.tags,
        address: (payload.address || c.address).trim(),
        note: payload.note !== undefined ? payload.note : c.note,
      });
      save('customer-updated');
      return c;
    }
    const id = 'CUS-' + db.seq.customer++;
    const created = {
      id,
      name: (payload.name || '新会员客户').trim(),
      phone: (payload.phone || '138-0000-0000').trim(),
      email: (payload.email || 'member@example.com').trim(),
      tier: payload.tier || 'member',
      points: Number(payload.points) || 100,
      city: (payload.city || '上海市').trim(),
      address: (payload.address || '上海市徐汇区淮海中路 999 号').trim(),
      tags: payload.tags || '门店登记',
      note: (payload.note || '').trim(),
      joinedAt: '2026-12-19',
      baseOrders: 0,
      baseSpent: 0,
    };
    db.customers.unshift(created);
    save('customer-created');
    return created;
  }

  function updateVipTier(tierKey, patch) {
    if (!requirePerm('marketing')) return null;
    const t = db.vipTiers.find((x) => x.key === tierKey);
    if (!t) return null;
    Object.assign(t, patch);
    save('vip-updated');
    return t;
  }

  function createCoupon(payload) {
    if (!requirePerm('marketing')) return null;
    const code = (payload.code || ('SALE' + Math.floor(10 + Math.random() * 89))).trim().toUpperCase();
    const created = {
      id: 'CPN-' + Date.now(),
      code,
      title: (payload.title || '限时专享优惠券').trim(),
      type: payload.type || 'amount',
      value: Math.max(1, Number(payload.value) || 50),
      minSpend: Math.max(0, Number(payload.minSpend) || 0),
      totalQuota: Math.max(10, Number(payload.totalQuota) || 200),
      claimed: 0,
      used: 0,
      active: true,
      expireAt: payload.expireAt || '2027-03-31',
    };
    db.coupons.unshift(created);
    save('coupon-created');
    return created;
  }

  function toggleCoupon(couponId) {
    if (!requirePerm('marketing')) return false;
    const c = db.coupons.find((x) => x.id === couponId);
    if (!c) return false;
    c.active = !c.active;
    save('coupon-toggled');
    return true;
  }

  function updatePromoBanner(patch) {
    if (!requirePerm('marketing')) return null;
    Object.assign(db.promoBanner, patch);
    save('banner-updated');
    return db.promoBanner;
  }

  function requestWithdrawal(amount, bankLabel) {
    if (!requirePerm('finance')) return null;
    const stats = computeDashboard('30d');
    const num = Math.round(Number(amount) || 0);
    if (num <= 0 || num > stats.availableBalance) return null;
    const tx = {
      id: 'TRX-' + db.seq.tx++,
      time: shortTime(),
      type: 'withdraw',
      channel: bankLabel || '招商银行企业户 (8821)',
      orderId: '',
      title: `商家余额提现申请（经办人：${currentStaff().name}）`,
      amount: -num,
    };
    db.transactions.unshift(tx);
    save('withdrawal');
    return tx;
  }

  function updateStoreSettings(patch) {
    if (!requirePerm('settings')) return null;
    Object.assign(db.settings, patch, { updatedAt: shortTime() });
    save('settings-saved');
    return db.settings;
  }

  function switchStaff(staffId) {
    const s = db.staff.find((x) => x.id === staffId);
    if (!s) return null;
    if (s.active === false) {
      window.KilnUI?.toast.show({ type: 'error', title: '该店员账号已停用，请先启用后再切换登录' });
      return null;
    }
    db.session.staffId = s.id;
    db.session.authenticated = true;
    s.lastLogin = shortTime();
    save('staff-switched');
    return s;
  }

  function addStaff({ name, email, role }) {
    if (!requirePerm('settings')) return null;
    const created = {
      id: 'STF-0' + (db.staff.length + 1),
      name: (name || '新店员').trim(),
      email: (email || 'staff@looma-store.example').trim(),
      role: ROLE_META[role] ? role : 'service',
      active: true,
      lastLogin: '尚未登录',
    };
    db.staff.push(created);
    save('staff-added');
    return created;
  }

  function login(staffId) {
    if (staffId) db.session.staffId = staffId;
    db.session.authenticated = true;
    const s = currentStaff();
    s.lastLogin = shortTime();
    save('login');
  }

  function logout() {
    db.session.authenticated = false;
    save('logout');
  }

  function setMaintenance(active) {
    if (!requirePerm('settings')) return false;
    db.settings.maintenance = Boolean(active);
    save('maintenance');
    return true;
  }

  function resetAll() {
    db = createSeedDB();
    save('reset-all');
    return db;
  }

  function duplicateProduct(productId) {
    if (!requirePerm('catalog')) return null;
    const src = findProduct(productId);
    if (!src) return null;
    return saveProduct({
      title: `${src.title}（副本）`,
      subtitle: src.subtitle,
      categoryId: src.categoryId,
      sku: `${src.sku}-COPY`,
      comparePrice: src.comparePrice,
      status: 'draft',
      shippingType: src.shippingType,
      return7d: src.return7d,
      tags: src.tags,
      slug: `${src.slug}-copy`,
      gallery: src.gallery.map((g) => ({ ...g })),
      variants: src.variants.map((v) => ({ ...v, sku: `${v.sku}-C` })),
    });
  }

  function deleteCategory(catId) {
    if (!requirePerm('catalog')) return false;
    const linked = db.products.filter((p) => p.categoryId === catId).length;
    if (linked > 0) {
      window.KilnUI?.toast.show({
        type: 'warning',
        title: '无法删除非空分类',
        message: `该分类下仍关联 ${linked} 款商品，请先转移商品类目后再删除。`,
      });
      return false;
    }
    const idx = db.categories.findIndex((c) => c.id === catId);
    if (idx < 0) return false;
    db.categories.splice(idx, 1);
    save('category-deleted');
    return true;
  }

  function updateOrderTracking(orderId, courier, trackingNo) {
    if (!requirePerm('orders')) return null;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;
    if (order.status === 'unshipped') return shipOrder(orderId, courier, trackingNo);
    const finalCourier = (courier || order.courier || '顺丰速运').trim();
    const finalTrack = (trackingNo || order.trackingNo || '').trim();
    if (!finalTrack) return null;
    const prev = `${order.courier} ${order.trackingNo}`.trim();
    order.courier = finalCourier;
    order.trackingNo = finalTrack;
    order.timeline.unshift({
      time: shortTime(),
      level: 'primary',
      title: `${currentStaff().name} 更正了包裹物流运单号`,
      desc: `原单号：${prev || '无'} → 新单号：${finalCourier} ${finalTrack}`,
    });
    save('order-tracking-updated');
    return order;
  }

  function saveCoupon(payload) {
    if (!requirePerm('marketing')) return null;
    if (payload.id) {
      const c = db.coupons.find((x) => x.id === payload.id);
      if (!c) return null;
      Object.assign(c, {
        title: (payload.title || c.title).trim(),
        code: (payload.code || c.code).trim().toUpperCase(),
        type: payload.type || c.type,
        value: payload.type === 'shipping' ? 15 : Math.max(1, Number(payload.value) || c.value),
        minSpend: Math.max(0, Number(payload.minSpend ?? c.minSpend)),
        totalQuota: Math.max(c.used, Number(payload.totalQuota) || c.totalQuota),
        expireAt: (payload.expireAt || c.expireAt).trim(),
      });
      save('coupon-updated');
      return c;
    }
    return createCoupon(payload);
  }

  function deleteCoupon(couponId) {
    if (!requirePerm('marketing')) return false;
    const idx = db.coupons.findIndex((c) => c.id === couponId);
    if (idx < 0) return false;
    db.coupons.splice(idx, 1);
    save('coupon-deleted');
    return true;
  }

  function toggleStaffActive(staffId) {
    if (!requirePerm('settings')) return false;
    const s = db.staff.find((x) => x.id === staffId);
    if (!s) return false;
    if (s.id === 'STF-01') {
      window.KilnUI?.toast.show({ type: 'warning', title: '主店长账号受系统保护，不可停用' });
      return false;
    }
    s.active = !s.active;
    if (!s.active && db.session.staffId === s.id) {
      db.session.staffId = 'STF-01';
    }
    save('staff-toggled');
    return true;
  }

  function mountRuntimeBanners() {
    const shell = document.querySelector('main.kiln-admin .kiln-shell');
    if (!shell) return;
    const isEntry = document.body.dataset.wpTemplate === 'entry';
    let host = document.getElementById('looma-runtime-banners');
    if (!host) {
      host = document.createElement('div');
      host.id = 'looma-runtime-banners';
      host.className = 'kiln-stack kiln-stack--sm';
      shell.prepend(host);
    }

    const html = [];
    if (!db.session.authenticated && !isEntry) {
      html.push(`
        <div class="kiln-notice kiln-notice--warning">
          <svg class="kiln-icon kiln-notice__icon" aria-hidden="true"><use href="../../dist/icons/kiln-ui.svg#lock"></use></svg>
          <div class="kiln-notice__content">
            <strong class="kiln-notice__title">当前处于「店员已退出登录」锁定状态</strong>
            <p class="kiln-notice__desc">前往登录页选择店员账号并输入口令 <code>2468</code> 即可恢复商城运营操作。</p>
          </div>
          <div class="kiln-notice__actions">
            <a class="kiln-btn kiln-btn--primary kiln-btn--sm" href="entry-states.html#login">前往店员登录</a>
          </div>
        </div>`);
    }

    if (db.settings.maintenance) {
      html.push(`
        <div class="kiln-notice kiln-notice--danger">
          <svg class="kiln-icon kiln-notice__icon" aria-hidden="true"><use href="../../dist/icons/kiln-ui.svg#store"></use></svg>
          <div class="kiln-notice__content">
            <strong class="kiln-notice__title">店铺当前处于「打烊维护模式」</strong>
            <p class="kiln-notice__desc">消费者前台已展示打烊公告并暂停新订单结算，后台仍可正常盘点商品与处理订单。</p>
          </div>
          <div class="kiln-notice__actions">
            <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-store-reopen>恢复正常营业</button>
          </div>
        </div>`);
    }

    const staff = currentStaff();
    if (db.session.authenticated && staff.role !== 'owner' && !isEntry) {
      const r = ROLE_META[staff.role];
      html.push(`
        <div class="kiln-notice kiln-notice--info kiln-notice--soft">
          <svg class="kiln-icon kiln-notice__icon" aria-hidden="true"><use href="../../dist/icons/kiln-ui.svg#user"></use></svg>
          <div class="kiln-notice__content">
            <strong class="kiln-notice__title">当前登录店员：${esc(staff.name)}（${esc(r.label)}）</strong>
            <p class="kiln-notice__desc">不同岗位仅开放职责内模块写入权限，越权操作将实时触发 403 权限保护。</p>
          </div>
          <div class="kiln-notice__actions">
            <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-store-owner>一键切回店长（全权限）</button>
          </div>
        </div>`);
    }

    host.innerHTML = html.join('');
    host.hidden = html.length === 0;
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-store-reopen]')) {
      setMaintenance(false);
      window.KilnUI?.toast.show({ type: 'success', title: '商城已恢复正常营业' });
    }
    if (e.target.closest('[data-store-owner]')) {
      switchStaff('STF-01');
      window.KilnUI?.toast.show({ type: 'success', title: '已切回店长（林溪）全权限账号' });
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    mountRuntimeBanners();
    window.addEventListener('storedb:change', mountRuntimeBanners);
  });

  window.StoreDB = {
    esc,
    downloadCsv,
    PRESET_GALLERY_POOL,
    ROLE_META,
    ORDER_STATUS,
    REFUND_STATUS,
    VIP_META,
    getState: () => db,
    currentStaff,
    requirePerm,
    computeDashboard,
    findProduct,
    findOrder,
    setLastProduct: (id) => {
      if (!id || db.session.lastProductId === id) return;
      db.session.lastProductId = id;
      persistOnly();
    },
    setLastOrder: (id) => {
      if (!id || db.session.lastOrderId === id) return;
      db.session.lastOrderId = id;
      persistOnly();
    },
    saveProduct,
    duplicateProduct,
    toggleProductStatus,
    adjustProductStock,
    deleteProducts,
    saveCategory,
    deleteCategory,
    previewCoupon,
    createManualOrder,
    shipOrder,
    updateOrderTracking,
    batchShipUnshipped,
    markOrderCompleted,
    adjustUnpaidOrderPrice,
    markUnpaidOrderPaid,
    updateOrderAddressAndNote,
    closeOrder,
    approveRefund,
    rejectRefund,
    createRefundFromOrder,
    getCustomersWithStats,
    saveCustomer,
    updateVipTier,
    createCoupon,
    saveCoupon,
    deleteCoupon,
    toggleCoupon,
    updatePromoBanner,
    requestWithdrawal,
    updateStoreSettings,
    switchStaff,
    addStaff,
    toggleStaffActive,
    login,
    logout,
    setMaintenance,
    resetAll,
  };
})();
