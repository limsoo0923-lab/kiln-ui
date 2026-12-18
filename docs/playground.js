(() => {
  const ui = window.KilnUI;
  if (!ui) return;
  const variantWidths = { sm: 380, md: 540, lg: 640 };
  const drawerSizes = [['md', '中号'], ['sm', '小号'], ['lg', '大号']]
    .map(([key, label]) => [key, label + ' · ' + variantWidths[key] + 'px']);
  const version = ui.version;
  const assets = './assets/kiln-ui';
  const button = (label, extra = '', type = 'secondary') =>
    `<button type="button" class="kiln-btn kiln-btn--${type}" ${extra}>${label}</button>`;
  const select = (key, label, choices) => `<label class="kiln-field"><span class="kiln-label">${label}</span>
    <select class="kiln-select" name="${key}">${choices.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>`;
  const hostSelect = () => select('host', '接入宿主', [['web', '普通 Web'], ['wp', 'WordPress']]);
  const prompt = (task, host) => `请用 Kiln UI ${version}（buildId ${ui.buildId}）完成${task}。宿主为${host === 'wp' ? ' WordPress 插件，只在目标页加载核心与 WP 适配并保留原生导航和权限' : '普通 Web，使用核心 CSS、JS 和图标，沿用已有导航'}。先读 docs/phase-4/start.md，按照 docs/phase-4/registry.md 和 docs/SPEC.md 复用公开组件。禁止自造通用 UI。按 docs/phase-4/feedback.md 登记缺口及例外。核验目标安装构建、键盘、窄屏和失败路径，附静态审计与回读证据。`;

  function integrationPrompt(task, host) {
    const environment = host === 'wp' ? 'WordPress 插件' : '普通 Web 后台';
    const intro = `使用 Kiln UI ${version}（buildId ${ui.buildId}）处理这个${environment}。先读同版接入包的 docs/phase-4/start.md、docs/INTEGRATION.md 和 docs/phase-4/registry.md。`;
    const runtime = host === 'wp'
      ? '保留 WordPress 菜单、权限和 nonce，仅在目标页加载核心与 WordPress 适配。'
      : '使用公共核心和图标。新后台可以用 App Shell，已有项目沿用导航，只挂载内容区。';
    const body = task === 'migrate'
      ? '改造［指定页面或业务流程］。先核对旧资源的实际加载与同屏依赖，备份并在隔离副本改造。保留数据、路由与保存行为。通过后清除已替换的旧样式和资源，复测同屏构建与回滚。'
      : '新增［页面与业务操作］。先跑通一条完整流程，再扩展其余页面。';
    const reuse = '复用公开组件与组合，禁止自造通用 UI。缺口留在项目内，领域样式按 docs/phase-4/feedback.md 登记。';
    const check = '验证窄屏、键盘、保存回读和失败恢复，附实际构建及静态审计结果。';
    return [intro, body, runtime, reuse, check].join('\n\n');
  }

  function fullPage(markup, script = '') {
    return [
      '<!doctype html>', '<html lang="zh-CN">', '<head>', '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<title>Kiln UI 示例</title>', `<link rel="stylesheet" href="${assets}/css/kiln-ui.min.css">`, '</head>',
      '<body class="kiln-standalone">', '<main class="kiln-admin"><div class="kiln-shell kiln-shell--narrow">',
      markup, '</div></main>', `<script src="${assets}/js/kiln-ui.min.js"></script>`,
      script ? '<script>\n' + script + '\n</script>' : '', '</body>', '</html>',
    ].filter(Boolean).join('\n');
  }

  function copying(root, describe, modes = ['片段', '完整 Web 页面', 'AI 指令']) {
    const controls = document.createElement('div');
    controls.className = 'kiln-stack kiln-stack--sm';
    controls.innerHTML = `<details><summary>查看并复制用法</summary><div class="kiln-stack kiln-stack--sm">
      ${select('copy-mode', '复制内容', modes.map((item, index) => [index, item]))}
      <label class="kiln-field"><span class="kiln-label">可手动选择</span><textarea class="kiln-textarea kiln-mono" data-doc-code rows="8" readonly spellcheck="false"></textarea></label>
      <div class="kiln-cluster">${button('复制当前内容', 'data-doc-copy')}<span class="kiln-hint" role="status" data-copy-message></span></div>
    </div></details>`;
    root.append(controls);
    const mode = controls.querySelector('select');
    const field = controls.querySelector('textarea');
    const message = controls.querySelector('[data-copy-message]');
    function update() {
      field.value = describe()[Number(mode.value)];
      message.textContent = '';
    }
    controls.querySelector('button').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        message.textContent = '已复制';
      } catch {
        field.focus();
        field.select();
        message.textContent = '剪贴板不可用，可手动复制已选内容。';
      }
    });
    mode.addEventListener('change', update);
    return update;
  }

  const webForm = '<form id="settings" class="kiln-stack"><label class="kiln-field"><span class="kiln-label">保留天数</span><input class="kiln-input" name="days" type="number" required min="1" max="365" value="30"></label><div>' + button('保存', '', 'primary').replace('type="button"', 'type="submit"') + '</div><output role="status"></output></form>';
  const storeScript = `const form = document.querySelector('#settings');
const days = form.elements.days;
const status = form.querySelector('output');
try { days.value = localStorage.getItem('kiln-guide-days') ?? days.value; }
catch { status.textContent = '无法读取本地存储'; }
form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    localStorage.setItem('kiln-guide-days', days.value);
    if (localStorage.getItem('kiln-guide-days') !== days.value) throw new Error('readback');
    status.textContent = '已保存 ' + days.value + ' 天，可刷新核对。';
  } catch { status.textContent = '无法写入，当前输入已保留。'; }
});`;

  const pages = {
    button: {
      title: '按钮 · 提交设置',
      options: select('tone', '语义', [['primary', '主要'], ['secondary', '次要'], ['danger-ghost', '危险轻按钮']])
        + select('size', '大小', [['', '默认'], ['sm', '小号'], ['lg', '大号']])
        + select('state', '结果', [['success', '模拟成功'], ['failure', '模拟失败'], ['disabled', '禁用']]),
      markup: ({ tone, size, state }) => `<button type="button" class="kiln-btn kiln-btn--${tone}${size ? ' kiln-btn--' + size : ''}"${state === 'disabled' ? ' disabled' : ''}>保存设置</button>`,
      task: ({ tone }) => `保存操作（.kiln-btn--${tone}，提交时禁用、失败时保留输入）`,
    },
    listbox: {
      title: '单选 · 日志保留期限',
      options: select('days', '默认值', [['30', '30 天'], ['7', '7 天'], ['90', '90 天']])
        + select('constraint', '限制', [['', '常规'], ['required', '必填'], ['error', '错误状态'], ['disabled', '控件禁用'], ['empty', '无选项']]),
      markup: ({ days, constraint }) => {
        const list = constraint === 'empty' ? '<option value="" disabled selected>暂无可选期限</option>'
          : [7, 30, 90].map(n => `<option value="${n}"${String(n) === days ? ' selected' : ''}>${n} 天</option>`).join('');
        const attrs = { required: ' required', disabled: ' disabled', error: ' aria-invalid="true" aria-describedby="lab-days-error"' };
        return `<label class="kiln-field"><span class="kiln-label">日志期限</span><select class="kiln-select" name="days" data-kiln-listbox${attrs[constraint] || ''}>${list}</select>
          ${constraint === 'error' ? '<span id="lab-days-error" class="kiln-error">请核对可用期限</span>' : ''}</label>`;
      },
      task: ({ days }) => `日志期限选择（Listbox，默认 ${days} 天）`,
    },
    table: {
      title: '表格 · 比较密度和宽度',
      options: select('density', '密度', [['standard', '标准'], ['compact', '紧凑']])
        + select('width', '预览宽度', [['wide', '填满容器'], ['390', '390px'], ['360', '360px']]),
      markup: ({ density }) => `<div data-kiln-table="adaptive"><div class="kiln-table-wrap">
        <table class="kiln-table" data-density="${density}">
        <thead><tr><th scope="col">订单</th><th scope="col">状态</th><th scope="col">金额</th><th scope="col" data-priority="2">渠道</th></tr></thead>
        <tbody><tr><th scope="row" class="kiln-table__primary"><button type="button" class="kiln-btn kiln-btn--link" id="lab-show-order">订单 A</button><span class="kiln-table__summary">渠道 · Web</span></th>
        <td class="kiln-table__status"><span class="kiln-status kiln-status--success">已付款</span></td>
        <td class="kiln-table__value kiln-num">128.00</td><td data-priority="2">Web</td></tr></tbody></table>
        </div></div><details id="record"><summary>订单 A · 详情</summary><p>渠道为 Web，金额 128.00。</p></details>`,
      script: () => "document.querySelector('#lab-show-order').onclick = () => {\n  const detail = document.querySelector('#record');\n  detail.open = true;\n  detail.querySelector('summary').focus();\n};",
      task: ({ density }) => `管理列表（data-kiln-table="adaptive"，${density} 密度，按 ID 打开详情）`,
    },
    drawer: {
      title: '抽屉 · 查看或编辑记录',
      options: select('width', '宽度', drawerSizes)
        + select('side', '方向', [['', '右侧'], ['left', '左侧']])
        + select('edit', '内容', [['read', '只读'], ['edit', '编辑与未保存保护']]),
      markup: ({ width, side, edit }) => button('打开详情', 'data-kiln-drawer-open="lab-detail"', 'primary') + `
        <div class="kiln-drawer kiln-drawer--${width}${side ? ' kiln-drawer--left' : ''}" id="lab-detail" data-kiln-drawer aria-hidden="true" inert>
          <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="lab-detail-title">
            <header class="kiln-drawer__head"><h2 class="kiln-drawer__title" id="lab-detail-title">记录详情</h2>${button('关闭', 'data-kiln-drawer-close')}</header>
            <div class="kiln-drawer__body">
            ${edit === 'edit' ? '<form data-kiln-unsaved-guard><label class="kiln-field"><span class="kiln-label">备注</span><textarea name="note" class="kiln-textarea">待核对</textarea></label></form>' : '<p>订单已付款，等待核对。</p>'}
            </div>
          </div>
        </div>`,
      task: ({ width, side, edit }) => `记录详情（.kiln-drawer--${width}，上限 ${variantWidths[width]}px，${side ? '左' : '右'}侧，${edit === 'edit' ? '保护未保存备注' : '只读'}）`,
    },
    toast: {
      title: 'Toast · 请求反馈',
      options: select('type', '反馈', [['success', '成功'], ['error', '失败'], ['loading', '进行中再更新'], ['info', '信息队列']]),
      markup: () => button('发送提示', 'id="lab-notify"', 'primary'),
      script: ({ type }) => type === 'loading'
        ? "document.querySelector('#lab-notify').onclick = () => {\n  const { id } = KilnUI.toast.show({ type: 'loading', title: '处理中', duration: 0 });\n  // 业务请求结束后，用真实结果更新同一条提示。\n  KilnUI.toast.update(id, { type: 'info', title: '示例已结束', duration: 3000 });\n};"
        : `document.querySelector('#lab-notify').onclick = () => {\n  KilnUI.toast.show({ type: '${type}', title: '${type === 'error' ? '保存失败，请在表单中重试' : type === 'info' ? '有一条新消息' : '已保存'}' });\n};`,
      task: ({ type }) => `操作反馈（KilnUI.toast.show${type === 'loading' ? ' + KilnUI.toast.update' : ''}，持续错误保留页内恢复入口）`,
    },
  };

  document.querySelectorAll('[data-doc-lab]').forEach(root => {
    const kind = root.dataset.docLab;
    if (kind === 'web' || kind === 'ai') {
      if (kind === 'ai') {
        root.innerHTML = `<div class="kiln-cluster">${select('host', '接入宿主', [['wp', 'WordPress'], ['web', '普通 Web']])}
          ${select('task', '接入任务', [['new', '新增插件或页面'], ['migrate', '改造已有后台']])}</div>`;
      }
      const update = copying(root, () => kind === 'web'
        ? [fullPage(webForm, storeScript)]
        : [integrationPrompt(root.querySelector('[name="task"]').value, root.querySelector('[name="host"]').value)], [kind === 'web' ? '完整 HTML' : 'AI 指令']);
      root.addEventListener('change', update);
      update();
      return;
    }
    const lab = pages[kind];
    root.innerHTML = `<section class="kiln-card"><header class="kiln-card__head"><h2 class="kiln-card__title">${lab.title}</h2></header>
      <div class="kiln-card__body kiln-stack"><div class="kiln-cluster docs-lab-controls">${hostSelect()}${lab.options}${button('重置', 'data-doc-reset')}</div>
      <div class="kiln-stack" data-doc-live></div><output class="kiln-hint" data-doc-result aria-live="polite"></output>
      ${kind === 'table' ? '<a href="#demos">试用订单筛选、分页详情和部分失败重试</a>' : ''}
      ${kind === 'drawer' ? '<p class="kiln-hint">窄屏需要同时编辑和预览时，使用<a href="http://127.0.0.1:18917/?kiln_edit=D101">独立工作台</a>的页内预览。</p>' : ''}
      </div></section>`;
    const area = root.querySelector('.kiln-card__body');
    const controls = [...root.querySelectorAll('.docs-lab-controls select')];
    const live = root.querySelector('[data-doc-live]');
    const result = root.querySelector('[data-doc-result]');
    const config = () => Object.fromEntries(controls.map(control => [control.name, control.value]));
    let timer;
    let toastId;
    const updateCopy = copying(area, () => {
      const settings = config();
      const markup = lab.markup(settings);
      const script = lab.script?.(settings);
      const snippet = script ? markup + '\n<script>\n' + script + '\n</script>' : markup;
      return [snippet, fullPage(markup, script), prompt(lab.task(settings), settings.host)];
    });
    function render() {
      clearTimeout(timer);
      if (toastId) ui.toast.dismiss(toastId);
      toastId = null;
      ui.destroy(live);
      const settings = config();
      live.innerHTML = lab.markup(settings);
      live.style.maxWidth = kind === 'table' && settings.width !== 'wide' ? settings.width + 'px' : '';
      if (kind === 'table') live.querySelector('#lab-show-order').onclick = () => {
        const detail = live.querySelector('details');
        detail.open = true;
        detail.querySelector('summary').focus();
      };
      result.textContent = kind === 'listbox' ? '当前字段值 · ' + (live.querySelector('select').value || '空') : '';
      live.querySelector('select')?.addEventListener('change', event => {
        result.textContent = '当前字段值 · ' + (event.target.value || '空');
      });
      if (kind === 'button') live.querySelector('button').onclick = event => {
        const trigger = event.currentTarget;
        trigger.disabled = true;
        trigger.setAttribute('aria-busy', 'true');
        result.textContent = '模拟提交中…';
        timer = setTimeout(() => {
          trigger.disabled = false;
          trigger.removeAttribute('aria-busy');
          result.textContent = settings.state === 'success' ? '模拟请求成功' : '模拟请求失败，可再次尝试';
        }, 450);
      };
      if (kind === 'toast') live.querySelector('button').onclick = event => {
        const trigger = event.currentTarget;
        if (settings.type === 'loading') {
          trigger.disabled = true;
          toastId = ui.toast.show({ type: 'loading', title: '模拟请求中', duration: 0 }).id;
          timer = setTimeout(() => {
            ui.toast.update(toastId, { type: 'success', title: '模拟请求完成', duration: 3000 });
            trigger.disabled = false;
          }, 750);
        } else {
          toastId = ui.toast.show({ id: 'docs-toast-lab', type: settings.type, title: settings.type === 'error' ? '模拟失败，可重试' : '示例通知' }).id;
        }
      };
      ui.init(live);
      updateCopy();
    }
    controls.forEach(control => control.addEventListener('change', render));
    root.querySelector('[data-doc-reset]').onclick = () => {
      controls.filter(control => control.name !== 'host').forEach(control => { control.selectedIndex = 0; });
      render();
    };
    render();
  });

  const frame = document.getElementById('docs-preview-frame');
  const hosting = document.getElementById('docs-frame-host');
  const widths = document.getElementById('docs-frame-width');
  const open = document.getElementById('docs-frame-open');
  if (frame && hosting && widths && open) {
    const hosts = { wp: 'docs/templates/list-page.html', standalone: 'http://127.0.0.1:18917/', existing: 'http://127.0.0.1:18917/existing/orders' };
    const measured = document.getElementById('docs-frame-size');
    function resize() {
      frame.style.width = widths.value === 'wide' ? '100%' : widths.value + 'px';
      measured.value = frame.hidden ? '' : Math.round(frame.getBoundingClientRect().width) + 'px 预览视口';
    }
    function syncHost() {
      open.href = hosts[hosting.value];
    }
    hosting.addEventListener('change', syncHost);
    widths.addEventListener('change', resize);
    document.getElementById('docs-frame-load').onclick = async event => {
      const url = open.href;
      if (!frame.hidden && frame.src !== url && !await ui.confirm({
        title: '切换预览宿主？', body: '当前预览中的输入与选择会被清空。', confirmLabel: '切换宿主',
      }, event.currentTarget)) return;
      if (frame.src !== url) frame.src = url;
      frame.hidden = false;
      resize();
    };
    new ResizeObserver(resize).observe(frame);
  }
  if (['127.0.0.1', 'localhost'].includes(location.hostname)) {
    document.querySelector('[data-doc-local-wp]')?.removeAttribute('hidden');
  }
})();
