/* Looma Living Admin — Complete Simulated E-Commerce Database & Transactional Engine */
(() => {
  const STORAGE_KEY = 'kiln_looma_store_db_v7';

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
    { label: 'Matte Obsidian', url: artSvg('#1e293b', '#0f172a', '#e2e8f0', 'ring', 'Matte Obsidian') },
    { label: 'Brushed Gold', url: artSvg('#785a28', '#422f11', '#fde68a', 'arch', 'Brushed Gold') },
    { label: 'Glacier Silver', url: artSvg('#334155', '#1e293b', '#bae6fd', 'vessel', 'Glacier Silver') },
    { label: 'Walnut Edition', url: artSvg('#5c3a21', '#3b2313', '#fed7aa', 'lamp', 'Walnut Edition') },
    { label: 'Moss Ceramic', url: artSvg('#14532d', '#052e16', '#bbf7d0', 'vessel', 'Moss Ceramic') },
    { label: 'Warm Linen', url: artSvg('#e7e5e4', '#d6d3d1', '#44403c', 'arch', 'Warm Linen') },
  ];

  const ROLE_META = {
    owner: { label: 'Owner (Full Access)', short: 'Owner', badge: 'success', perms: ['catalog', 'orders', 'marketing', 'finance', 'settings'] },
    catalog: { label: 'Catalog Manager', short: 'Catalog', badge: 'info', perms: ['catalog', 'marketing'] },
    service: { label: 'Support & Fulfillment', short: 'Fulfillment', badge: 'info', perms: ['orders'] },
    finance: { label: 'Finance Auditor (Read-only)', short: 'Finance', badge: 'warning', perms: ['finance'] },
  };

  const ORDER_STATUS = {
    unpaid: { label: 'Pending Payment', tone: 'warning', step: 1 },
    unshipped: { label: 'To Ship', tone: 'info', step: 2 },
    shipped: { label: 'Shipped', tone: 'info', step: 3 },
    completed: { label: 'Completed', tone: 'success', step: 4 },
    closed: { label: 'Closed', tone: 'neutral', step: 1 },
  };

  const REFUND_STATUS = {
    pending: { label: 'Pending Review', tone: 'warning' },
    returning: { label: 'Awaiting Return', tone: 'info' },
    refunded: { label: 'Refunded', tone: 'success' },
    rejected: { label: 'Rejected', tone: 'neutral' },
  };

  const VIP_META = {
    member: { label: 'Member', badge: 'neutral' },
    silver: { label: 'Silver VIP', badge: 'info' },
    gold: { label: 'Gold VIP', badge: 'warning' },
    black: { label: 'Black VIP', badge: 'success' },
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
      window.KilnUI?.toast.show({ type: 'success', title: `Exported ${filename} (${rows.length} rows)` });
      return true;
    } catch {
      return false;
    }
  }

  function shortTime() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `Today ${p(d.getHours())}:${p(d.getMinutes())}`;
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
        storeName: 'Looma Living',
        slogan: 'Thoughtful objects for modern homes and everyday rituals',
        supportEmail: 'service@looma-store.example',
        supportPhone: '+1 (800) 555-0194',
        currency: 'USD',
        freeShippingThreshold: 199,
        defaultShippingFee: 15,
        returnAddress: 'Looma Fulfillment Hub, Bldg B-104, 480 Harbor Blvd, Portland, OR 97209 (Attn: Maya Zhao)',
        maintenance: false,
        payments: {
          wechat: true,
          alipay: true,
          stripe: true,
          applepay: true,
          stripeKey: 'rk_live_98a7c601be42d091f3a2',
        },
        shippingRules: [
          { region: 'US West Coast & Pacific NW', firstFee: '8', extraFee: '2' },
          { region: 'US East Coast & Midwest', firstFee: '12', extraFee: '4' },
          { region: 'Canada & International Express', firstFee: '48', extraFee: '18' },
        ],
        notifyOrderPaid: true,
        notifyOrderShipped: true,
        notifyLowStock: true,
        updatedAt: 'Today 09:00',
      },
      promoBanner: {
        enabled: true,
        badge: 'Winter Event',
        text: 'Free express shipping on orders over $199 · Use code WELCOME50 for $50 off · Black VIP members stack an extra 12% off',
        linkSlug: '/collections/winter-gift',
      },
      staff: [
        { id: 'STF-01', name: 'Hannah Lin', email: 'hannah@looma-store.example', role: 'owner', active: true, lastLogin: 'Today 09:10' },
        { id: 'STF-02', name: 'Owen Su', email: 'owen@looma-store.example', role: 'catalog', active: true, lastLogin: 'Today 08:45' },
        { id: 'STF-03', name: 'Maya Zhao', email: 'maya@looma-store.example', role: 'service', active: true, lastLogin: 'Today 09:32' },
        { id: 'STF-04', name: 'Daniel Chen', email: 'daniel@looma-store.example', role: 'finance', active: true, lastLogin: 'Yesterday 18:20' },
      ],
      categories: [
        { id: 'cat-bath', name: 'Smart Bath', code: 'smart-bath', sort: 1, visible: true, desc: 'Thermostatic showers, touchless fixtures, and bath hardware' },
        { id: 'cat-living', name: 'Home Living', code: 'home-living', sort: 2, visible: true, desc: 'Desk lighting, air care, and walnut study essentials' },
        { id: 'cat-aroma', name: 'Aroma & Care', code: 'aroma-care', sort: 3, visible: true, desc: 'Botanical diffusers, hand-poured candles, and organic textiles' },
        { id: 'cat-tea', name: 'Tea & Coffee', code: 'tea-coffee', sort: 4, visible: true, desc: 'Espresso machines, titanium kettles, and single-origin teas' },
      ],
      products: [
        {
          id: 'PRD-101',
          title: 'Aura Thermostatic Concealed Shower System',
          subtitle: '38°C precision ceramic valve · Air-infused rain head',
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
          tags: 'Bestseller,Free Express,5-Year Warranty',
          slug: 'aura-thermostatic-shower',
          gallery: [
            { label: 'Matte Obsidian', url: p1Img1 },
            { label: 'Brushed Gold', url: p1Img2 },
          ],
          variants: [
            { name: 'Matte Obsidian · Standard Set', sku: 'AURA-BLK-STD', price: 1280, stock: 34 },
            { name: 'Brushed Gold · Gift Edition', sku: 'AURA-GLD-PRO', price: 1560, stock: 12 },
          ],
          updatedAt: 'Today 09:20',
        },
        {
          id: 'PRD-102',
          title: 'Nordic Mistless Quiet Humidifier Pro',
          subtitle: '22dB sleep-grade silence · 4.5L silver-ion tank',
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
          tags: 'Winter Favorite,Low Stock,Free Express',
          slug: 'nordic-mistless-humidifier',
          gallery: [{ label: 'Cloud White', url: p2Img1 }],
          variants: [
            { name: 'Cloud White · 4.5L Tank', sku: 'NRD-WHT-45', price: 699, stock: 5 },
          ],
          updatedAt: 'Today 10:05',
        },
        {
          id: 'PRD-103',
          title: 'Kanso Hand-Hammered Titanium Gooseneck Kettle',
          subtitle: '99.8% uncoated titanium · Precision pour spout 600ml',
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
          tags: 'Artisan Made,Gift Box',
          slug: 'kanso-titanium-kettle',
          gallery: [{ label: 'Raw Hammered Titanium', url: p3Img1 }],
          variants: [
            { name: '600ml Walnut Handle', sku: 'KNS-600-WLN', price: 880, stock: 18 },
            { name: '600ml Ebony Handle', sku: 'KNS-600-EBN', price: 920, stock: 10 },
          ],
          updatedAt: 'Yesterday 18:40',
        },
        {
          id: 'PRD-104',
          title: 'Lumen Floating Magnetic Charging Desk Lamp',
          subtitle: 'Ra97 full-spectrum LED · Stepless touch dimmer',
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
          tags: 'Studio Lighting,New Arrival',
          slug: 'lumen-magnetic-desk-lamp',
          gallery: [{ label: 'American Black Walnut', url: p4Img1 }],
          variants: [
            { name: 'Walnut Base', sku: 'LMN-WLN-01', price: 520, stock: 40 },
            { name: 'Space Gray Base', sku: 'LMN-GRY-02', price: 490, stock: 24 },
          ],
          updatedAt: 'Yesterday 15:10',
        },
        {
          id: 'PRD-105',
          title: 'Brev Compact Dual-Boiler Espresso Machine',
          subtitle: 'Dual PID temperature control · 58mm commercial grouphead',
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
          tags: 'High Ticket,Low Stock,Extended Warranty',
          slug: 'brev-dual-boiler-espresso',
          gallery: [{ label: 'Brushed Obsidian Steel', url: p5Img1 }],
          variants: [
            { name: 'Obsidian Pro Standard', sku: 'BRV-BLK-PRO', price: 4680, stock: 4 },
          ],
          updatedAt: 'Today 08:50',
        },
        {
          id: 'PRD-106',
          title: 'Sylva Cedar & Amber Lava Stone Diffuser Set',
          subtitle: 'Grasse botanical oils · Up to 90 days continuous scent',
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
          tags: 'High Repeat,Gift Ready',
          slug: 'cedar-amber-stone-diffuser',
          gallery: [{ label: 'Moss Ceramic Vessel', url: p6Img1 }],
          variants: [
            { name: 'Cedar & Amber · 200ml Set', sku: 'SEN-CED-200', price: 268, stock: 72 },
            { name: 'Rain & Fig · 200ml Set', sku: 'SEN-FIG-200', price: 268, stock: 40 },
          ],
          updatedAt: '3 days ago',
        },
        {
          id: 'PRD-107',
          title: 'ProDock Thunderbolt 5 Aluminum Desk Hub',
          subtitle: '140W PD charging · Dual 8K display · 2.5G Ethernet',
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
          tags: 'Restock Needed,Tech Desk',
          slug: 'prodock-thunderbolt-5-dock',
          gallery: [{ label: 'Deep Slate Aluminum', url: p7Img1 }],
          variants: [
            { name: 'US + EU Dual Power Edition', sku: 'PDK-TB5-STD', price: 1690, stock: 0 },
          ],
          updatedAt: 'Yesterday 20:15',
        },
        {
          id: 'PRD-108',
          title: 'Uji Ceremonial First-Harvest Matcha Duo',
          subtitle: 'Stone-milled 40g x2 · Nitrogen-sealed cold chain delivery',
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
          tags: 'Cold Chain,Final Sale',
          slug: 'uji-ceremonial-matcha-duo',
          gallery: [{ label: 'Uji Green Twin Tin', url: p8Img1 }],
          variants: [
            { name: 'Matsukaze + Ogurayama 40g x2', sku: 'UJI-DUO-80', price: 360, stock: 52 },
          ],
          updatedAt: '2 days ago',
        },
        {
          id: 'PRD-109',
          title: 'Cloud Organic Cotton All-Season Sleep Sack',
          subtitle: 'GOTS-certified long-staple cotton · Two-way pinch-free zip',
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
          tags: 'Baby Care,Organic Cotton',
          slug: 'organic-cotton-sleep-sack',
          gallery: [{ label: 'Warm Oat Linen', url: p9Img1 }],
          variants: [
            { name: 'Size M (80-95 cm)', sku: 'CLD-SLP-M', price: 398, stock: 21 },
            { name: 'Size L (95-110 cm)', sku: 'CLD-SLP-L', price: 398, stock: 18 },
          ],
          updatedAt: '4 days ago',
        },
        {
          id: 'PRD-110',
          title: 'Solid Brass Bookmark & Walnut Reading Stand Set',
          subtitle: '5-angle adjustment · Hand-rubbed plant hardwax oil',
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
          tags: 'Spring Preview Draft,Collab',
          slug: 'walnut-reading-stand-brass',
          gallery: [{ label: 'Walnut & Solid Brass', url: p10Img1 }],
          variants: [
            { name: 'Reading Stand + Ginkgo Brass Mark', sku: 'WLN-STD-SET', price: 298, stock: 18 },
          ],
          updatedAt: 'Yesterday 11:20',
        },
      ],
      stockLogs: [
        { id: 'STK-1', time: 'Today 10:05', productId: 'PRD-102', productTitle: 'Nordic Mistless Quiet Humidifier Pro', type: 'Order Deduction', delta: -2, balance: 5, actor: 'System' },
        { id: 'STK-2', time: 'Today 09:20', productId: 'PRD-101', productTitle: 'Aura Thermostatic Concealed Shower System', type: 'Purchase Replenishment', delta: 20, balance: 46, actor: 'Owen Su' },
        { id: 'STK-3', time: 'Yesterday 20:15', productId: 'PRD-107', productTitle: 'ProDock Thunderbolt 5 Aluminum Desk Hub', type: 'Order Deduction', delta: -3, balance: 0, actor: 'System' },
        { id: 'STK-4', time: 'Yesterday 16:30', productId: 'PRD-106', productTitle: 'Sylva Cedar & Amber Lava Stone Diffuser Set', type: 'Return Restock', delta: 1, balance: 112, actor: 'Maya Zhao' },
      ],
      customers: [
        { id: 'CUS-101', name: 'Claire Xu', phone: '+1 212-555-0188', email: 'claire.xu@example.com', tier: 'black', points: 4820, city: 'New York, NY', address: '450 Mercer St, Suite 28, New York, NY 10012', tags: 'Repeat Buyer,Fragrance,Corporate Gifts', note: 'Prefers express delivery; include blank foil gift card for gift orders.', joinedAt: '2025-06-12', baseOrders: 8, baseSpent: 14680 },
        { id: 'CUS-102', name: 'Liam Gu', phone: '+1 415-555-0112', email: 'liam.gu@example.com', tier: 'black', points: 6290, city: 'San Francisco, CA', address: '188 Townsend St, Lab 4, San Francisco, CA 94107', tags: 'Espresso Enthusiast,Black VIP', note: 'Independent cafe founder; frequently orders coffee and tea gear.', joinedAt: '2025-04-03', baseOrders: 6, baseSpent: 19200 },
        { id: 'CUS-103', name: 'Noah Zhou', phone: '+1 206-555-0134', email: 'noah.zhou@example.com', tier: 'gold', points: 2350, city: 'Seattle, WA', address: '139 Alaskan Way, Studio 31, Seattle, WA 98104', tags: 'Interior Designer,Trade Buyer', note: 'Often sources lighting and bath hardware for model apartments.', joinedAt: '2025-09-19', baseOrders: 4, baseSpent: 7840 },
        { id: 'CUS-104', name: 'Tessa Tang', phone: '+1 310-555-0150', email: 'tessa.tang@example.com', tier: 'gold', points: 1890, city: 'Los Angeles, CA', address: '798 Abbot Kinney Blvd, Unit D, Venice, CA 90291', tags: 'Winter Home,Referral', note: 'Prefers minimalist outer packaging.', joinedAt: '2025-11-02', baseOrders: 3, baseSpent: 5120 },
        { id: 'CUS-105', name: 'Ethan Shen', phone: '+1 512-555-0194', email: 'ethan.shen@example.com', tier: 'silver', points: 1120, city: 'Austin, TX', address: '1203 Congress Ave, Apt 9B, Austin, TX 78701', tags: 'Tech Desk,Workspace', note: 'Waiting on Thunderbolt 5 dock restock notification.', joinedAt: '2026-02-14', baseOrders: 2, baseSpent: 3280 },
        { id: 'CUS-106', name: 'Grace Song', phone: '+1 312-555-0149', email: 'grace.song@example.com', tier: 'silver', points: 960, city: 'Chicago, IL', address: '842 N Michigan Ave, Fl 6, Chicago, IL 60611', tags: 'Baby Care,Organic Cotton', note: 'Prefers morning delivery after 10 AM.', joinedAt: '2026-05-20', baseOrders: 2, baseSpent: 1980 },
        { id: 'CUS-107', name: 'Lucas Lu', phone: '+1 617-555-0110', email: 'lucas.lu@example.com', tier: 'member', points: 420, city: 'Boston, MA', address: '383 Newbury St, Apt 15, Boston, MA 02115', tags: 'First Order', note: 'Joined via mobile app promo coupon.', joinedAt: '2026-11-28', baseOrders: 1, baseSpent: 699 },
        { id: 'CUS-108', name: 'Chloe He', phone: '+1 503-555-0102', email: 'chloe.he@example.com', tier: 'member', points: 310, city: 'Portland, OR', address: '173 NW 11th Ave, Ste 302, Portland, OR 97209', tags: 'Study Objects', note: '', joinedAt: '2026-12-10', baseOrders: 0, baseSpent: 0 },
      ],
      vipTiers: [
        { key: 'member', name: 'Member', minSpend: 0, discount: 100, freeShip: false, pointsRate: '1.0x', perks: 'Points redemption and birthday month coupon upon signup' },
        { key: 'silver', name: 'Silver VIP', minSpend: 2000, discount: 98, freeShip: true, pointsRate: '1.2x', perks: '2% off regular items + free express shipping on all orders' },
        { key: 'gold', name: 'Gold VIP', minSpend: 6000, discount: 95, freeShip: true, pointsRate: '1.5x', perks: '5% off regular items + complimentary gift wrap + priority fulfillment' },
        { key: 'black', name: 'Black VIP', minSpend: 15000, discount: 88, freeShip: true, pointsRate: '2.0x', perks: '12% off storewide + dedicated concierge + 30-day easy returns' },
      ],
      coupons: [
        { id: 'CPN-01', code: 'WELCOME50', title: '$50 off first order over $500', type: 'amount', value: 50, minSpend: 500, totalQuota: 500, claimed: 342, used: 186, active: true, expireAt: '2027-01-31' },
        { id: 'CPN-02', code: 'WINTER120', title: '$120 off winter orders over $1,200', type: 'amount', value: 120, minSpend: 1200, totalQuota: 300, claimed: 218, used: 129, active: true, expireAt: '2027-01-15' },
        { id: 'CPN-03', code: 'VIP88', title: 'Black VIP 12% off exclusive', type: 'percent', value: 88, minSpend: 800, totalQuota: 200, claimed: 94, used: 67, active: true, expireAt: '2027-03-31' },
        { id: 'CPN-04', code: 'TEA30', title: '$30 off Tea & Coffee over $300', type: 'amount', value: 30, minSpend: 300, totalQuota: 400, claimed: 175, used: 88, active: true, expireAt: '2027-02-28' },
        { id: 'CPN-05', code: 'FREESHIP', title: 'Free shipping with no minimum', type: 'shipping', value: 15, minSpend: 0, totalQuota: 1000, claimed: 610, used: 405, active: true, expireAt: '2027-06-30' },
        { id: 'CPN-06', code: 'DOUBLE11', title: 'Autumn encore $300 off $2,000+', type: 'amount', value: 300, minSpend: 2000, totalQuota: 150, claimed: 150, used: 142, active: false, expireAt: '2026-11-15' },
      ],
      orders: [
        {
          id: 'SN2026121901',
          customerId: 'CUS-101',
          buyerName: 'Claire Xu',
          buyerPhone: '+1 212-555-0188',
          city: 'New York, NY',
          address: '450 Mercer St, Suite 28, New York, NY 10012',
          channel: 'WeChat Mini Program',
          payMethod: 'WeChat Pay',
          status: 'unshipped',
          items: [
            { productId: 'PRD-101', title: 'Aura Thermostatic Concealed Shower System', spec: 'Brushed Gold · Gift Edition', sku: 'AURA-GLD-PRO', price: 1560, qty: 1, thumb: p1Img2 },
            { productId: 'PRD-106', title: 'Sylva Cedar & Amber Lava Stone Diffuser Set', spec: 'Cedar & Amber · 200ml Set', sku: 'SEN-CED-200', price: 268, qty: 2, thumb: p6Img1 },
          ],
          goodsAmount: 2096,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1976,
          buyerMemo: 'Please include two blank foil gift cards for client gifting. Thanks!',
          sellerNote: 'Black VIP repeat buyer. Include foil gift cards when packing.',
          courier: '',
          trackingNo: '',
          createdAt: 'Today 10:28',
          paidAt: 'Today 10:29',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: 'Today 10:29', level: 'success', title: 'Payment received via WeChat Pay ($1,976.00)', desc: 'Promo code WINTER120 applied (-$120). Order moved to To Ship queue.' },
            { time: 'Today 10:28', level: 'primary', title: 'Order placed and inventory reserved', desc: 'Reserved stock for 2 products (3 units total).' },
          ],
        },
        {
          id: 'SN2026121902',
          customerId: 'CUS-103',
          buyerName: 'Noah Zhou',
          buyerPhone: '+1 206-555-0134',
          city: 'Seattle, WA',
          address: '139 Alaskan Way, Studio 31, Seattle, WA 98104',
          channel: 'Web Storefront',
          payMethod: 'Alipay',
          status: 'unshipped',
          items: [
            { productId: 'PRD-102', title: 'Nordic Mistless Quiet Humidifier Pro', spec: 'Cloud White · 4.5L Tank', sku: 'NRD-WHT-45', price: 699, qty: 2, thumb: p2Img1 },
          ],
          goodsAmount: 1398,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1278,
          buyerMemo: 'Needed urgently for our studio shoot — please ship today via express.',
          sellerNote: 'Overnight regional express available.',
          courier: '',
          trackingNo: '',
          createdAt: 'Today 10:05',
          paidAt: 'Today 10:05',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: 'Today 10:05', level: 'success', title: 'Payment completed via Alipay ($1,278.00)', desc: 'Triggered low-stock alert for Humidifier Pro (5 units left).' },
          ],
        },
        {
          id: 'SN2026121903',
          customerId: 'CUS-102',
          buyerName: 'Liam Gu',
          buyerPhone: '+1 415-555-0112',
          city: 'San Francisco, CA',
          address: '188 Townsend St, Lab 4, San Francisco, CA 94107',
          channel: 'Web Storefront',
          payMethod: 'Stripe Card',
          status: 'unshipped',
          items: [
            { productId: 'PRD-105', title: 'Brev Compact Dual-Boiler Espresso Machine', spec: 'Obsidian Pro Standard', sku: 'BRV-BLK-PRO', price: 4680, qty: 1, thumb: p5Img1 },
            { productId: 'PRD-103', title: 'Kanso Hand-Hammered Titanium Gooseneck Kettle', spec: '600ml Walnut Handle', sku: 'KNS-600-WLN', price: 880, qty: 1, thumb: p3Img1 },
          ],
          goodsAmount: 5560,
          discountAmount: 667,
          couponCode: 'VIP88',
          shippingFee: 0,
          paidAmount: 4893,
          buyerMemo: 'Please send a business tax invoice; tax ID sent to support.',
          sellerNote: 'High-value espresso machine: pack in upright wood crate with full insurance.',
          courier: '',
          trackingNo: '',
          createdAt: 'Today 09:42',
          paidAt: 'Today 09:43',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: 'Today 09:43', level: 'success', title: 'Stripe Card payment captured ($4,893.00)', desc: 'Black VIP promo code VIP88 applied (-$667).' },
          ],
        },
        {
          id: 'SN2026121904',
          customerId: 'CUS-108',
          buyerName: 'Chloe He',
          buyerPhone: '+1 503-555-0102',
          city: 'Portland, OR',
          address: '173 NW 11th Ave, Ste 302, Portland, OR 97209',
          channel: 'WeChat Mini Program',
          payMethod: 'WeChat Pay',
          status: 'unpaid',
          items: [
            { productId: 'PRD-104', title: 'Lumen Floating Magnetic Charging Desk Lamp', spec: 'Walnut Base', sku: 'LMN-WLN-01', price: 520, qty: 2, thumb: p4Img1 },
          ],
          goodsAmount: 1040,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 990,
          buyerMemo: 'Confirming reimbursement limit with finance, will pay shortly.',
          sellerNote: 'Customer asked if we can round off $30 for ordering two lamps.',
          courier: '',
          trackingNo: '',
          createdAt: 'Today 09:15',
          paidAt: '',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: 'Today 09:15', level: 'warning', title: 'Order created, awaiting payment ($990.00 due)', desc: 'Send a reminder or apply a manual adjustment if needed within 30 minutes.' },
          ],
        },
        {
          id: 'SN2026121805',
          customerId: 'CUS-104',
          buyerName: 'Tessa Tang',
          buyerPhone: '+1 310-555-0150',
          city: 'Los Angeles, CA',
          address: '798 Abbot Kinney Blvd, Unit D, Venice, CA 90291',
          channel: 'iOS App Store',
          payMethod: 'Apple Pay',
          status: 'shipped',
          items: [
            { productId: 'PRD-101', title: 'Aura Thermostatic Concealed Shower System', spec: 'Matte Obsidian · Standard Set', sku: 'AURA-BLK-STD', price: 1280, qty: 2, thumb: p1Img1 },
          ],
          goodsAmount: 2560,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 2440,
          buyerMemo: '',
          sellerNote: 'Dispatched via SF Express air priority.',
          courier: 'SF Express',
          trackingNo: 'SF1689204418',
          createdAt: 'Yesterday 16:10',
          paidAt: 'Yesterday 16:11',
          shippedAt: 'Yesterday 17:45',
          addressDiff: {
            before: '412 Wilshire Blvd, Apt 1105, Santa Monica, CA 90401',
            after: '798 Abbot Kinney Blvd, Unit D, Venice, CA 90291 (updated before dispatch)',
          },
          timeline: [
            { time: 'Today 08:20', level: 'primary', title: 'Arrived at Los Angeles regional hub, in transit to local depot', desc: 'SF Express SF1689204418 estimated delivery today by 3:00 PM.' },
            { time: 'Yesterday 17:45', level: 'success', title: 'Shipped via SF Express SF1689204418', desc: 'Packed by Maya Zhao · Parcel weight 9.2 kg.' },
            { time: 'Yesterday 16:11', level: 'success', title: 'Apple Pay payment confirmed ($2,440.00)', desc: 'Payment verification passed.' },
          ],
        },
        {
          id: 'SN2026121806',
          customerId: 'CUS-105',
          buyerName: 'Ethan Shen',
          buyerPhone: '+1 512-555-0194',
          city: 'Austin, TX',
          address: '1203 Congress Ave, Apt 9B, Austin, TX 78701',
          channel: 'Web Storefront',
          payMethod: 'Stripe Card',
          status: 'shipped',
          items: [
            { productId: 'PRD-107', title: 'ProDock Thunderbolt 5 Aluminum Desk Hub', spec: 'US + EU Dual Power Edition', sku: 'PDK-TB5-STD', price: 1690, qty: 2, thumb: p7Img1 },
          ],
          goodsAmount: 3380,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 3330,
          buyerMemo: '',
          sellerNote: 'Last 2 units shipped; SKU is now out of stock pending factory restock.',
          courier: 'FedEx Express',
          trackingNo: 'FX88310294',
          createdAt: 'Yesterday 19:50',
          paidAt: 'Yesterday 19:52',
          shippedAt: 'Yesterday 20:30',
          addressDiff: null,
          timeline: [
            { time: 'Today 07:40', level: 'primary', title: 'Out for delivery in downtown Austin', desc: 'FedEx Express tracking FX88310294.' },
            { time: 'Yesterday 20:30', level: 'success', title: 'Shipped via FedEx Express FX88310294', desc: 'Anti-static seal checked before dispatch.' },
          ],
        },
        {
          id: 'SN2026121807',
          customerId: 'CUS-106',
          buyerName: 'Grace Song',
          buyerPhone: '+1 312-555-0149',
          city: 'Chicago, IL',
          address: '842 N Michigan Ave, Fl 6, Chicago, IL 60611',
          channel: 'WeChat Mini Program',
          payMethod: 'WeChat Pay',
          status: 'unshipped',
          items: [
            { productId: 'PRD-109', title: 'Cloud Organic Cotton All-Season Sleep Sack', spec: 'Size M (80-95 cm)', sku: 'CLD-SLP-M', price: 398, qty: 2, thumb: p9Img1 },
          ],
          goodsAmount: 796,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 746,
          buyerMemo: 'Baby has sensitive skin — please send the freshest production batch.',
          sellerNote: 'Include QC certificate copy inside the box.',
          courier: '',
          trackingNo: '',
          createdAt: 'Today 08:35',
          paidAt: 'Today 08:36',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: 'Today 08:36', level: 'success', title: 'WeChat Pay payment completed ($746.00)', desc: 'Awaiting warehouse pick and pack.' },
          ],
        },
        {
          id: 'SN2026121708',
          customerId: 'CUS-107',
          buyerName: 'Lucas Lu',
          buyerPhone: '+1 617-555-0110',
          city: 'Boston, MA',
          address: '383 Newbury St, Apt 15, Boston, MA 02115',
          channel: 'WeChat Mini Program',
          payMethod: 'WeChat Pay',
          status: 'shipped',
          items: [
            { productId: 'PRD-108', title: 'Uji Ceremonial First-Harvest Matcha Duo', spec: 'Matsukaze + Ogurayama 40g x2', sku: 'UJI-DUO-80', price: 360, qty: 2, thumb: p8Img1 },
          ],
          goodsAmount: 720,
          discountAmount: 30,
          couponCode: 'TEA30',
          shippingFee: 0,
          paidAmount: 690,
          buyerMemo: '',
          sellerNote: 'Packed with chilled gel packs.',
          courier: 'UPS Cold Chain',
          trackingNo: '1Z1689100329',
          createdAt: '2 days ago 14:20',
          paidAt: '2 days ago 14:21',
          shippedAt: '2 days ago 16:00',
          addressDiff: null,
          timeline: [
            { time: 'Yesterday 11:30', level: 'primary', title: 'In transit via Boston cold-chain facility (4.8°C)', desc: 'Tracking 1Z1689100329.' },
          ],
        },
        {
          id: 'SN2026121609',
          customerId: 'CUS-101',
          buyerName: 'Claire Xu',
          buyerPhone: '+1 212-555-0188',
          city: 'New York, NY',
          address: '450 Mercer St, Suite 28, New York, NY 10012',
          channel: 'WeChat Mini Program',
          payMethod: 'WeChat Pay',
          status: 'completed',
          items: [
            { productId: 'PRD-106', title: 'Sylva Cedar & Amber Lava Stone Diffuser Set', spec: 'Rain & Fig · 200ml Set', sku: 'SEN-FIG-200', price: 268, qty: 4, thumb: p6Img1 },
          ],
          goodsAmount: 1072,
          discountAmount: 50,
          couponCode: 'WELCOME50',
          shippingFee: 0,
          paidAmount: 1022,
          buyerMemo: '',
          sellerNote: 'Delivered with 5-star review.',
          courier: 'SF Express',
          trackingNo: 'SF1688721904',
          createdAt: '3 days ago 11:00',
          paidAt: '3 days ago 11:01',
          shippedAt: '3 days ago 15:10',
          addressDiff: null,
          timeline: [
            { time: 'Yesterday 10:15', level: 'success', title: 'Delivery confirmed and funds settled', desc: 'Order completed. Issued 1,022 loyalty points.' },
          ],
        },
        {
          id: 'SN2026121510',
          customerId: 'CUS-102',
          buyerName: 'Liam Gu',
          buyerPhone: '+1 415-555-0112',
          city: 'San Francisco, CA',
          address: '188 Townsend St, Lab 4, San Francisco, CA 94107',
          channel: 'Web Storefront',
          payMethod: 'Alipay',
          status: 'completed',
          items: [
            { productId: 'PRD-103', title: 'Kanso Hand-Hammered Titanium Gooseneck Kettle', spec: '600ml Ebony Handle', sku: 'KNS-600-EBN', price: 920, qty: 2, thumb: p3Img1 },
          ],
          goodsAmount: 1840,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1720,
          buyerMemo: '',
          sellerNote: '',
          courier: 'SF Express',
          trackingNo: 'SF1688500291',
          createdAt: '4 days ago 15:30',
          paidAt: '4 days ago 15:31',
          shippedAt: '4 days ago 18:00',
          addressDiff: null,
          timeline: [
            { time: '2 days ago 14:00', level: 'success', title: 'Signed at front desk and marked completed', desc: 'Tracking SF1688500291 archived.' },
          ],
        },
        {
          id: 'SN2026121411',
          customerId: 'CUS-103',
          buyerName: 'Noah Zhou',
          buyerPhone: '+1 206-555-0134',
          city: 'Seattle, WA',
          address: '139 Alaskan Way, Studio 31, Seattle, WA 98104',
          channel: 'Web Storefront',
          payMethod: 'Alipay',
          status: 'completed',
          items: [
            { productId: 'PRD-104', title: 'Lumen Floating Magnetic Charging Desk Lamp', spec: 'Space Gray Base', sku: 'LMN-GRY-02', price: 490, qty: 3, thumb: p4Img1 },
          ],
          goodsAmount: 1470,
          discountAmount: 120,
          couponCode: 'WINTER120',
          shippingFee: 0,
          paidAmount: 1350,
          buyerMemo: '',
          sellerNote: '',
          courier: 'UPS Ground',
          trackingNo: '1Z7829104432',
          createdAt: '5 days ago 09:40',
          paidAt: '5 days ago 09:42',
          shippedAt: '5 days ago 13:20',
          addressDiff: null,
          timeline: [
            { time: '3 days ago 16:40', level: 'success', title: 'Delivered and settled to balance', desc: 'Net amount $1,350.00 moved to available balance.' },
          ],
        },
        {
          id: 'SN2026121412',
          customerId: 'CUS-107',
          buyerName: 'Lucas Lu',
          buyerPhone: '+1 617-555-0110',
          city: 'Boston, MA',
          address: '383 Newbury St, Apt 15, Boston, MA 02115',
          channel: 'WeChat Mini Program',
          payMethod: 'WeChat Pay',
          status: 'closed',
          items: [
            { productId: 'PRD-106', title: 'Sylva Cedar & Amber Lava Stone Diffuser Set', spec: 'Cedar & Amber · 200ml Set', sku: 'SEN-CED-200', price: 268, qty: 1, thumb: p6Img1 },
          ],
          goodsAmount: 268,
          discountAmount: 0,
          couponCode: '',
          shippingFee: 0,
          paidAmount: 268,
          buyerMemo: 'Picked the wrong scent; reordering Rain & Fig.',
          sellerNote: 'Unopened refund-only request approved and original order closed.',
          courier: '',
          trackingNo: '',
          createdAt: '5 days ago 10:10',
          paidAt: '5 days ago 10:11',
          shippedAt: '',
          addressDiff: null,
          timeline: [
            { time: '5 days ago 10:25', level: 'warning', title: 'Full refund issued ($268.00), order closed', desc: 'Inventory (+1) automatically returned to stock.' },
          ],
        },
      ],
      refunds: [
        {
          id: 'RFD-901',
          orderId: 'SN2026121805',
          customerId: 'CUS-104',
          buyerName: 'Tessa Tang',
          productId: 'PRD-101',
          productTitle: 'Aura Thermostatic Concealed Shower System',
          spec: 'Matte Obsidian · Standard Set',
          qty: 1,
          type: 'Return & Refund',
          amount: 1220,
          reason: 'Bathroom remodel switched to exposed plumbing; returning 1 unopened concealed shower set.',
          status: 'pending',
          rejectReason: '',
          createdAt: 'Today 09:50',
          handledAt: '',
        },
        {
          id: 'RFD-902',
          orderId: 'SN2026121901',
          customerId: 'CUS-101',
          buyerName: 'Claire Xu',
          productId: 'PRD-106',
          productTitle: 'Sylva Cedar & Amber Lava Stone Diffuser Set',
          spec: 'Cedar & Amber · 200ml Set',
          qty: 1,
          type: 'Refund Only',
          amount: 268,
          reason: 'Not shipped yet — friend switched gift choice to tea. Please refund 1 diffuser and ship the rest.',
          status: 'pending',
          rejectReason: '',
          createdAt: 'Today 10:36',
          handledAt: '',
        },
        {
          id: 'RFD-903',
          orderId: 'SN2026121411',
          customerId: 'CUS-103',
          buyerName: 'Noah Zhou',
          productId: 'PRD-104',
          productTitle: 'Lumen Floating Magnetic Charging Desk Lamp',
          spec: 'Space Gray Base',
          qty: 1,
          type: 'Return & Refund',
          amount: 450,
          reason: 'Ordered one extra Space Gray lamp for the model room. Return tracking: SF1680099123.',
          status: 'returning',
          rejectReason: '',
          createdAt: 'Yesterday 14:15',
          handledAt: '',
        },
        {
          id: 'RFD-904',
          orderId: 'SN2026121412',
          customerId: 'CUS-107',
          buyerName: 'Lucas Lu',
          productId: 'PRD-106',
          productTitle: 'Sylva Cedar & Amber Lava Stone Diffuser Set',
          spec: 'Cedar & Amber · 200ml Set',
          qty: 1,
          type: 'Refund Only',
          amount: 268,
          reason: 'Selected wrong scent; reordering.',
          status: 'refunded',
          rejectReason: '',
          createdAt: '5 days ago 10:20',
          handledAt: '5 days ago 10:25',
        },
        {
          id: 'RFD-905',
          orderId: 'SN2026121708',
          customerId: 'CUS-107',
          buyerName: 'Lucas Lu',
          productId: 'PRD-108',
          productTitle: 'Uji Ceremonial First-Harvest Matcha Duo',
          spec: 'Matsukaze + Ogurayama 40g x2',
          qty: 1,
          type: 'Refund Only',
          amount: 345,
          reason: 'Changed mind and requesting a no-reason return.',
          status: 'rejected',
          rejectReason: 'Cold-chain perishable food is already in transit and marked final sale. Please share photos if damaged on arrival.',
          createdAt: 'Yesterday 12:00',
          handledAt: 'Yesterday 12:35',
        },
      ],
      transactions: [
        { id: 'TRX-5008', time: 'Today 10:29', type: 'income', channel: 'WeChat Pay', orderId: 'SN2026121901', title: 'Sale · Claire Xu (Aura Shower & 2 more)', amount: 1976 },
        { id: 'TRX-5007', time: 'Today 10:05', type: 'income', channel: 'Alipay', orderId: 'SN2026121902', title: 'Sale · Noah Zhou (Nordic Humidifier x2)', amount: 1278 },
        { id: 'TRX-5006', time: 'Today 09:43', type: 'income', channel: 'Stripe Card', orderId: 'SN2026121903', title: 'Sale · Liam Gu (Brev Espresso Machine & Kettle)', amount: 4893 },
        { id: 'TRX-5005', time: 'Today 08:36', type: 'income', channel: 'WeChat Pay', orderId: 'SN2026121807', title: 'Sale · Grace Song (Organic Sleep Sack x2)', amount: 746 },
        { id: 'TRX-5004', time: 'Yesterday 19:52', type: 'income', channel: 'Stripe Card', orderId: 'SN2026121806', title: 'Sale · Ethan Shen (ProDock TB5 Hub x2)', amount: 3330 },
        { id: 'TRX-5003', time: 'Yesterday 16:11', type: 'income', channel: 'Apple Pay', orderId: 'SN2026121805', title: 'Sale · Tessa Tang (Aura Shower System x2)', amount: 2440 },
        { id: 'TRX-5002B', time: '2 days ago 14:21', type: 'income', channel: 'WeChat Pay', orderId: 'SN2026121708', title: 'Sale · Lucas Lu (Uji Matcha Duo x2)', amount: 690 },
        { id: 'TRX-5002', time: '3 days ago 18:00', type: 'withdraw', channel: 'Mercury Checking (8821)', orderId: '', title: 'Merchant balance payout (#WD-20261216)', amount: -5000 },
        { id: 'TRX-5001', time: '3 days ago 11:01', type: 'income', channel: 'WeChat Pay', orderId: 'SN2026121609', title: 'Sale · Claire Xu (Sylva Diffuser Set x4)', amount: 1022 },
        { id: 'TRX-5000', time: '4 days ago 15:31', type: 'income', channel: 'Alipay', orderId: 'SN2026121510', title: 'Sale · Liam Gu (Kanso Titanium Kettle x2)', amount: 1720 },
        { id: 'TRX-4999A', time: '5 days ago 10:11', type: 'income', channel: 'WeChat Pay', orderId: 'SN2026121412', title: 'Sale · Lucas Lu (Sylva Diffuser Set x1)', amount: 268 },
        { id: 'TRX-4999', time: '5 days ago 10:25', type: 'refund', channel: 'WeChat Pay Refund', orderId: 'SN2026121412', title: 'Refund · #RFD-904 (Lucas Lu)', amount: -268 },
        { id: 'TRX-4998', time: '5 days ago 09:42', type: 'income', channel: 'Alipay', orderId: 'SN2026121411', title: 'Sale · Noah Zhou (Lumen Desk Lamp x3)', amount: 1350 },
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
        title: 'Staff session signed out',
        message: 'Go to the sign-in page and enter code 2468 to resume admin actions.',
        action: { label: 'Sign in', onClick: () => { window.location.href = 'entry-states.html#login'; } },
      });
      return false;
    }
    const staff = currentStaff();
    const role = ROLE_META[staff.role] || ROLE_META.owner;
    if (domain && !role.perms.includes(domain)) {
      const domainNames = {
        catalog: 'Catalog & Inventory Writes',
        orders: 'Order Fulfillment & Refunds',
        marketing: 'Promotions & Coupons',
        finance: 'Payout Approvals',
        settings: 'Store Settings & Staff',
      };
      window.KilnUI?.toast.show({
        type: 'error',
        title: 'Permission denied (HTTP 403)',
        message: `Signed in as "${staff.name} · ${role.short}", which lacks "${domainNames[domain] || domain}" access.`,
        action: { label: 'Switch to Owner', onClick: () => { switchStaff('STF-01'); } },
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
          name: (v.name || 'Default Variant').trim(),
          sku: (v.sku || 'SKU-STD').trim(),
          price: Math.max(1, Number(v.price) || Number(payload.price) || 199),
          stock: Math.max(0, Number(v.stock) || 0),
        }))
      : [{ name: 'Standard Variant', sku: payload.sku || 'SKU-01', price: Math.max(1, Number(payload.price) || 199), stock: Math.max(0, Number(payload.stock) || 20) }];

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
          type: 'Manual Edit Adjustment',
          delta: totalStock - prevStock,
          balance: totalStock,
          actor: staff.name,
        });
      }
    } else {
      const newId = 'PRD-' + db.seq.product++;
      target = {
        id: newId,
        title: (payload.title || 'New Store Product').trim(),
        subtitle: (payload.subtitle || 'Curated stock, ships direct').trim(),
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
        tags: payload.tags || 'New Arrival',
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
        type: 'Initial Stock Intake',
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

  function adjustProductStock(productId, delta, typeLabel = 'Purchase Replenishment', specName = '') {
    const lowerType = String(typeLabel || '').toLowerCase();
    if (!lowerType.includes('return') && !lowerType.includes('closed') && !requirePerm('catalog')) return null;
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
      name: (payload.name || 'New Category').trim(),
      code: (payload.code || id).trim(),
      sort: Number(payload.sort) || (db.categories.length + 1),
      visible: payload.visible !== undefined ? Boolean(payload.visible) : true,
      desc: (payload.desc || 'Custom storefront category').trim(),
    };
    db.categories.push(created);
    save('category-created');
    return created;
  }

  function previewCoupon(code, goodsSubtotal, shippingFee) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, discount: 0, shippingDiscount: 0, msg: '' };
    const cpn = db.coupons.find((c) => c.code.toUpperCase() === clean);
    if (!cpn || !cpn.active) return { valid: false, discount: 0, shippingDiscount: 0, msg: 'Promo code not found or inactive' };
    const today = new Date().toISOString().slice(0, 10);
    if (cpn.expireAt && cpn.expireAt < today) {
      return { valid: false, discount: 0, shippingDiscount: 0, msg: `Promo code expired on ${cpn.expireAt}` };
    }
    if (Number(cpn.used || 0) >= Number(cpn.totalQuota || 0)) {
      return { valid: false, discount: 0, shippingDiscount: 0, msg: 'Promo code usage limit reached' };
    }
    if (goodsSubtotal < cpn.minSpend) {
      return { valid: false, discount: 0, shippingDiscount: 0, msg: `Minimum spend of $${cpn.minSpend} not met` };
    }
    if (cpn.type === 'shipping') {
      return { valid: true, coupon: cpn, discount: 0, shippingDiscount: shippingFee, msg: `Free shipping applied (-$${shippingFee})` };
    }
    if (cpn.type === 'percent') {
      const cut = Math.round(goodsSubtotal * ((100 - cpn.value) / 100));
      return { valid: true, coupon: cpn, discount: cut, shippingDiscount: 0, msg: `Applied ${100 - cpn.value}% off (-$${cut})` };
    }
    return { valid: true, coupon: cpn, discount: Math.min(goodsSubtotal, cpn.value), shippingDiscount: 0, msg: `Saved $${cpn.value}` };
  }

  function createManualOrder(payload) {
    if (!requirePerm('orders')) return null;
    const prod = db.products.find((p) => p.id === payload.productId) || db.products[0];
    const cust = db.customers.find((c) => c.id === payload.customerId) || db.customers[0];
    if (!prod || !cust) return null;

    const qty = Math.max(1, Number(payload.qty) || 1);
    const vIdx = Math.max(0, Math.min((prod.variants?.length || 1) - 1, Number(payload.variantIndex) || 0));
    const variant = prod.variants[vIdx] || prod.variants[0] || { name: 'Standard Variant', sku: prod.sku, price: prod.price, stock: prod.stock };
    if (variant.stock < qty) {
      window.KilnUI?.toast.show({
        type: 'error',
        title: 'Insufficient variant stock',
        message: `"${variant.name}" only has ${variant.stock} left. Reduce quantity or restock first.`,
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
        type: 'Order Deduction',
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
      channel: payload.channel || 'Admin Manual Order',
      payMethod: payload.payMethod || 'WeChat Pay',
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
      sellerNote: (payload.sellerNote || 'Created manually in admin').trim(),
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
          title: isPaid ? `Manual order created & paid ($${paidAmount.toLocaleString()})` : `Manual order created, awaiting payment ($${paidAmount.toLocaleString()} due)`,
          desc: `Item: ${prod.title} x ${qty}${couponCheck.valid ? ` · Applied promo ${couponCheck.coupon.code}` : ''}`,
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
        title: `Sale · ${cust.name} (${prod.title} x${qty})`,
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
    const finalCourier = (courier || 'SF Express').trim();
    const courierLower = finalCourier.toLowerCase();
    const prefix = courierLower.includes('ups') ? '1Z' : (courierLower.includes('fedex') ? 'FX' : (courierLower.includes('dhl') ? 'DHL' : 'SF1689'));
    const finalTrack = (trackingNo || '').trim() || (prefix + Math.floor(100000 + Math.random() * 899999));

    order.status = 'shipped';
    order.courier = finalCourier;
    order.trackingNo = finalTrack;
    order.shippedAt = shortTime();
    order.timeline.unshift({
      time: shortTime(),
      level: 'success',
      title: `Shipped via ${finalCourier} ${finalTrack}`,
      desc: `Fulfilled by ${currentStaff().name} · Shipment notification sent to buyer.`,
    });
    save('order-shipped');
    return order;
  }

  function batchShipUnshipped(ids, courier = 'SF Express') {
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
      title: 'Delivery confirmed, order completed and funds released',
      desc: `Updated by ${currentStaff().name} · Loyalty points credited to customer.`,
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
      title: `${currentStaff().name} adjusted pending order total ($${prevPaid} -> $${order.paidAmount})`,
      desc: note || 'Manual discount applied in admin.',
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
      title: `Offline/manual payment recorded ($${order.paidAmount.toLocaleString()})`,
      desc: 'Order moved to To Ship queue.',
    });
    db.transactions.unshift({
      id: 'TRX-' + db.seq.tx++,
      time: shortTime(),
      type: 'income',
      channel: order.payMethod,
      orderId: order.id,
      title: `Order payment · ${order.buyerName} (#${order.id})`,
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
      title: `${currentStaff().name} updated shipping address and seller note`,
      desc: `${order.buyerName} · ${order.address}${order.sellerNote ? ' (Note: ' + order.sellerNote + ')' : ''}`,
    });
    save('order-address-updated');
    return order;
  }

  function closeOrder(orderId, reason = 'Payment timed out or canceled by buyer') {
    if (!requirePerm('orders')) return false;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'unpaid') return false;
    order.status = 'closed';
    if (Array.isArray(order.items)) {
      order.items.forEach((it) => {
        if (it.productId && it.qty > 0) {
          const prod = adjustProductStock(it.productId, it.qty, `Order Closed Restock (#${order.id})`, it.sku || it.spec || '');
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
      title: `Order closed: ${reason}`,
      desc: `Closed by ${currentStaff().name}`,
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
        title: 'Total refunds exceed order payment',
        message: `Order paid $${order.paidAmount.toLocaleString()}, already refunded $${alreadyRefunded.toLocaleString()}. Cannot over-refund.`,
      });
      return null;
    }
    rfd.status = 'refunded';
    rfd.handledAt = shortTime();

    if (restock && rfd.productId) {
      adjustProductStock(rfd.productId, rfd.qty, `Return Restock (#${rfd.id})`, rfd.spec || '');
    }

    if (order) {
      order.timeline.unshift({
        time: shortTime(),
        level: 'warning',
        title: `Refund #${rfd.id} approved ($${rfd.amount.toLocaleString()} returned to original method)`,
        desc: `${rfd.productTitle} x ${rfd.qty}${restock ? ' · Stock automatically restored' : ''}`,
      });
      if (alreadyRefunded + Math.abs(Number(rfd.amount || 0)) >= Number(order.paidAmount || 0)) {
        order.status = 'closed';
      }
    }

    db.transactions.unshift({
      id: 'TRX-' + db.seq.tx++,
      time: shortTime(),
      type: 'refund',
      channel: 'Original payment method',
      orderId: rfd.orderId,
      title: `Refund · #${rfd.id} (${rfd.buyerName})`,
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
    rfd.rejectReason = (reason || 'Does not meet return policy criteria').trim();
    rfd.handledAt = shortTime();
    const order = db.orders.find((o) => o.id === rfd.orderId);
    if (order) {
      order.timeline.unshift({
        time: shortTime(),
        level: 'primary',
        title: `Refund #${rfd.id} rejected`,
        desc: `Reason: ${rfd.rejectReason}`,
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
      productTitle: firstItem?.title || 'Order item',
      spec: firstItem?.spec || 'Default Variant',
      qty: firstItem?.qty || 1,
      type: type || 'Refund Only',
      amount: Math.min(order.paidAmount, Math.max(1, Number(amount) || order.paidAmount)),
      reason: (reason || 'Refund logged by support team').trim(),
      status: 'pending',
      rejectReason: '',
      createdAt: shortTime(),
      handledAt: '',
    };
    db.refunds.unshift(rfd);
    order.timeline.unshift({
      time: shortTime(),
      level: 'warning',
      title: `Created refund request #${rfd.id} ($${rfd.amount})`,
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
      name: (payload.name || 'New Customer').trim(),
      phone: (payload.phone || '+1 555-0100').trim(),
      email: (payload.email || 'member@example.com').trim(),
      tier: payload.tier || 'member',
      points: Number(payload.points) || 100,
      city: (payload.city || 'New York, NY').trim(),
      address: (payload.address || '200 Broadway, Suite 400, New York, NY 10007').trim(),
      tags: payload.tags || 'In-Store Signup',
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
      title: (payload.title || 'Limited-time promo coupon').trim(),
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
      channel: bankLabel || 'Mercury Checking (8821)',
      orderId: '',
      title: `Payout requested by ${currentStaff().name}`,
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
      window.KilnUI?.toast.show({ type: 'error', title: 'This staff account is deactivated. Enable it before switching.' });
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
      name: (name || 'New Staff').trim(),
      email: (email || 'staff@looma-store.example').trim(),
      role: ROLE_META[role] ? role : 'service',
      active: true,
      lastLogin: 'Never',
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
      title: `${src.title} (Copy)`,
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
        title: 'Cannot delete non-empty category',
        message: `${linked} product${linked === 1 ? ' is' : 's are'} assigned here. Reassign them first.`,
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
    const finalCourier = (courier || order.courier || 'SF Express').trim();
    const finalTrack = (trackingNo || order.trackingNo || '').trim();
    if (!finalTrack) return null;
    const prev = `${order.courier} ${order.trackingNo}`.trim();
    order.courier = finalCourier;
    order.trackingNo = finalTrack;
    order.timeline.unshift({
      time: shortTime(),
      level: 'primary',
      title: `${currentStaff().name} updated tracking details`,
      desc: `Previous: ${prev || 'None'} -> New: ${finalCourier} ${finalTrack}`,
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
      window.KilnUI?.toast.show({ type: 'warning', title: 'Primary owner account is protected and cannot be disabled.' });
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
            <strong class="kiln-notice__title">Staff session is signed out</strong>
            <p class="kiln-notice__desc">Go to the sign-in page, choose a staff account, and enter code <code>2468</code> to resume admin operations.</p>
          </div>
          <div class="kiln-notice__actions">
            <a class="kiln-btn kiln-btn--primary kiln-btn--sm" href="entry-states.html#login">Sign in</a>
          </div>
        </div>`);
    }

    if (db.settings.maintenance) {
      html.push(`
        <div class="kiln-notice kiln-notice--danger">
          <svg class="kiln-icon kiln-notice__icon" aria-hidden="true"><use href="../../dist/icons/kiln-ui.svg#store"></use></svg>
          <div class="kiln-notice__content">
            <strong class="kiln-notice__title">Store is in Maintenance Mode</strong>
            <p class="kiln-notice__desc">Customer storefront displays a maintenance banner and pauses new checkouts. Admin workflows remain accessible.</p>
          </div>
          <div class="kiln-notice__actions">
            <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-store-reopen>Reopen store</button>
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
            <strong class="kiln-notice__title">Signed in as: ${esc(staff.name)} (${esc(r.label)})</strong>
            <p class="kiln-notice__desc">Write actions are restricted to modules assigned to this role. Unauthorized actions trigger a 403 notice.</p>
          </div>
          <div class="kiln-notice__actions">
            <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-store-owner>Switch to Owner</button>
          </div>
        </div>`);
    }

    host.innerHTML = html.join('');
    host.hidden = html.length === 0;
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-store-reopen]')) {
      setMaintenance(false);
      window.KilnUI?.toast.show({ type: 'success', title: 'Store reopened for orders' });
    }
    if (e.target.closest('[data-store-owner]')) {
      switchStaff('STF-01');
      window.KilnUI?.toast.show({ type: 'success', title: 'Switched back to Owner (Hannah Lin)' });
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
