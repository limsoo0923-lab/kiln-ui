/* Kiln UI Documentation Router & Pure Visual Gallery Interactions (AGENTS.md entry reference) */
document.addEventListener('DOMContentLoaded', () => {
  const shell = window.KilnDocsShell;
  const rawPages = [...document.querySelectorAll('article[data-doc-page]')];
  const pageBySlug = new Map(rawPages.map((p) => [p.dataset.docPage, p]));
  const navOrder = shell?.navGroups
    ? shell.navGroups.flatMap((g) => g.items.map((i) => i.slug).filter((s) => s && pageBySlug.has(s)))
    : [];
  const navPages = navOrder
    .map((s) => pageBySlug.get(s))
    .filter((p) => p && !p.hasAttribute('data-doc-meta'));
  const pages = [
    ...navPages,
    ...rawPages.filter((p) => !navPages.includes(p)),
  ];
  const pagerPrev = document.getElementById('doc-pager-prev');
  const pagerNext = document.getElementById('doc-pager-next');
  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

  let currentSlug = '';
  let activePageAnim = null;
  let cleanupAiEffectsLab = null;
  let resetConfigLab = null;
  const lastChannelSlug = {
    guide: 'overview',
    components: 'button',
    icons: 'icons',
  };

  document.querySelectorAll('[data-doc-version]').forEach((node) => {
    node.textContent = window.KilnUI?.version || '资源未加载';
  });

  function focusHeading(slug) {
    const heading = pageBySlug.get(slug)?.querySelector('h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function scrollToSection(sectionId) {
    if (!sectionId) return;
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  function commitPage(targetSlug, { pushHash = false, sectionId = '' } = {}) {
    if (targetSlug !== 'ai-effects') {
      cleanupAiEffectsLab?.();
    }
    if (targetSlug !== 'config') {
      resetConfigLab?.();
    }
    pages.forEach((p) => {
      p.hidden = p.dataset.docPage !== targetSlug;
    });

    shell?.setActiveDoc(targetSlug);

    const activeChannel = shell?.getChannelForSlug ? shell.getChannelForSlug(targetSlug) : '';
    const isMeta = pageBySlug.get(targetSlug)?.hasAttribute('data-doc-meta');
    if (activeChannel && !isMeta) {
      lastChannelSlug[activeChannel] = targetSlug;
    }

    const channelPages = activeChannel && !isMeta && shell?.getChannelSlugs
      ? shell.getChannelSlugs(activeChannel).map((s) => pageBySlug.get(s)).filter(Boolean)
      : [];
    const idx = channelPages.length > 1 ? channelPages.findIndex((p) => p.dataset.docPage === targetSlug) : -1;
    if (pagerPrev) {
      const prev = idx > 0 ? channelPages[idx - 1] : null;
      pagerPrev.hidden = !prev;
      if (prev) {
        pagerPrev.href = `#${prev.dataset.docPage}`;
        pagerPrev.innerHTML = `← ${prev.dataset.docTitle}`;
      }
    }
    if (pagerNext) {
      const next = idx >= 0 && idx < channelPages.length - 1 ? channelPages[idx + 1] : null;
      pagerNext.hidden = !next;
      if (next) {
        pagerNext.href = `#${next.dataset.docPage}`;
        pagerNext.innerHTML = `${next.dataset.docTitle} →`;
      }
    }

    if (pushHash && window.location.hash !== `#${targetSlug}`) {
      window.history.pushState(null, '', `#${targetSlug}`);
    }
    if (sectionId) {
      requestAnimationFrame(() => scrollToSection(sectionId));
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    window.dispatchEvent(new Event('resize'));
  }

  const LEGACY_SLUG_MAP = {
    'media-color': { page: 'media' },
    'seo-savebar': { page: 'savebar' },
    typography: { page: 'tokens', section: 'sec-typography' },
    divider: { page: 'layout', section: 'sec-divider' },
    affix: { page: 'layout', section: 'sec-affix' },
    'border-beam': { page: 'ai-effects', section: 'sec-border-beam' },
  };

  function activatePage(slug, { pushHash = false, animate = true } = {}) {
    const mapped = LEGACY_SLUG_MAP[slug];
    const resolvedSlug = mapped?.page || slug;
    const sectionId = mapped?.section || '';
    const valid = pages.some((p) => p.dataset.docPage === resolvedSlug);
    const targetSlug = valid ? resolvedSlug : navPages[0]?.dataset.docPage || pages[0]?.dataset.docPage;
    if (!targetSlug) return;
    if ((!valid || resolvedSlug !== slug) && slug && window.location.hash) {
      window.history.replaceState(null, '', `#${targetSlug}`);
    }
    if (targetSlug === currentSlug) {
      if (sectionId) {
        requestAnimationFrame(() => scrollToSection(sectionId));
      }
      return;
    }

    const isInitial = currentSlug === '';
    currentSlug = targetSlug;

    commitPage(targetSlug, { pushHash, sectionId });

    if (document.activeElement instanceof HTMLElement && document.activeElement.closest('#docs-sidebar')) {
      document.activeElement.blur();
    }

    if (!animate || isInitial || reducedMotion()) return;

    const nextPage = pages.find((p) => p.dataset.docPage === targetSlug);
    if (nextPage && typeof nextPage.animate === 'function') {
      activePageAnim?.cancel();
      activePageAnim = nextPage.animate(
        [
          { opacity: 0, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      activePageAnim.onfinish = () => { activePageAnim = null; };
    }
  }

  shell?.setDocNavigator((slug) => {
    activatePage(slug, { pushHash: true });
    shell.setDrawerOpen(false);
    focusHeading(slug);
  });

  document.addEventListener('click', (event) => {
    const channelLink = event.target.closest('a[data-doc-channel]');
    if (channelLink && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      const targetChannel = channelLink.dataset.docChannel;
      const curChannel = shell?.getChannelForSlug ? shell.getChannelForSlug(currentSlug) : '';
      if (targetChannel === curChannel) {
        shell?.setDrawerOpen(false);
        return;
      }
      const nextSlug = lastChannelSlug[targetChannel] || (channelLink.hash || '').slice(1);
      if (nextSlug) {
        activatePage(nextSlug, { pushHash: true });
        shell?.setDrawerOpen(false);
        focusHeading(nextSlug);
      }
      return;
    }

    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link === pagerPrev || link === pagerNext) return;
    const slug = link.hash.slice(1);
    if (!pageBySlug.has(slug) && !LEGACY_SLUG_MAP[slug]) return;
    event.preventDefault();
    activatePage(slug, { pushHash: true });
    shell?.setDrawerOpen(false);
    focusHeading(LEGACY_SLUG_MAP[slug]?.page || slug);
  });

  [pagerPrev, pagerNext].forEach((btn) => {
    btn?.addEventListener('click', (e) => {
      e.preventDefault();
      const slug = (btn.getAttribute('href') || '').slice(1);
      activatePage(slug, { pushHash: true });
      focusHeading(slug);
    });
  });

  const dirGrid = document.getElementById('docs-directory-grid');
  if (dirGrid && dirGrid.childElementCount > 0) {
    dirGrid.querySelectorAll('a.kiln-dir-link[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const slug = (a.getAttribute('href') || '').slice(1);
        activatePage(slug, { pushHash: true });
        focusHeading(slug);
      });
    });
  }

  // Zero-dependency light-theme syntax highlighter for Code & File Drawer
  const escCode = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const spanTok = (cls, text) => `<span class="docs-hl-${cls}">${escCode(text)}</span>`;

  function tokenizePass(raw, regex, renderMatch) {
    let out = '';
    let last = 0;
    for (const m of raw.matchAll(regex)) {
      if (m.index > last) out += escCode(raw.slice(last, m.index));
      out += renderMatch(m);
      last = m.index + m[0].length;
    }
    if (last < raw.length) out += escCode(raw.slice(last));
    return out;
  }

  function highlightHtmlAttrs(rawAttrs) {
    const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
    return tokenizePass(rawAttrs, attrRe, (m) => {
      let s = spanTok('attr', m[1]);
      if (m[2]) s += spanTok('punct', m[2]) + spanTok('str', m[3] || '');
      return s;
    });
  }

  function highlightScript(raw) {
    const jsRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|default|new|class|try|catch|finally|throw|typeof|instanceof|in|of|switch|case|break|continue|namespace|use|array|echo|isset|empty|callable|void|string|int|bool|true|false|null)\b|\b(\d+(?:\.\d+)?(?:px|ms|s|%|rem|em|dvh|vh|vw)?)\b/g;
    return tokenizePass(raw, jsRe, (m) => {
      if (m[1]) return spanTok('comment', m[1]);
      if (m[2]) return spanTok('str', m[2]);
      if (m[3]) return spanTok('tag', m[3]);
      if (m[4]) return spanTok('num', m[4]);
      return escCode(m[0]);
    });
  }

  function highlightJson(raw) {
    const jsonRe = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],:])/g;
    return tokenizePass(raw, jsonRe, (m) => {
      if (m[1] && m[2]) return spanTok('attr', m[1]) + spanTok('punct', m[2]);
      if (m[1]) return spanTok('str', m[1]);
      if (m[3] || m[4]) return spanTok('num', m[3] || m[4]);
      if (m[5]) return spanTok('punct', m[5]);
      return escCode(m[0]);
    });
  }

  function highlightHtmlOrPhp(raw) {
    const htmlRe = /(<!--[\s\S]*?-->)|(<!doctype[^>]*>)|(<\?(?:php|=)?[\s\S]*?\?>)|(<\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^<>]*?)?)(\/?>)/gi;
    return tokenizePass(raw, htmlRe, (m) => {
      if (m[1] || m[2]) return spanTok('comment', m[1] || m[2]);
      if (m[3]) return highlightScript(m[3]);
      return spanTok('punct', m[4])
        + spanTok('tag', m[5])
        + (m[6] ? highlightHtmlAttrs(m[6]) : '')
        + spanTok('punct', m[7]);
    });
  }

  function highlightMarkdown(raw) {
    const mdRe = /(```([a-zA-Z0-9_-]*)\n[\s\S]*?```)|(<!--[\s\S]*?-->)|(^#{1,6}\s+[^\n]+)|(`[^`\n]+`)|(\[[^\]\n]+\])(\([^)\n]+\))/gm;
    return tokenizePass(raw, mdRe, (m) => {
      if (m[1]) {
        const lang = (m[2] || '').toLowerCase();
        const firstNl = m[1].indexOf('\n');
        const openFence = m[1].slice(0, firstNl + 1);
        const body = m[1].slice(firstNl + 1, -3);
        return spanTok('comment', openFence) + highlightCode(body, lang || 'js') + spanTok('comment', '```');
      }
      if (m[3]) return spanTok('comment', m[3]);
      if (m[4]) return spanTok('head', m[4]);
      if (m[5]) return spanTok('attr', m[5]);
      if (m[6] && m[7]) return spanTok('tag', m[6]) + spanTok('comment', m[7]);
      return escCode(m[0]);
    });
  }

  function highlightCode(raw, lang) {
    const text = String(raw ?? '');
    if (lang === 'html' || lang === 'php' || lang === 'svg') return highlightHtmlOrPhp(text);
    if (lang === 'json') return highlightJson(text);
    if (lang === 'md' || lang === 'markdown') return highlightMarkdown(text);
    if (lang === 'js' || lang === 'mjs' || lang === 'ts' || lang === 'css' || lang === 'sh' || lang === 'bash') {
      return highlightScript(text);
    }
    return escCode(text);
  }

  // Markdown & Asset File Preview Drawer (prevents ugly browser raw-text navigation or .php download)
  const mdDrawer = document.getElementById('docs-md-drawer');
  const mdTitle = document.getElementById('docs-md-title');
  const mdPath = document.getElementById('docs-md-path');
  const mdBody = document.getElementById('docs-md-body');
  const mdCopyPath = document.getElementById('docs-md-copy-path');
  const mdCopyBody = document.getElementById('docs-md-copy-body');
  let currentDrawerRawText = '';

  function renderDrawerCode(rawText, lang) {
    currentDrawerRawText = String(rawText ?? '');
    if (!mdBody) return;
    mdBody.classList.toggle('docs-md-pre--wrap', lang === 'md');
    mdBody.innerHTML = highlightCode(currentDrawerRawText, lang);
  }

  if (mdDrawer && mdBody) {
    document.addEventListener('click', async (event) => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const rawHref = link.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || /^[a-z]+:/i.test(rawHref)) return;
      const cleanPath = rawHref.split('#')[0].replace(/^\.\//, '');
      const extMatch = cleanPath.match(/\.(md|json|php)$/i);
      if (!extMatch) return;
      const ext = extMatch[1].toLowerCase();

      event.preventDefault();
      if (mdTitle) mdTitle.textContent = cleanPath.split('/').pop() || cleanPath;
      if (mdPath) {
        mdPath.textContent = cleanPath;
        if (mdPath.parentElement) mdPath.parentElement.hidden = false;
      }
      if (mdCopyPath) mdCopyPath.hidden = false;
      currentDrawerRawText = '';
      mdBody.classList.remove('docs-md-pre--wrap');
      mdBody.textContent = '正在读取文件内容…';
      mdDrawer.dataset.mode = 'file';
      mdDrawer.dataset.currentPath = cleanPath;
      window.KilnUI?.drawer.open(mdDrawer.id, link);

      try {
        const res = await window.fetch(cleanPath);
        if (!res.ok) throw new Error(String(res.status));
        renderDrawerCode(await res.text(), ext);
      } catch {
        currentDrawerRawText = '';
        mdBody.textContent = `无法读取 ${cleanPath}，请在本地仓库中直接打开该文件。`;
      }
    });

    mdCopyPath?.addEventListener('click', () => {
      const p = mdDrawer.dataset.currentPath || '';
      if (p) window.KilnUI?.copy(p, { successMessage: `已复制路径 ${p}` });
    });

    mdCopyBody?.addEventListener('click', () => {
      const source = currentDrawerRawText || mdBody.textContent || '';
      if (source) window.KilnUI?.copy(source, { successMessage: '已复制全文内容' });
    });
  }

  // Icon Browser with instant search filter + click-to-copy icon name
  const iconGrid = document.getElementById('docs-icon-grid');
  const brandGrid = document.getElementById('docs-brand-icon-grid');
  const iconSearch = document.getElementById('docs-icon-search');
  const iconCount = document.getElementById('docs-icon-count');
  if (iconGrid) {
    const symbols = ['arrow-left', 'arrow-right', 'arrow-up-right', 'chevron-down', 'chevron-up', 'chevron-left', 'chevron-right', 'external-link', 'menu', 'check', 'circle-check', 'circle-alert', 'triangle-alert', 'info', 'shield-check', 'plus', 'x', 'search', 'filter', 'sliders-horizontal', 'copy', 'eye', 'eye-off', 'pencil', 'trash-2', 'refresh-cw', 'download', 'upload', 'more-horizontal', 'more-vertical', 'settings', 'inbox', 'file-text', 'file-check', 'file-warning', 'folder', 'link', 'tag', 'book-open', 'bell', 'calendar', 'clock', 'key', 'database', 'globe', 'user', 'code', 'image', 'languages', 'home', 'layout-dashboard', 'layout-grid', 'minus', 'arrow-up', 'arrow-down', 'arrow-up-down', 'grip-vertical', 'rotate-ccw', 'save', 'users', 'lock', 'log-out', 'circle-help', 'shopping-bag', 'shopping-cart', 'store', 'package', 'package-check', 'truck', 'warehouse', 'boxes', 'barcode', 'credit-card', 'wallet', 'receipt', 'percent', 'ticket', 'badge-dollar-sign', 'tags', 'star', 'heart', 'sparkles', 'bot', 'brain', 'wand-sparkles', 'cpu', 'workflow', 'message-square', 'send', 'zap', 'loader-circle', 'wrench', 'hammer', 'terminal', 'braces', 'file-code', 'file-json', 'file-spreadsheet', 'scissors', 'crop', 'clipboard-check', 'maximize-2', 'share-2', 'trending-up', 'trending-down', 'bar-chart-3', 'line-chart', 'target', 'radar', 'scan-search', 'link-2', 'unlink', 'list-tree', 'network', 'quote', 'hash', 'compass', 'map-pin', 'flag', 'sun', 'moon', 'panel-left', 'mail', 'phone', 'archive', 'pin', 'bookmark', 'coins', 'banknote', 'gift', 'shopping-basket', 'qr-code', 'undo-2', 'repeat', 'message-circle', 'mic', 'paperclip', 'sliders-vertical', 'activity', 'layers', 'calculator', 'ruler', 'palette', 'type', 'eraser', 'printer', 'chart-pie', 'gauge', 'rss', 'award', 'route', 'search-check'];
    symbols.forEach((name) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kiln-icon-tile';
      btn.dataset.iconName = name;
      btn.innerHTML = `<svg class="kiln-icon kiln-icon--lg" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#${name}"></use></svg><span>${name}</span>`;
      btn.addEventListener('click', () => {
        window.KilnUI?.copy(name, { successMessage: `已复制 UI 图标名：${name}` });
      });
      iconGrid.appendChild(btn);
    });

    iconSearch?.addEventListener('input', () => {
      const q = iconSearch.value.trim().toLowerCase();
      let visible = 0;
      iconGrid.querySelectorAll('.kiln-icon-tile').forEach((tile) => {
        const match = !q || (tile.dataset.iconName || '').includes(q);
        tile.hidden = !match;
        if (match) visible += 1;
      });
      if (iconCount) {
        iconCount.textContent = q ? `${visible} / ${symbols.length}` : `${symbols.length} 个图标，点击复制`;
      }
    });
  }
  if (brandGrid) {
    const brands = ['openai', 'claude', 'gemini', 'perplexity', 'deepseek', 'meta', 'google', 'bing'];
    brands.forEach((name) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kiln-icon-tile';
      btn.dataset.iconName = name;
      btn.innerHTML = `<svg class="kiln-icon kiln-icon--lg kiln-icon--brand" aria-hidden="true"><use href="./dist/icons/kiln-brands.svg#${name}"></use></svg><span>${name}</span>`;
      btn.addEventListener('click', () => {
        window.KilnUI?.copy(name, { successMessage: `已复制品牌图标名：${name}` });
      });
      brandGrid.appendChild(btn);
    });
  }

  window.addEventListener('hashchange', () => {
    activatePage(window.location.hash.slice(1));
  });
  window.addEventListener('popstate', () => {
    activatePage(window.location.hash.slice(1) || 'overview', { animate: false });
  });

  activatePage(window.location.hash.slice(1) || 'overview', { animate: false });
  document.documentElement.removeAttribute('data-doc-booting');

  // App Shell Embedded Preview Navigation (#shell)
  document.querySelectorAll('#demo-standalone-app .kiln-app__item[data-demo-nav]').forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('#demo-standalone-app .kiln-app__item[data-demo-nav]').forEach((el) => {
        if (el === item) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
      });
      const crumb = document.getElementById('demo-standalone-crumb');
      const title = document.getElementById('demo-standalone-title');
      const label = item.dataset.demoNav || item.textContent.trim();
      if (crumb) crumb.textContent = label;
      if (title) title.textContent = label;
      if (window.KilnUI?.drawer.getActive()?.id === 'demo-standalone-menu') {
        window.KilnUI.drawer.close();
      }
    });
  });

  const shellSwitch = document.getElementById('docs-shell-header-switch');
  if (shellSwitch) {
    const panes = [...document.querySelectorAll('#docs-shell-headers-window [data-shell-target]')];
    shellSwitch.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-shell-pane]');
      if (!btn) return;
      const key = btn.dataset.shellPane;
      panes.forEach((p) => { p.hidden = p.dataset.shellTarget !== key; });
      window.dispatchEvent(new Event('resize'));
    });
  }

  const demoAppNav = document.getElementById('demo-app-header-nav');
  if (demoAppNav) {
    const links = [...demoAppNav.querySelectorAll('.kiln-app-header__link')];
    links.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        links.forEach((l) => {
          const active = l === link;
          l.classList.toggle('is-active', active);
          if (active) l.setAttribute('aria-current', 'page');
          else l.removeAttribute('aria-current');
        });
      });
    });
  }

  // Workbench Live Sync (#workbench)
  const wbForm = document.getElementById('demo-workbench-form');
  if (wbForm) {
    const wbTitleIn = document.getElementById('demo-wb-title-in');
    const wbDeliveryIn = document.getElementById('demo-wb-delivery-in');
    const wbNoteIn = document.getElementById('demo-wb-note-in');
    const wbTitleOut = document.getElementById('demo-wb-title-out');
    const wbDeliveryOut = document.getElementById('demo-wb-delivery-out');
    const wbNoteOut = document.getElementById('demo-wb-note-out');
    const wbDirtyOut = document.getElementById('demo-wb-dirty');

    const syncWb = () => {
      if (wbTitleOut && wbTitleIn) wbTitleOut.textContent = wbTitleIn.value || '未命名订单';
      if (wbDeliveryOut && wbDeliveryIn) {
        wbDeliveryOut.textContent = wbDeliveryIn.selectedOptions[0]?.textContent || wbDeliveryIn.value;
      }
      if (wbNoteOut && wbNoteIn) wbNoteOut.textContent = wbNoteIn.value || '暂无备注';
    };

    wbForm.addEventListener('input', syncWb);
    wbForm.addEventListener('change', syncWb);
    wbForm.addEventListener('kiln:dirty-change', (e) => {
      const dirty = Boolean(e.detail?.dirty);
      if (wbDirtyOut) {
        wbDirtyOut.textContent = dirty ? '草稿未保存' : '已同步';
        wbDirtyOut.className = dirty ? 'kiln-badge kiln-badge--warning' : 'kiln-badge kiln-badge--success';
      }
      const saveBtn = wbForm.querySelector('[type="submit"]');
      if (saveBtn) saveBtn.disabled = !dirty;
    });
    wbForm.addEventListener('submit', (e) => {
      e.preventDefault();
      window.KilnUI?.forms.markClean(wbForm);
      window.KilnUI?.toast.show({ type: 'success', title: '工作台变更已保存' });
    });
    syncWb();
  }

  // Interactive Stepper Wizard & Compact Interactive Stepper
  const wizardSteps = [...document.querySelectorAll('#demo-wizard-stepper .kiln-stepper__step')];
  const wizardDesc = document.getElementById('demo-wizard-desc');
  const wizardPrev = document.getElementById('demo-stepper-prev');
  const wizardNext = document.getElementById('demo-stepper-next');
  if (wizardSteps.length && wizardPrev && wizardNext) {
    const stepTexts = [
      '第 1 步：填写接口凭证并校验服务端连通性。',
      '第 2 步：配置订单字段与库存状态映射规则。',
      '第 3 步：确认同步周期并启用后台任务队列。',
      '初始化完成：全部 3 个步骤均已校验通过。',
    ];
    let stepIdx = 1;
    const renderWizard = () => {
      wizardSteps.forEach((el, idx) => {
        const done = idx < stepIdx;
        const active = idx === stepIdx;
        el.classList.toggle('is-done', done);
        el.classList.toggle('is-active', active);
        const badge = el.querySelector('.kiln-stepper__badge');
        if (badge) {
          badge.innerHTML = done
            ? '<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#check"></use></svg>'
            : String(idx + 1);
        }
      });
      if (wizardDesc) wizardDesc.textContent = stepTexts[stepIdx] || '';
      wizardPrev.disabled = stepIdx === 0;
      wizardNext.textContent = stepIdx >= wizardSteps.length ? '重新开始' : (stepIdx === wizardSteps.length - 1 ? '完成向导' : '下一步');
    };
    wizardPrev.addEventListener('click', () => {
      if (stepIdx > 0) { stepIdx -= 1; renderWizard(); }
    });
    wizardNext.addEventListener('click', () => {
      if (stepIdx < wizardSteps.length) {
        stepIdx += 1;
        renderWizard();
        if (stepIdx === wizardSteps.length) {
          window.KilnUI?.toast.show({ type: 'success', title: '初始化向导已完成' });
        }
      } else {
        stepIdx = 0;
        renderWizard();
      }
    });
    renderWizard();
  }

  const compactStepper = document.getElementById('demo-compact-stepper');
  if (compactStepper) {
    const cSteps = [...compactStepper.querySelectorAll('.kiln-stepper__step')];
    const renderCompact = (activeIdx) => {
      cSteps.forEach((li, idx) => {
        const done = idx < activeIdx;
        const active = idx === activeIdx;
        li.classList.toggle('is-done', done);
        li.classList.toggle('is-active', active);
        const badge = li.querySelector('.kiln-stepper__badge');
        if (badge) {
          badge.innerHTML = done
            ? '<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#check"></use></svg>'
            : String(idx + 1);
        }
      });
    };
    cSteps.forEach((li, idx) => {
      li.querySelector('button')?.addEventListener('click', () => renderCompact(idx));
    });
  }

  // Page Shell Section Nav & Attached Button Group
  document.querySelectorAll('#demo-section-nav .kiln-section-nav__link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('#demo-section-nav .kiln-section-nav__link').forEach((item) => {
        const active = item === link;
        item.classList.toggle('is-active', active);
        if (active) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
    });
  });

  document.querySelectorAll('#demo-attached-group .kiln-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#demo-attached-group .kiln-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // Async Loading Button
  const asyncBtn = document.getElementById('demo-btn-async');
  if (asyncBtn) {
    asyncBtn.addEventListener('click', () => {
      if (asyncBtn.classList.contains('is-loading')) return;
      asyncBtn.classList.add('is-loading');
      asyncBtn.disabled = true;
      window.setTimeout(() => {
        asyncBtn.classList.remove('is-loading');
        asyncBtn.disabled = false;
        window.KilnUI?.toast.show({ type: 'success', title: '缓存已刷新' });
      }, 900);
    });
  }

  // Input Search Clear Demo
  document.querySelectorAll('.kiln-search').forEach((box) => {
    const input = box.querySelector('input');
    const clear = box.querySelector('.kiln-search__clear');
    if (!input || !clear || input.id === 'delivery-search') return;
    const syncClear = () => { clear.hidden = !input.value; };
    input.addEventListener('input', syncClear);
    clear.addEventListener('click', () => {
      input.value = '';
      syncClear();
      input.focus();
    });
    syncClear();
  });

  // Listbox Live Value Mirror
  const liveListbox = document.getElementById('demo-listbox-live');
  const liveListboxOut = document.getElementById('demo-listbox-output');
  if (liveListbox && liveListboxOut) {
    liveListbox.addEventListener('change', () => {
      const text = liveListbox.selectedOptions[0]?.textContent?.trim() || liveListbox.value;
      liveListboxOut.textContent = `当前策略：${text}`;
    });
  }

  // Segmented View Switcher
  const viewSeg = document.getElementById('demo-segmented-view');
  const viewPanels = [...document.querySelectorAll('[data-seg-view]')];
  if (viewSeg && viewPanels.length) {
    viewSeg.addEventListener('kiln:change', (e) => {
      const val = e.detail.value;
      viewPanels.forEach((panel) => {
        panel.hidden = panel.dataset.segView !== val;
      });
    });
  }

  // Table Density, Adaptive Pagination & Unified Rich Detail Drawer (#demo-drawer)
  const demoDensity = document.getElementById('demo-density-toggle');
  const demoTable = document.getElementById('demo-table');
  if (demoDensity && demoTable) {
    demoDensity.addEventListener('click', () => {
      const compact = demoTable.dataset.density !== 'compact';
      demoTable.dataset.density = compact ? 'compact' : 'standard';
      demoDensity.setAttribute('aria-pressed', String(compact));
      demoDensity.textContent = compact ? '标准密度' : '紧凑密度';
    });
  }

  const demoPagination = document.getElementById('demo-table-pagination');
  const demoPageInfo = document.getElementById('demo-table-page-info');
  const richDrawer = document.getElementById('demo-drawer');

  function openRichJobDrawer(record, trigger) {
    if (!richDrawer || !record) return;
    const titleEl = document.getElementById('demo-drawer-title');
    const descEl = document.getElementById('demo-drawer-desc');
    const statusEl = document.getElementById('demo-drawer-status');
    const hookEl = document.getElementById('demo-drawer-hook');
    const afterStatusEl = document.getElementById('demo-drawer-after-status');
    const afterCountEl = document.getElementById('demo-drawer-after-count');
    const jsonEl = document.getElementById('demo-drawer-json');

    if (titleEl) titleEl.textContent = `${record.title} ${record.sub}`;
    if (descEl) descEl.textContent = `${record.http} · ${record.ms.toLocaleString()} ms`;
    if (statusEl) statusEl.innerHTML = `<span class="kiln-status kiln-status--${record.cls}">${record.status}</span>`;
    if (hookEl) hookEl.textContent = record.hook;
    if (afterStatusEl) afterStatusEl.textContent = record.status;
    if (afterCountEl) afterCountEl.textContent = record.items;
    if (jsonEl) jsonEl.textContent = JSON.stringify({ job: record.sub, ok: record.cls === 'success', latency_ms: record.ms }, null, 2);

    window.KilnUI?.drawer.open(richDrawer.id, trigger);
  }

  if (demoPagination && demoTable) {
    const pageData = {
      1: [
        { id: '101', title: '商品增量同步', sub: '#JOB-1042', cls: 'success', status: '已完成', ms: 142, http: 'HTTP 200', hook: 'catalog.item.updated', items: '14 件' },
        { id: '102', title: '图片格式转换', sub: '#JOB-1041', cls: 'warning', status: '重试中', ms: 1820, http: 'HTTP 429', hook: 'media.asset.uploaded', items: '6 件' },
        { id: '103', title: '过期缓存清理', sub: '#JOB-1040', cls: 'info', status: '队列中', ms: 58, http: '等待调度', hook: 'system.cache.gc', items: '0 件' },
      ],
      2: [
        { id: '104', title: '多语言词条校验', sub: '#JOB-1039', cls: 'success', status: '已完成', ms: 214, http: 'HTTP 200', hook: 'locale.bundle.verify', items: '128 条' },
        { id: '105', title: '站点地图重建', sub: '#JOB-1038', cls: 'success', status: '已完成', ms: 390, http: 'HTTP 200', hook: 'sitemap.index.rebuild', items: '420 页' },
        { id: '106', title: '订单回调重发', sub: '#JOB-1037', cls: 'danger', status: '失败', ms: 3004, http: 'HTTP 502', hook: 'order.paid.webhook', items: '0 单' },
      ],
    };
    let currentPage = 1;
    const renderTablePage = (pageNum) => {
      currentPage = pageNum;
      const tbody = demoTable.querySelector('tbody');
      if (tbody && pageData[pageNum]) {
        tbody.innerHTML = pageData[pageNum].map((r) => `<tr>
          <td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check value="${r.id}" aria-label="选择 ${r.sub}"></td>
          <th scope="row" class="kiln-table__primary"><strong>${r.title}</strong><span class="kiln-table__cell-sub">${r.sub}</span><span class="kiln-table__summary">${r.hook} · ${r.ms.toLocaleString()} ms</span></th>
          <td data-priority="2"><code>${r.hook}</code></td>
          <td class="kiln-table__status"><span class="kiln-status kiln-status--${r.cls}">${r.status}</span></td>
          <td class="kiln-table__value is-numeric" data-sort-value="${r.ms}">${r.ms.toLocaleString()}</td>
          <td class="is-actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-doc-job="${r.id}">详情</button></td>
        </tr>`).join('');
        demoTable.closest('[data-kiln-table-select]')?.dispatchEvent(new Event('kiln:table-sync'));
      }
      demoPagination.querySelectorAll('[data-page]').forEach((b) => {
        const active = Number(b.dataset.page) === pageNum;
        b.classList.toggle('is-active', active);
        if (active) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
      const prevBtn = demoPagination.querySelector('[data-page-dir="-1"]');
      const nextBtn = demoPagination.querySelector('[data-page-dir="1"]');
      if (prevBtn) prevBtn.disabled = pageNum <= 1;
      if (nextBtn) nextBtn.disabled = pageNum >= 2;
      if (demoPageInfo) demoPageInfo.textContent = `第 ${pageNum} / 2 页 · 共 6 条`;
    };
    demoTable.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-doc-job]');
      if (!trigger) return;
      const record = pageData[currentPage].find((job) => job.id === trigger.dataset.docJob);
      openRichJobDrawer(record, trigger);
    });
    renderTablePage(1);
    demoPagination.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.dataset.page) renderTablePage(Number(btn.dataset.page));
      else if (btn.dataset.pageDir) renderTablePage(Math.min(2, Math.max(1, currentPage + Number(btn.dataset.pageDir))));
    });
  }

  // Clickable Order Table -> Dynamic Dual-Canvas Drawer + Interactive Stepper
  const clickableTable = document.getElementById('demo-clickable-table');
  const dualDrawer = document.getElementById('demo-drawer-dual');
  if (clickableTable && dualDrawer) {
    const orderMap = {
      'MC-2026-0814': { id: '#MC-2026-0814', item: 'Aura 恒温花洒 · 2 件', customer: 'Elena Vance', amount: '$8,450', city: 'Beverly Hills, CA', banner: '银行转账待核销，确认到账后解锁排期。', step: 1 },
      'MC-2026-0811': { id: '#MC-2026-0811', item: '哑光黑龙头套装', customer: 'Marcus Chen', amount: '$3,290', city: 'Seattle, WA', banner: '款项已到账，等待预约上门量尺。', step: 1 },
      'MC-2026-0809': { id: '#MC-2026-0809', item: '定制岩板台盆 1200mm', customer: 'Claire Lin', amount: '$5,120', city: 'Austin, TX', banner: '量尺已完成，待客户确认深化图纸。', step: 2 },
      'MC-2026-0798': { id: '#MC-2026-0798', item: '全屋五金定制包', customer: 'Studio K', amount: '$14,600', city: 'New York, NY', banner: '全部批次已交付验收。', step: 3 },
    };

    const stepperItems = [...dualDrawer.querySelectorAll('.kiln-stepper__step')];
    const renderDualStep = (activeIdx) => {
      stepperItems.forEach((li, idx) => {
        const done = idx < activeIdx;
        const active = idx === activeIdx;
        li.classList.toggle('is-done', done);
        li.classList.toggle('is-active', active);
        li.classList.remove('is-warning');
        const badge = li.querySelector('.kiln-stepper__badge');
        if (badge) {
          badge.innerHTML = done
            ? '<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#check"></use></svg>'
            : String(idx + 1);
        }
      });
    };

    stepperItems.forEach((li, idx) => {
      li.querySelector('button')?.addEventListener('click', () => renderDualStep(idx));
    });

    clickableTable.addEventListener('click', (e) => {
      const row = e.target.closest('tr[data-order-id]');
      if (!row) return;
      const rec = orderMap[row.dataset.orderId];
      if (!rec) return;
      const t = document.getElementById('demo-drawer-dual-title');
      const d = document.getElementById('demo-drawer-dual-desc');
      const b = document.getElementById('demo-drawer-dual-banner');
      const c = document.getElementById('demo-drawer-dual-customer');
      const a = document.getElementById('demo-drawer-dual-amount');
      const city = document.getElementById('demo-drawer-dual-city');
      if (t) t.textContent = `订单 ${rec.id}`;
      if (d) d.textContent = rec.item;
      if (b) b.textContent = rec.banner;
      if (c) c.textContent = rec.customer;
      if (a) a.textContent = rec.amount;
      if (city) city.textContent = rec.city;
      renderDualStep(rec.step);
      window.KilnUI?.drawer.open('demo-drawer-dual', row);
    });
  }

  // Recoverable Empty State Demo
  const emptyStateBox = document.getElementById('demo-empty-state');
  const emptyRestoredBox = document.getElementById('demo-empty-restored');
  document.getElementById('demo-empty-restore')?.addEventListener('click', () => {
    if (emptyStateBox && emptyRestoredBox) {
      emptyStateBox.hidden = true;
      emptyRestoredBox.hidden = false;
    }
  });
  document.getElementById('demo-empty-clear')?.addEventListener('click', () => {
    if (emptyStateBox && emptyRestoredBox) {
      emptyRestoredBox.hidden = true;
      emptyStateBox.hidden = false;
    }
  });

  // Removable Tags Add
  const tagPool = document.getElementById('demo-tag-pool');
  const addTagBtn = document.getElementById('demo-tag-add');
  if (tagPool && addTagBtn) {
    const samples = ['order-paid', 'inventory-low', 'rest-api', 'daily-report', 'cache-purge', 'webhook'];
    let tagCursor = 0;
    addTagBtn.addEventListener('click', () => {
      const label = samples[tagCursor % samples.length];
      tagCursor += 1;
      const span = document.createElement('span');
      span.className = 'kiln-tag kiln-tag--primary';
      span.innerHTML = `<span>${label}</span><button type="button" class="kiln-tag__remove" data-kiln-tag-remove aria-label="移除 ${label}"><svg class="kiln-icon kiln-icon--sm"><use href="./dist/icons/kiln-ui.svg#x"></use></svg></button>`;
      tagPool.appendChild(span);
    });
  }

  // Progress & Loading Controller
  const loadingExample = document.getElementById('loading-example');
  if (loadingExample) {
    const region = loadingExample.querySelector('.kiln-loading-region');
    const records = region.querySelector('[data-load-content]');
    const skeleton = region.querySelector('[data-load-skeleton]');
    const overlay = region.querySelector('.kiln-loading-overlay');
    const status = loadingExample.querySelector('[data-load-status]');
    const failure = loadingExample.querySelector('[data-load-failure]');
    const retry = loadingExample.querySelector('[data-load-retry]');
    const loadButtons = [...loadingExample.querySelectorAll('[data-load-mode]')];
    let lastMode = 'first';

    async function previewLoad(mode, simulateError) {
      if (region.getAttribute('aria-busy') === 'true') return;
      lastMode = mode;
      const showSkeleton = mode === 'first' || records.hidden;
      region.setAttribute('aria-busy', 'true');
      loadButtons.forEach((button) => { button.disabled = true; });
      failure.disabled = true;
      retry.hidden = true;
      records.hidden = showSkeleton;
      skeleton.hidden = !showSkeleton;
      overlay.hidden = showSkeleton;
      region.querySelector('.kiln-table-wrap').inert = !showSkeleton;
      status.textContent = showSkeleton ? '正在读取同步队列…' : '正在刷新记录…';
      await new Promise((resolve) => window.setTimeout(resolve, 1100));
      skeleton.hidden = true;
      overlay.hidden = true;
      region.querySelector('.kiln-table-wrap').inert = false;
      records.hidden = simulateError && showSkeleton;
      region.setAttribute('aria-busy', 'false');
      loadButtons.forEach((button) => { button.disabled = false; });
      failure.disabled = false;
      retry.hidden = !simulateError;
      if (simulateError) {
        status.textContent = showSkeleton ? '读取失败，请重试。' : '刷新失败，已保留上次结果。';
        failure.checked = false;
      } else {
        status.textContent = '已更新，共 3 个任务。';
      }
    }

    loadButtons.forEach((button) => button.addEventListener('click', () => previewLoad(button.dataset.loadMode, failure.checked)));
    retry.addEventListener('click', () => previewLoad(lastMode, failure.checked));
  }

  const loadingScreenExample = document.getElementById('loading-screen-example');
  if (loadingScreenExample) {
    let demoUpdateTimer = null;
    let demoHideTimer = null;
    let escListenerBound = false;

    const clearScreenDemoTimers = () => {
      if (demoUpdateTimer != null) {
        window.clearTimeout(demoUpdateTimer);
        demoUpdateTimer = null;
      }
      if (demoHideTimer != null) {
        window.clearTimeout(demoHideTimer);
        demoHideTimer = null;
      }
    };

    const unbindScreenEsc = () => {
      if (!escListenerBound) return;
      document.removeEventListener('keydown', onScreenDemoEsc);
      escListenerBound = false;
    };

    const onScreenDemoEsc = (event) => {
      if (event.key !== 'Escape') return;
      clearScreenDemoTimers();
      window.KilnUI?.loading?.hide();
      unbindScreenEsc();
    };

    loadingScreenExample.querySelectorAll('[data-screen-demo]').forEach((button) => {
      button.addEventListener('click', () => {
        if (!window.KilnUI?.loading) return;
        clearScreenDemoTimers();
        window.KilnUI.configure({
          brand: { logo: 'docs/assets/logo-app-icon.svg', name: 'Kiln UI' },
        });
        const mode = button.dataset.screenDemo;
        if (mode === 'fallback') {
          window.KilnUI.loading.show({
            logo: false,
            text: '正在打开工作台…',
            hint: '未配置 Logo 时自动降级为大号旋转环',
          });
        } else if (mode === 'backdrop') {
          window.KilnUI.loading.show({
            backdrop: true,
            card: true,
            text: '正在切换工作区…',
            hint: '按 Esc 可提前关闭预览',
          });
        } else {
          window.KilnUI.loading.show({
            text: '正在打开工作台…',
            hint: '按 Esc 可提前关闭预览',
          });
        }
        if (!escListenerBound) {
          document.addEventListener('keydown', onScreenDemoEsc);
          escListenerBound = true;
        }
        demoUpdateTimer = window.setTimeout(() => {
          window.KilnUI.loading.update({ text: '即将进入工作台…' });
        }, 1200);
        demoHideTimer = window.setTimeout(() => {
          window.KilnUI.loading.hide();
          clearScreenDemoTimers();
          unbindScreenEsc();
        }, 2400);
      });
    });
  }

  // AI Effects Interactive Lab (KilnUI.aiStage + shimmer/cursor/reveal)
  const aiEffectsLab = document.getElementById('ai-effects-lab');
  if (aiEffectsLab) {
    const stageHost = document.getElementById('ai-effects-stage');
    const stageContent = document.getElementById('ai-effects-page-content');
    const btnAuto = document.getElementById('ai-btn-run-auto');
    const btnHold = document.getElementById('ai-btn-run-hold');
    const btnReveal = document.getElementById('ai-btn-trigger-reveal');
    const statusBadge = document.getElementById('ai-webgl-status');
    const streamBox = document.getElementById('ai-stream-preview');
    const streamStatus = document.getElementById('ai-stream-status');
    const btnStopStream = document.getElementById('ai-btn-stop-stream');
    const btnReplayStream = document.getElementById('ai-btn-replay-stream');
    const thoughtDemo = document.getElementById('ai-thought-demo');
    const thoughtLabel = document.getElementById('ai-thought-label');

    const aiState = {
      theme: 'light',
      palette: 'aurora',
      forceFallback: false,
      pageVersion: 'A',
      cursor: 'dot',
    };

    let activeStage = null;
    let activeStream = null;
    let streamRunning = false;
    let lastAutoReveal = false;
    let stageTimers = [];
    let streamTimers = [];

    const clearStageTimers = () => {
      stageTimers.forEach((id) => window.clearTimeout(id));
      stageTimers = [];
    };

    const clearStreamTimers = () => {
      streamTimers.forEach((id) => window.clearTimeout(id));
      streamTimers = [];
    };

    const setStreamBadge = (label, tone) => {
      if (!streamStatus) return;
      streamStatus.textContent = label;
      streamStatus.className = tone
        ? `kiln-badge kiln-badge--${tone} kiln-badge--sm`
        : 'kiln-badge kiln-badge--sm';
    };

    cleanupAiEffectsLab = () => {
      clearStageTimers();
      clearStreamTimers();
      streamRunning = false;
      if (activeStage) {
        activeStage.destroy();
        activeStage = null;
      }
      if (activeStream) {
        activeStream.destroy();
        activeStream = null;
      }
      if (btnReveal) btnReveal.hidden = true;
      if (btnStopStream) btnStopStream.hidden = true;
      if (thoughtDemo) thoughtDemo.open = false;
      if (thoughtLabel) {
        thoughtLabel.className = '';
        thoughtLabel.textContent = '已深度思考 1.8s';
      }
      setStreamBadge('已定稿', 'success');
    };

    const createAiPageA = () => {
      const root = document.createElement('div');
      root.className = 'docs-ai-page-a';
      root.dataset.version = 'A';

      const head = document.createElement('div');
      head.className = 'docs-ai-mock-head';
      const headCopy = document.createElement('div');
      const h = document.createElement('h3');
      h.className = 'docs-ai-mock-title';
      h.textContent = '版本 A · 营收增长驾驶舱';
      const sub = document.createElement('p');
      sub.className = 'docs-ai-mock-sub';
      sub.textContent = 'AI 自动生成的经营看板布局 · 近 30 日实时数据视图';
      headCopy.append(h, sub);
      const badge = document.createElement('span');
      badge.className = 'kiln-badge kiln-badge--success kiln-badge--sm';
      badge.textContent = '已生成 · v1';
      head.append(headCopy, badge);

      const kpis = document.createElement('div');
      kpis.className = 'docs-ai-mock-kpis';
      [
        ['净成交额', '¥ 482,640', '↑ 18.4% 环比增长'],
        ['支付转化率', '4.82%', '↑ 0.64% 较上月'],
        ['客单价', '¥ 1,286', '↑ 9.2% 会员复购'],
      ].forEach(([label, val, trend]) => {
        const card = document.createElement('div');
        card.className = 'docs-ai-mock-kpi';
        const l = document.createElement('div');
        l.className = 'docs-ai-mock-kpi-label';
        l.textContent = label;
        const v = document.createElement('div');
        v.className = 'docs-ai-mock-kpi-val';
        v.textContent = val;
        const t = document.createElement('div');
        t.className = 'docs-ai-mock-kpi-trend';
        t.textContent = trend;
        card.append(l, v, t);
        kpis.appendChild(card);
      });

      const split = document.createElement('div');
      split.className = 'docs-ai-mock-split';
      const chartPanel = document.createElement('div');
      chartPanel.className = 'docs-ai-mock-panel';
      const ct = document.createElement('strong');
      ct.className = 'docs-ai-mock-panel-title';
      ct.textContent = '近 10 日成交趋势';
      const bars = document.createElement('div');
      bars.className = 'docs-ai-bars';
      [
        ['12/15', 34], ['12/16', 48], ['12/17', 42], ['12/18', 66], ['12/19', 58],
        ['12/20', 74], ['12/21', 88], ['12/22', 79], ['12/23', 92], ['12/24', 86],
      ].forEach(([day, pct]) => {
        const col = document.createElement('div');
        col.className = 'docs-ai-bar-col';
        col.title = `${day} · 指数 ${pct}`;
        const bar = document.createElement('span');
        bar.style.height = `${pct}%`;
        const lbl = document.createElement('em');
        lbl.className = 'docs-ai-bar-label';
        lbl.textContent = day.slice(3);
        col.append(bar, lbl);
        bars.appendChild(col);
      });
      chartPanel.append(ct, bars);

      const chPanel = document.createElement('div');
      chPanel.className = 'docs-ai-mock-panel';
      const cht = document.createElement('strong');
      cht.className = 'docs-ai-mock-panel-title';
      cht.textContent = '主要来源渠道';
      const list = document.createElement('div');
      list.className = 'docs-ai-channel-list';
      [
        ['自然搜索', '41%'],
        ['AI 推荐流量', '24%'],
        ['会员邮件召回', '19%'],
        ['社群与转介绍', '16%'],
      ].forEach(([name, pct]) => {
        const row = document.createElement('div');
        row.className = 'docs-ai-channel-row';
        const n = document.createElement('span');
        n.textContent = name;
        const p = document.createElement('strong');
        p.className = 'kiln-num';
        p.textContent = pct;
        row.append(n, p);
        list.appendChild(row);
      });
      chPanel.append(cht, list);
      split.append(chartPanel, chPanel);
      root.append(head, kpis, split);
      return root;
    };

    const createAiPageB = () => {
      const root = document.createElement('div');
      root.className = 'docs-ai-page-b';
      root.dataset.version = 'B';

      const hero = document.createElement('div');
      hero.className = 'docs-ai-hero-b';
      const copy = document.createElement('div');
      const eye = document.createElement('span');
      eye.className = 'docs-ai-hero-eyebrow';
      eye.textContent = '版本 B · 新品发布专题';
      const t = document.createElement('h3');
      t.className = 'docs-ai-hero-title';
      t.textContent = '秋季新品发布专题页';
      const d = document.createElement('p');
      d.className = 'docs-ai-hero-desc';
      d.textContent = '在极光扫波完成 44% 瞬间无闪烁切换视图，默认沿用当前品牌主色与浅色背景。';
      copy.append(eye, t, d);
      const badge = document.createElement('span');
      badge.className = 'kiln-badge kiln-badge--info kiln-badge--sm';
      badge.textContent = '已生成 · v2';
      hero.append(copy, badge);

      const grid = document.createElement('div');
      grid.className = 'docs-ai-feature-grid';
      [
        ['新品核心卖点矩阵', '一屏讲清材质工艺、静音体验与续航参数。'],
        ['预约与发售时间轴', '预热、早鸟、现货阶段自动切换状态标签。'],
        ['渠道物料一键分发', '适配桌面官网与移动端分享卡片，保持品牌色一致。'],
      ].forEach(([title, desc]) => {
        const card = document.createElement('div');
        card.className = 'docs-ai-feature-card';
        const st = document.createElement('strong');
        st.textContent = title;
        const p = document.createElement('p');
        p.textContent = desc;
        card.append(st, p);
        grid.appendChild(card);
      });

      root.append(hero, grid);
      return root;
    };

    const renderAiPage = (version) => {
      aiState.pageVersion = version;
      stageContent?.replaceChildren(version === 'A' ? createAiPageA() : createAiPageB());
    };

    const detectWebGL2 = () => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2');
        if (!gl) return false;
        gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
        return true;
      } catch {
        return false;
      }
    };

    if (statusBadge) {
      const ok = detectWebGL2();
      statusBadge.hidden = ok;
      if (!ok) {
        statusBadge.textContent = 'CSS 降级模式';
        statusBadge.className = 'kiln-badge kiln-badge--warning kiln-badge--sm';
      }
    }

    const startAiBuild = (autoReveal) => {
      if (!stageHost || !window.KilnUI?.aiStage) return;
      clearStageTimers();
      lastAutoReveal = Boolean(autoReveal);
      const nextVersion = aiState.pageVersion === 'A' ? 'B' : 'A';
      const steps = [
        '正在解析业务需求与品牌视觉…',
        '正在规划响应式布局与品牌配色…',
        '正在执行安全与对比度自动体检…',
      ];
      activeStage = window.KilnUI.aiStage.mount(stageHost, {
        title: nextVersion === 'B' ? 'AI 正在构建新品发布专题页' : 'AI 正在重画营收增长驾驶舱',
        steps,
        theme: aiState.theme,
        palette: aiState.palette,
        forceFallback: aiState.forceFallback,
        onStop: () => {
          clearStageTimers();
          activeStage = null;
          if (btnReveal) btnReveal.hidden = true;
          window.KilnUI?.toast?.show({ type: 'info', title: '已停止本次 AI 构建' });
        },
      });
      if (btnReveal) btnReveal.hidden = false;
      stageTimers.push(window.setTimeout(() => activeStage?.setStep(steps[1]), 1100));
      stageTimers.push(window.setTimeout(() => activeStage?.setStep(steps[2]), 2200));
      if (autoReveal) {
        stageTimers.push(window.setTimeout(() => {
          if (!activeStage) return;
          const ctrl = activeStage;
          activeStage = null;
          if (btnReveal) btnReveal.hidden = true;
          ctrl.reveal(() => renderAiPage(nextVersion));
          window.KilnUI?.toast?.show({ type: 'success', title: `已揭幕切换至版本 ${nextVersion}` });
        }, 3200));
      }
    };

    aiEffectsLab.querySelectorAll('[data-ai-surface]').forEach((btn) => {
      btn.addEventListener('click', () => {
        aiState.theme = btn.dataset.aiSurface === 'dark' ? 'dark' : 'light';
        if (activeStage) startAiBuild(lastAutoReveal);
      });
    });

    aiEffectsLab.querySelectorAll('[data-ai-palette]').forEach((btn) => {
      btn.addEventListener('click', () => {
        aiState.palette = btn.dataset.aiPalette === 'brand' ? 'brand' : 'aurora';
        if (activeStage) startAiBuild(lastAutoReveal);
      });
    });

    document.getElementById('ai-toggle-fallback')?.addEventListener('change', (event) => {
      aiState.forceFallback = Boolean(event.target.checked);
      if (activeStage) startAiBuild(lastAutoReveal);
    });

    btnAuto?.addEventListener('click', () => startAiBuild(true));
    btnHold?.addEventListener('click', () => startAiBuild(false));
    btnReveal?.addEventListener('click', () => {
      if (!activeStage) return;
      clearStageTimers();
      const ctrl = activeStage;
      activeStage = null;
      btnReveal.hidden = true;
      const nextVersion = aiState.pageVersion === 'A' ? 'B' : 'A';
      ctrl.reveal(() => renderAiPage(nextVersion));
    });

    const STREAM_CHUNKS = [
      '### 本周核心诊断\n',
      '近 30 日店铺净成交额稳步增长 **18.4%**，',
      '但移动端详情页跳出率偏高，',
      '主要集中在首屏加载与价格对比区。\n\n',
      '- **首屏卖点收口**：将「低噪音与长续航」前移到标题下方一行，',
      '降低新访客阅读成本。\n',
      '- **统一主题强调**：主按钮沿用 `--kiln-primary` 单一高亮色，',
      '并通过 `KilnUI.aiStream()` 平滑吐出长诊断建议。\n',
      '- **参数区间透明化**：补充续航与噪音实测数值，',
      '提升高客单用户信任度。',
    ];

    const btnFlash = document.getElementById('ai-btn-trigger-flash');
    const flashTitle = document.getElementById('ai-flash-title');
    const flashSub = document.getElementById('ai-flash-sub');
    const aiEffectsPage = aiEffectsLab.closest('[data-doc-page]') || document;
    const flashItems = [...aiEffectsPage.querySelectorAll('[data-ai-flash-item]')];
    let flashVariant = 0;
    const FLASH_COPY = [
      ['岚物桌面加湿器 Pro', '静音恒湿 · 夜间安心睡眠'],
      ['岚物静音加湿器 Pro（28dB 低噪版）', '450mL/h 疾速恒湿 · 整夜 14h 长续航'],
    ];

    btnFlash?.addEventListener('click', () => {
      flashVariant = (flashVariant + 1) % FLASH_COPY.length;
      if (flashTitle) flashTitle.textContent = FLASH_COPY[flashVariant][0];
      if (flashSub) flashSub.textContent = FLASH_COPY[flashVariant][1];
      flashItems.forEach((item) => {
        item.classList.remove('kiln-ai-flash');
        void item.offsetWidth;
        item.classList.add('kiln-ai-flash');
        item.addEventListener('animationend', () => item.classList.remove('kiln-ai-flash'), { once: true });
      });
    });

    const renderStaticStream = () => {
      if (!streamBox || !window.KilnUI?.aiStream) return;
      clearStreamTimers();
      streamRunning = false;
      if (btnStopStream) btnStopStream.hidden = true;
      if (btnReplayStream) btnReplayStream.hidden = false;
      activeStream?.destroy();
      streamBox.replaceChildren();
      activeStream = window.KilnUI.aiStream(streamBox, { cursor: aiState.cursor });
      activeStream.push(STREAM_CHUNKS.join(''));
      activeStream.flush();
      setStreamBadge('已定稿', 'success');
    };

    const finishStreamNow = () => {
      if (!activeStream && !streamRunning) return;
      if (thoughtDemo) thoughtDemo.open = false;
      if (thoughtLabel) {
        thoughtLabel.className = '';
        thoughtLabel.textContent = '已深度思考 0.5s';
      }
      renderStaticStream();
      setStreamBadge('已跳过完成', 'success');
    };

    const playStreamDemo = () => {
      if (!streamBox || !window.KilnUI?.aiStream) return;
      clearStreamTimers();
      activeStream?.destroy();
      streamRunning = true;
      if (btnStopStream) btnStopStream.hidden = false;
      if (btnReplayStream) btnReplayStream.hidden = true;
      setStreamBadge('思考中…', 'info');
      if (thoughtDemo) {
        thoughtDemo.open = true;
      }
      if (thoughtLabel) {
        thoughtLabel.className = 'kiln-ai-shimmer';
        thoughtLabel.textContent = '正在深度思考…';
      }
      activeStream = window.KilnUI.aiStream(streamBox, {
        cursor: aiState.cursor,
        thinking: '正在结合近 30 天转化数据生成诊断结论…',
        onComplete: () => {
          streamRunning = false;
          if (btnStopStream) btnStopStream.hidden = true;
          if (btnReplayStream) btnReplayStream.hidden = false;
          setStreamBadge('生成完成', 'success');
        },
      });

      let at = 460;
      STREAM_CHUNKS.forEach((chunk, index) => {
        streamTimers.push(window.setTimeout(() => {
          if (index === 0) {
            setStreamBadge('流式输出中', 'info');
            if (thoughtDemo) thoughtDemo.open = false;
            if (thoughtLabel) {
              thoughtLabel.className = '';
              thoughtLabel.textContent = '已深度思考 0.5s';
            }
          }
          activeStream?.push(chunk);
          if (index === STREAM_CHUNKS.length - 1) {
            activeStream?.end();
          }
        }, at));
        at += index % 3 === 0 ? 250 : 190;
      });
    };

    btnStopStream?.addEventListener('click', finishStreamNow);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !streamRunning || currentSlug !== 'ai-effects') return;
      if (window.KilnUI?.modal?.getActive?.() || window.KilnUI?.drawer?.getActive?.()) return;
      finishStreamNow();
    });

    aiEffectsPage.querySelectorAll('[data-ai-cursor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.aiCursor;
        aiState.cursor = val === 'none' ? false : (val === 'bar' ? 'bar' : 'dot');
        playStreamDemo();
      });
    });

    btnReplayStream?.addEventListener('click', playStreamDemo);

    renderStaticStream();
    renderAiPage('A');
  }

  // OTP Interactive Lab
  const otpLab = document.getElementById('otp-lab');
  if (otpLab) {
    const otpEl = document.getElementById('otp-demo-main');
    const readout = document.getElementById('otp-demo-readout');
    const errEl = document.getElementById('otp-demo-error');
    const cells = otpEl ? Array.from(otpEl.querySelectorAll('.kiln-otp__cell')) : [];
    const setOtpCode = (code) => {
      if (!cells.length) return;
      cells.forEach((cell) => { cell.value = ''; });
      cells[0].value = code;
      cells[0].dispatchEvent(new Event('input', { bubbles: true }));
    };
    otpEl?.addEventListener('kiln:otp-change', (e) => {
      const value = e.detail?.value || '';
      if (readout) readout.textContent = JSON.stringify(value);
      if (value.length < cells.length && errEl) errEl.hidden = true;
    });
    otpEl?.addEventListener('kiln:otp-complete', (e) => {
      const value = e.detail?.value || '';
      if (value === '123456') {
        otpEl.classList.remove('is-invalid', 'is-shaking');
        otpEl.classList.add('is-valid');
        if (errEl) errEl.hidden = true;
        window.KilnUI?.toast?.show({ type: 'success', title: '验证码校验通过' });
      } else {
        otpEl.classList.remove('is-valid', 'is-shaking');
        void otpEl.offsetWidth;
        otpEl.classList.add('is-invalid', 'is-shaking');
        if (errEl) errEl.hidden = false;
      }
    });
    document.getElementById('otp-fill-valid')?.addEventListener('click', () => setOtpCode('123456'));
    document.getElementById('otp-fill-invalid')?.addEventListener('click', () => setOtpCode('654321'));
    document.getElementById('otp-fill-clear')?.addEventListener('click', () => {
      cells.forEach((cell) => { cell.value = ''; });
      otpEl?.classList.remove('is-valid', 'is-invalid', 'is-shaking');
      if (errEl) errEl.hidden = true;
      const hidden = otpEl?.querySelector('[data-kiln-otp-value]');
      if (hidden) hidden.value = '';
      if (readout) readout.textContent = '""';
      cells[0]?.focus?.();
    });
  }

  // BorderBeam Interactive Lab
  const beamLab = document.getElementById('border-beam-lab');
  if (beamLab) {
    const beamEl = document.getElementById('beam-lab-el');
    const beamBadge = document.getElementById('beam-lab-badge');
    const presets = {
      brand: { dual: false, color: '', end: '', duration: '5.5s', label: '5.5s · 品牌主色' },
      ai: { dual: false, color: 'var(--kiln-primary)', end: '#0ea5e9', duration: '4.5s', label: '4.5s · 品牌双色' },
      fast: { dual: false, color: '', end: '', duration: '3s', label: '3s · 极速单光束' },
      slow: { dual: false, color: '', end: '', duration: '8s', label: '8s · 慢速单光束' },
      dual: { dual: true, color: '#3b5bdb', end: '#0ea5e9', duration: '5s', label: '5s · 双光束对称' },
    };
    beamLab.querySelectorAll('[data-beam-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cfg = presets[btn.dataset.beamPreset] || presets.brand;
        beamEl.classList.toggle('kiln-border-beam--dual', cfg.dual);
        if (cfg.color) beamEl.style.setProperty('--kiln-beam-color', cfg.color);
        else beamEl.style.removeProperty('--kiln-beam-color');
        if (cfg.end) beamEl.style.setProperty('--kiln-beam-color-end', cfg.end);
        else beamEl.style.removeProperty('--kiln-beam-color-end');
        beamEl.style.setProperty('--kiln-beam-duration', cfg.duration);
        beamBadge.textContent = cfg.label;
      });
    });
  }

  // Config & Utils Interactive Lab
  const configLab = document.getElementById('config-lab');
  if (configLab) {
    const state = { locale: 'zh', toastPosition: 'top', card: false };
    const statusText = document.getElementById('config-status-text');
    let loadingTimer = null;

    const syncConfig = () => {
      window.KilnUI?.configure?.({
        locale: state.locale,
        toastPosition: state.toastPosition,
        brand: { logo: 'docs/assets/logo-app-icon.svg', name: 'Kiln UI', card: state.card },
      });
      if (statusText) {
        statusText.textContent = `当前：${state.locale === 'en' ? 'English (en)' : '中文 (zh)'} · ${state.toastPosition} · ${state.card ? '微卡底座' : '默认流光'}`;
      }
    };

    resetConfigLab = () => {
      if (loadingTimer != null) {
        window.clearTimeout(loadingTimer);
        loadingTimer = null;
        window.KilnUI?.loading?.hide?.();
      }
      if (state.locale !== 'zh' || state.toastPosition !== 'top' || state.card) {
        state.locale = 'zh';
        state.toastPosition = 'top';
        state.card = false;
        configLab.querySelectorAll('[data-config-locale]').forEach((btn) => {
          const active = btn.dataset.configLocale === 'zh';
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        configLab.querySelectorAll('[data-config-toast]').forEach((btn) => {
          const active = btn.dataset.configToast === 'top';
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        configLab.querySelectorAll('[data-config-card]').forEach((btn) => {
          const active = btn.dataset.configCard === 'false';
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        configLab.querySelectorAll('[data-kiln-segmented]').forEach((seg) => window.KilnUI?.init?.(seg));
        syncConfig();
      }
    };

    configLab.querySelectorAll('[data-config-locale]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.locale = btn.dataset.configLocale === 'en' ? 'en' : 'zh';
        syncConfig();
      });
    });
    configLab.querySelectorAll('[data-config-toast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.toastPosition = btn.dataset.configToast === 'bottom-right' ? 'bottom-right' : 'top';
        syncConfig();
      });
    });
    configLab.querySelectorAll('[data-config-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.card = btn.dataset.configCard === 'true';
        syncConfig();
      });
    });
    configLab.querySelector('[data-config-test="toast"]')?.addEventListener('click', () => {
      syncConfig();
      window.KilnUI?.toast?.show({
        type: 'success',
        title: state.locale === 'en' ? 'Configuration applied' : '全局配置已生效',
      });
    });
    configLab.querySelector('[data-config-test="confirm"]')?.addEventListener('click', (event) => {
      syncConfig();
      window.KilnUI?.confirm?.({
        title: state.locale === 'en' ? 'Apply global preset?' : '确认应用全局配置？',
        body: state.locale === 'en' ? 'Buttons below reflect the active locale dictionary.' : '下方确认与取消按钮自动跟随当前语言词典。',
      }, event.currentTarget);
    });
    configLab.querySelector('[data-config-test="loading"]')?.addEventListener('click', () => {
      syncConfig();
      if (loadingTimer != null) window.clearTimeout(loadingTimer);
      window.KilnUI?.loading?.show({
        text: state.locale === 'en' ? 'Opening workspace…' : '正在打开工作台…',
        hint: state.card
          ? (state.locale === 'en' ? 'Badge card mode enabled' : '已启用纯白微卡底座')
          : (state.locale === 'en' ? 'Default sheen mode enabled' : '已启用默认流光扫过'),
      });
      loadingTimer = window.setTimeout(() => {
        window.KilnUI?.loading?.hide();
        loadingTimer = null;
      }, 1800);
    });
    document.querySelector('[data-config-test="copy"]')?.addEventListener('click', () => {
      window.KilnUI?.copy?.('ORD-20261224-8841');
    });
  }

  // Popconfirm Interactive Demo
  const popconfirmDemo = document.getElementById('popconfirm-example');
  if (popconfirmDemo) {
    popconfirmDemo.addEventListener('kiln:popconfirm-confirm', (event) => {
      const label = event.detail?.trigger?.dataset?.itemName || '该条记录';
      window.KilnUI?.toast?.show({ type: 'success', title: `已确认操作：${label}` });
    });
    const impBtn = document.getElementById('demo-popconfirm-imperative');
    impBtn?.addEventListener('click', async () => {
      const ok = await window.KilnUI?.popconfirm?.(impBtn, {
        title: '确认重置当前筛选规则？',
        description: '重置后将恢复为系统默认筛选条件。',
        confirmLabel: '重置',
        cancelLabel: '取消',
        danger: true,
      });
      if (ok) {
        window.KilnUI?.toast?.show({ type: 'success', title: '筛选规则已重置' });
      }
    });
  }

  const liveProgWrap = document.getElementById('demo-live-progress');
  const liveProgBar = document.getElementById('demo-live-progress-bar');
  const liveProgText = document.getElementById('demo-live-progress-text');
  const liveProgStep = document.getElementById('demo-progress-step');
  const liveProgReset = document.getElementById('demo-progress-reset');
  if (liveProgWrap && liveProgBar && liveProgText) {
    let pct = 25;
    const syncProg = () => {
      liveProgBar.style.setProperty('--kiln-progress', `${pct}%`);
      liveProgBar.parentElement.setAttribute('aria-valuenow', String(pct));
      liveProgText.textContent = `${pct}%`;
      liveProgWrap.classList.toggle('kiln-progress--success', pct >= 100);
    };
    liveProgStep?.addEventListener('click', () => {
      pct = pct >= 100 ? 25 : Math.min(100, pct + 25);
      syncProg();
    });
    liveProgReset?.addEventListener('click', () => {
      pct = 0;
      syncProg();
    });
  }

  // Notice Dismiss & Restore
  const noticeStack = document.getElementById('demo-notice-stack');
  const noticeRestore = document.getElementById('demo-notice-restore');
  if (noticeStack && noticeRestore) {
    const initialNoticeHtml = noticeStack.innerHTML;
    noticeRestore.addEventListener('click', () => {
      noticeStack.innerHTML = initialNoticeHtml;
      window.KilnUI?.toast.show({ id: 'notice-reset', type: 'info', title: '已恢复横幅列表' });
    });
  }

  // Toast Demos
  document.getElementById('demo-toast-pos')?.addEventListener('kiln:change', (e) => {
    window.KilnUI.configure({ toastPosition: e.detail.value });
    window.KilnUI.toast.show({ type: 'info', title: e.detail.value === 'bottom-right' ? '已切换至右下角' : '已切换至顶部居中' });
  });
  document.getElementById('demo-toast-success')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'success', title: '设置已保存', message: '新规则已同步至后台队列。' });
  });
  document.getElementById('demo-toast-short')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'success', title: '已复制到剪贴板' });
  });
  document.getElementById('demo-toast-warning')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'warning', title: '配额接近上限', message: '本月同步次数已使用 88%。' });
  });
  document.getElementById('demo-toast-error')?.addEventListener('click', () => {
    const { toast } = window.KilnUI;
    let retrying = false;
    toast.show({
      id: 'demo-connection', type: 'error', title: '连接超时',
      action: {
        label: '重试', dismiss: false,
        onClick(item) {
          if (retrying) return;
          retrying = true;
          toast.update(item.id, { type: 'loading', title: '正在重新连接…' });
          window.setTimeout(() => {
            if (item.element.classList.contains('is-visible') && item.type === 'loading') {
              toast.update(item.id, { type: 'success', title: '连接已恢复' });
            }
          }, 1000);
        },
      },
    });
  });
  document.getElementById('demo-toast-loading')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ id: 'demo-sync', type: 'loading', title: '正在同步数据…' });
    window.setTimeout(() => {
      window.KilnUI.toast.update('demo-sync', { type: 'success', title: '同步完成', message: '共更新 18 条商品记录。' });
    }, 1100);
  });
  document.getElementById('demo-toast-queue')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'info', title: '步骤 1/2：已校验配置', duration: 1200 });
    window.KilnUI.toast.show({ type: 'success', title: '步骤 2/2：节点已生效', duration: 2400 });
  });

  // Confirm, Modal & Drawer Demos
  document.getElementById('demo-confirm-normal')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '重建商品索引？',
      body: '任务将在后台队列执行，不影响前台正常访问。',
      confirmLabel: '开始重建',
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已加入后台队列' });
  });

  document.getElementById('demo-confirm-multi')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '批量同步仓库库存',
      description: '华东主仓 SKU',
      icon: 'refresh-cw',
      body: '确认同步待处理商品库存？\n\n已锁定的活动库存不会被覆盖，已完成同步的记录不会重复执行。',
      confirmLabel: '开始同步',
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已启动库存同步任务' });
  });

  document.getElementById('demo-confirm-warning')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '覆盖当前映射规则？',
      description: '建议先导出当前配置备份',
      body: '导入的新配置文件将替换现有的 12 条自定义规则。',
      confirmLabel: '确认覆盖',
      warning: true,
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'warning', title: '已更新映射配置' });
  });

  document.getElementById('demo-confirm-danger')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '清空历史投递日志？',
      description: '此操作不可撤销。',
      body: '将永久删除近 90 天的全部回调记录。',
      confirmLabel: '确认清空',
      danger: true,
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已清空历史日志' });
  });

  document.getElementById('demo-confirm-verify')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '永久重置站点数据？',
      description: '此操作不可撤销。',
      icon: 'trash-2',
      body: '将清空当前站点的全部同步配置与队列缓存：',
      details: ['Webhook 投递明细（1,284 条）', '失败重试队列中的 4 条待处理任务'],
      verification: { label: '请输入 DELETE 以确认', code: 'DELETE' },
      confirmLabel: '永久重置',
      danger: true,
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已重置站点数据' });
  });

  document.getElementById('demo-prompt-rename')?.addEventListener('click', async (event) => {
    const name = await window.KilnUI.prompt({
      title: '重命名商品分组',
      description: '仅修改分组显示名称，不影响已关联的商品。',
      label: '新分组名称',
      placeholder: '例如：春季新品推荐',
      defaultValue: '春季上新',
      confirmLabel: '保存名称',
      validate: (value) => (value.trim().length < 2 ? '分组名称至少输入 2 个字符。' : true),
    }, event.currentTarget);
    if (name !== null) {
      window.KilnUI.toast.show({ type: 'success', title: '已重命名', message: `新名称：${name.trim()}` });
    }
  });

  document.getElementById('demo-guarded-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    window.KilnUI.forms.markClean(e.currentTarget);
    window.KilnUI.toast.show({ type: 'success', title: '设置已保存' });
  });

  const deliveryLog = document.getElementById('delivery-log');
  if (deliveryLog) {
    const deliverySearch = document.getElementById('delivery-search');
    const failedOnly = document.getElementById('delivery-failed');
    const deliveryRows = [...deliveryLog.querySelectorAll('tbody tr')];
    const deliveryTable = document.getElementById('delivery-results');
    const deliveryEmpty = document.getElementById('delivery-empty');
    const deliveryCount = document.getElementById('delivery-count');

    function filterDeliveries() {
      const query = deliverySearch.value.trim().toLowerCase();
      let visible = 0;
      for (const row of deliveryRows) {
        row.hidden = (failedOnly.checked && row.dataset.result !== 'failed') ||
          !row.textContent.toLowerCase().includes(query);
        if (!row.hidden) visible += 1;
      }
      deliveryTable.hidden = visible === 0;
      deliveryEmpty.hidden = visible > 0;
      deliveryCount.textContent = `显示 ${visible} / ${deliveryRows.length} 条`;
    }

    function resetDeliveries() {
      failedOnly.checked = false;
      deliverySearch.value = '';
      deliverySearch.dispatchEvent(new Event('input', { bubbles: true }));
    }

    deliverySearch.addEventListener('input', filterDeliveries);
    failedOnly.addEventListener('change', filterDeliveries);
    deliveryLog.addEventListener('kiln:modal-open', resetDeliveries);
    document.getElementById('delivery-reset')?.addEventListener('click', () => {
      resetDeliveries();
      deliverySearch.focus();
    });
  }

  document.getElementById('demo-modal-save')?.addEventListener('click', () => {
    const form = document.getElementById('demo-modal-form');
    if (form) window.KilnUI.forms.markClean(form);
    window.KilnUI.modal.close();
    window.KilnUI.toast.show({ type: 'success', title: '订阅已保存' });
  });

  document.getElementById('demo-drawer-save')?.addEventListener('click', () => {
    window.KilnUI.drawer.close();
    window.KilnUI.toast.show({ type: 'success', title: '已触发重新执行' });
  });

  // SEO SERP Device Switcher & Sticky Save Bar
  document.getElementById('demo-serp-device')?.addEventListener('kiln:change', (e) => {
    const card = document.getElementById('demo-serp-card');
    if (card) card.dataset.device = e.detail.value;
  });

  document.getElementById('demo-savebar-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    window.KilnUI.forms.markClean(e.currentTarget);
    window.KilnUI.toast.show({ type: 'success', title: '元数据配置已保存' });
  });

  // Editor Bar Scroll State Toggle
  const editor = document.getElementById('demo-editor');
  if (editor) {
    editor.addEventListener('kiln:dirty-change', (e) => {
      editor.querySelector('.kiln-dirty-dot').hidden = !e.detail.dirty;
      editor.querySelector('[type="submit"]').disabled = !e.detail.dirty;
    });
    editor.addEventListener('submit', (e) => {
      e.preventDefault();
      window.KilnUI.forms.markClean(editor);
      window.KilnUI.toast.show({ type: 'success', title: '商品配置已保存' });
    });
  }
  document.getElementById('demo-editor-bar-toggle')?.addEventListener('click', (e) => {
    const bar = document.getElementById('demo-editor-bar');
    if (!bar) return;
    const scrolled = bar.classList.toggle('is-scrolled');
    e.currentTarget.textContent = scrolled ? '恢复常态' : '预览吸顶态';
  });

  // Card-Top Status Tabs + Clickable Table Filter
  document.getElementById('demo-card-tabs')?.addEventListener('kiln:change', (e) => {
    const status = e.detail?.value || 'all';
    const table = document.getElementById('demo-clickable-table');
    if (!table) return;
    table.querySelectorAll('tbody tr').forEach((row) => {
      row.hidden = status !== 'all' && row.dataset.status !== status;
    });
  });

  // Product Gallery & Lightbox
  const gallery = document.getElementById('demo-gallery-grid');
  if (gallery) {
    const cover = gallery.querySelector('.kiln-gallery-tile__badge');
    const restore = gallery.querySelector('.kiln-gallery-add');
    const empty = document.getElementById('demo-gallery-empty');
    const removed = [];
    function syncGallery() {
      const tiles = gallery.querySelectorAll('.kiln-gallery-tile');
      gallery.hidden = !tiles.length;
      empty.hidden = !!tiles.length;
      restore.hidden = !removed.length;
      document.getElementById('demo-lightbox-btn').disabled = !tiles.length;
      if (tiles.length) tiles[0].prepend(cover);
      tiles.forEach((tile, index) => {
        tile.querySelector('.kiln-gallery-tile__action').hidden = index === 0;
      });
    }
    gallery.addEventListener('click', (e) => {
      const tile = e.target.closest('.kiln-gallery-tile');
      if (!tile) return;
      if (e.target.closest('.kiln-gallery-tile__del')) {
        removed.push(tile);
        tile.remove();
      } else if (e.target.closest('.kiln-gallery-tile__action')) {
        gallery.prepend(tile);
      } else return;
      syncGallery();
    });
    restore.addEventListener('click', () => {
      restore.before(removed.pop());
      syncGallery();
    });
    empty.addEventListener('click', () => {
      restore.before(...removed.splice(0));
      syncGallery();
    });
  }
  document.getElementById('demo-lightbox-btn')?.addEventListener('click', () => {
    const tiles = [...document.querySelectorAll('#demo-gallery-grid [data-kiln-lightbox]')];
    const items = tiles.map((el) => ({
      src: el.getAttribute('data-kiln-lightbox') || el.querySelector('img')?.getAttribute('src') || '',
      caption: el.getAttribute('data-kiln-lightbox-caption') || el.querySelector('img')?.getAttribute('alt') || '',
    })).filter((it) => it.src);
    if (items.length) window.KilnUI.lightbox.open(items, 0);
  });

  // Phone Preview Gallery Thumbnails & Live Field Sync
  document.querySelectorAll('[data-demo-phone-gallery]').forEach((phoneGallery) => {
    const mainImg = phoneGallery.querySelector('[data-gallery-main]');
    const tagEl = phoneGallery.querySelector('.kiln-phone-gallery__tag');
    const thumbs = [...phoneGallery.querySelectorAll('[data-gallery-thumb]')];
    thumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const img = btn.querySelector('img');
        if (mainImg && img) {
          mainImg.src = img.src;
          mainImg.alt = img.alt || '';
        }
        if (tagEl && btn.dataset.galleryThumb) {
          tagEl.textContent = btn.dataset.galleryThumb;
        }
        thumbs.forEach((t) => t.classList.toggle('is-active', t === btn));
      });
    });
  });

  document.querySelectorAll('.kiln-phone__dock-cta').forEach((cta) => {
    cta.addEventListener('click', () => {
      window.KilnUI?.toast.show({ type: 'info', title: '预览交互已触发' });
    });
  });

  // AI Field Demo (#input)
  document.addEventListener('kiln:ai-trigger', (event) => {
    const { action, field, input } = event.detail || {};
    if (!field || !input || !window.KilnUI?.aiField) return;
    window.KilnUI.aiField.setLoading(field, true);
    window.setTimeout(() => {
      const isTextarea = input.tagName === 'TEXTAREA';
      let result = 'Aura 哑光黑全铜恒温花洒套装';
      if (isTextarea && action === 'translate') {
        result = 'Solid brass thermostatic shower set in matte black. Stable water temperature, smudge-resistant finish, with scheduled on-site installation.';
      } else if (isTextarea) {
        result = '全铜恒温阀芯稳控水温，告别忽冷忽热；哑光黑防指纹涂层易打理，下单即享预约上门安装。';
      }
      window.KilnUI.aiField.setLoading(field, false);
      window.KilnUI.aiField.applyResult(field, result);
      window.KilnUI.toast.show({ type: 'success', title: '已应用 AI 改写，可点击撤销还原' });
    }, 550);
  });

  const bindText = (inputId, targetId, format) => {
    const input = document.getElementById(inputId);
    const target = document.getElementById(targetId);
    if (!input || !target) return;
    input.addEventListener('input', () => {
      target.textContent = format ? format(input.value) : input.value;
    });
  };
  bindText('demo-preview-title-input', 'demo-preview-title');
  bindText('demo-preview-tag-input', 'demo-preview-tag');
  bindText('demo-preview-desc-input', 'demo-preview-desc');
  bindText('demo-preview-price-input', 'demo-preview-price', (v) => {
    const num = Number(v);
    return Number.isFinite(num) ? `$${num.toLocaleString('en-US')}` : '$0';
  });

  // Zero-Clutter Component HTML Drawer Viewer (1 button in page header + hover-only card icon)
  const nonComponentPages = new Set(['overview', 'choose', 'ai', 'tokens', 'icons', 'credits', 'sponsor']);
  const CLEAN_BOOLEAN_ATTR_RE = /\s(data-kiln-[a-z0-9-]+|hidden|open|inert|disabled|readonly|multiple|required|checked|selected|novalidate)=""/gi;

  function cleanHtmlMarkup(html) {
    return html.replace(CLEAN_BOOLEAN_ATTR_RE, ' $1');
  }

  function dedentHtml(raw) {
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    if (!lines.length) return '';

    const literalLine = new Array(lines.length).fill(false);
    let preDepth = 0;
    for (let i = 0; i < lines.length; i += 1) {
      if (preDepth > 0) literalLine[i] = true;
      const opens = (lines[i].match(/<(?:pre|textarea)\b[^>]*>/gi) || []).length;
      const closes = (lines[i].match(/<\/(?:pre|textarea)\s*>/gi) || []).length;
      preDepth = Math.max(0, preDepth + opens - closes);
    }

    const startIdx = (lines.length > 1 && /^\S/.test(lines[0])) ? 1 : 0;
    let minIndent = Infinity;
    for (let i = startIdx; i < lines.length; i += 1) {
      if (literalLine[i] || !lines[i].trim()) continue;
      const m = lines[i].match(/^(\s*)/);
      if (m && m[1].length < minIndent) minIndent = m[1].length;
    }
    if (!Number.isFinite(minIndent) || minIndent <= 0) {
      return lines.join('\n').replace(/\n{3,}/g, '\n\n');
    }
    const stripped = lines.map((l, idx) => {
      if (idx < startIdx || literalLine[idx]) return l;
      return l.trim() ? l.slice(minIndent) : '';
    });
    return stripped.join('\n').replace(/\n{3,}/g, '\n\n');
  }

  const SAFE_INLINE_STYLE_PROP = /^(?:--[a-z0-9-]+|width|background(?:-color)?)$/i;
  const RUNTIME_AUTO_ID_RE = /^kiln-(?:listbox|combobox|dropdown|popover|tooltip|date-range|tab|panel)-/;
  const ID_REF_ATTRS = [
    'for',
    'form',
    'aria-controls',
    'aria-labelledby',
    'aria-describedby',
    'data-kiln-modal-open',
    'data-kiln-drawer-open',
    'data-kiln-meter-for',
  ];

  function sanitizeInlineStyle(rawStyle) {
    if (!rawStyle) return '';
    const kept = rawStyle
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .filter((decl) => {
        const idx = decl.indexOf(':');
        if (idx === -1) return false;
        const prop = decl.slice(0, idx).trim();
        return SAFE_INLINE_STYLE_PROP.test(prop);
      });
    return kept.join('; ');
  }

  function sanitizeClone(node, referencedDemoIds = null) {
    node.querySelectorAll('.docs-card-code-btn, .docs-page-code-btn, .kiln-doc-crumb').forEach((el) => el.remove());

    // Restore teleported dropdown / popover panels so copied HTML remains complete after opening
    node.querySelectorAll('[data-kiln-dropdown], [data-kiln-popover]').forEach((wrap) => {
      const isDropdown = wrap.hasAttribute('data-kiln-dropdown');
      const panelSel = isDropdown ? '[data-kiln-dropdown-menu], .kiln-dropdown__menu' : '[data-kiln-popover-panel], .kiln-popover__panel';
      if (!wrap.querySelector(panelSel)) {
        const trig = wrap.querySelector('[aria-controls]');
        const ctrlId = trig?.getAttribute('aria-controls');
        const teleported = ctrlId ? document.getElementById(ctrlId) : null;
        if (teleported) {
          const restored = teleported.cloneNode(true);
          restored.classList.remove('is-open');
          restored.hidden = true;
          restored.removeAttribute('style');
          wrap.appendChild(restored);
        }
      }
      const trig = wrap.querySelector('[data-kiln-dropdown-trigger], [data-kiln-popover-trigger]');
      if (trig && trig.getAttribute('aria-expanded') === 'true') {
        trig.setAttribute('aria-expanded', 'false');
      }
    });

    // Unwrap hydrated Listbox / Combobox back to clean declarative <select>
    node.querySelectorAll('.kiln-listbox, .kiln-combobox').forEach((wrap) => {
      const sel = wrap.querySelector(':scope > select');
      if (sel) {
        sel.removeAttribute('aria-hidden');
        sel.removeAttribute('tabindex');
        wrap.replaceWith(sel);
      }
    });

    // Strip hydrated Date Range controls back to declarative <input data-kiln-date-start/end>
    node.querySelectorAll('[data-kiln-date-range]').forEach((wrap) => {
      wrap.querySelectorAll('.kiln-date-range__trigger, .kiln-date-range__clear').forEach((el) => el.remove());
      wrap.querySelectorAll('[data-kiln-date-start], [data-kiln-date-end]').forEach((inp) => {
        inp.removeAttribute('aria-hidden');
        inp.removeAttribute('tabindex');
      });
    });

    node.querySelectorAll(
      '[data-kiln-tag-input] .kiln-tag[data-tag-val], [data-kiln-tag-input] [data-kiln-tag-undo], [data-kiln-tag-input] .kiln-tag-input__chip, [data-kiln-combobox] .kiln-combobox__chip, .kiln-color__guard, .kiln-card__tabs-thumb, .kiln-segmented__thumb, .kiln-tabs__ink'
    ).forEach((el) => el.remove());

    const all = [node, ...node.querySelectorAll('*')];
    const refIds = referencedDemoIds || new Set();
    if (!referencedDemoIds) {
      for (const el of all) {
        if (!el.attributes) continue;
        for (const attrName of ID_REF_ATTRS) {
          const val = el.getAttribute(attrName);
          if (!val) continue;
          val.split(/\s+/).forEach((token) => {
            if (token.startsWith('demo-')) refIds.add(token);
          });
        }
      }
    }

    for (const el of all) {
      if (!el.attributes) continue;
      el.classList?.remove('has-thumb', 'has-ink');
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase();
        if (
          /^on[a-z]+$/.test(name) ||
          /^data-kiln-.*-ready$/.test(name) ||
          ['data-kiln-rm-bound', 'data-tag-val', 'data-kiln-orig-icon', 'data-dirty', 'data-state', 'data-placement'].includes(name)
        ) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (name === 'id' && RUNTIME_AUTO_ID_RE.test(attr.value)) {
          el.removeAttribute('id');
          continue;
        }
        if (['aria-controls', 'aria-labelledby', 'aria-describedby'].includes(name)) {
          const keptTokens = attr.value.split(/\s+/).filter((tok) => tok && !RUNTIME_AUTO_ID_RE.test(tok));
          if (!keptTokens.length) {
            el.removeAttribute(attr.name);
            continue;
          }
          if (keptTokens.join(' ') !== attr.value) {
            el.setAttribute(attr.name, keptTokens.join(' '));
          }
        }
        if (name === 'style') {
          const cleanStyle = sanitizeInlineStyle(attr.value);
          if (cleanStyle) el.setAttribute('style', cleanStyle);
          else el.removeAttribute('style');
          continue;
        }
        const curVal = el.getAttribute(attr.name) ?? attr.value;
        if (name === 'id' && curVal.startsWith('demo-')) {
          if (refIds.has(curVal)) el.setAttribute('id', curVal.slice(5));
          else el.removeAttribute('id');
          continue;
        }
        if (ID_REF_ATTRS.includes(name) && curVal.includes('demo-')) {
          const rewritten = curVal
            .split(/\s+/)
            .map((token) => (token.startsWith('demo-') ? token.slice(5) : token))
            .join(' ');
          el.setAttribute(attr.name, rewritten);
        }
      }
      if (el.classList?.contains('kiln-card__actions') && el.childElementCount === 0) {
        el.remove();
      }
    }
    return node;
  }

  function extractCleanDemoHtml(targetEl) {
    const overlayIds = new Set();
    targetEl.querySelectorAll('[data-kiln-modal-open], [data-kiln-drawer-open]').forEach((btn) => {
      const id = btn.getAttribute('data-kiln-modal-open') || btn.getAttribute('data-kiln-drawer-open');
      if (id && id !== 'docs-md-drawer') overlayIds.add(id);
    });

    const clone = sanitizeClone(targetEl.cloneNode(true));
    let html = '';
    if (clone.classList?.contains('docs-app-frame') || clone.classList?.contains('docs-workbench-frame')) {
      html = dedentHtml(clone.innerHTML);
    } else if (clone.classList?.contains('kiln-card')) {
      const demoBody = clone.querySelector(':scope > .kiln-card__body.kiln-demo');
      const hasFoot = clone.querySelector(':scope > .kiln-card__foot');
      if (demoBody && !hasFoot) {
        const rows = [...demoBody.querySelectorAll(':scope > .kiln-demo__row')];
        html = rows.length
          ? rows.map((r) => dedentHtml(r.innerHTML)).join('\n\n')
          : dedentHtml(demoBody.innerHTML);
      } else {
        html = dedentHtml(clone.outerHTML);
      }
    } else {
      html = dedentHtml(clone.outerHTML);
    }

    const overlaySnippets = [];
    overlayIds.forEach((id) => {
      const ov = document.getElementById(id);
      if (!ov) return;
      const ovRefIds = new Set(id.startsWith('demo-') ? [id] : []);
      ov.querySelectorAll('*').forEach((el) => {
        for (const attrName of ID_REF_ATTRS) {
          const val = el.getAttribute(attrName);
          if (!val) continue;
          val.split(/\s+/).forEach((token) => {
            if (token.startsWith('demo-')) ovRefIds.add(token);
          });
        }
      });
      const ovClone = sanitizeClone(ov.cloneNode(true), ovRefIds);
      ovClone.classList.remove('is-open');
      ovClone.setAttribute('aria-hidden', 'true');
      ovClone.setAttribute('inert', '');
      overlaySnippets.push(dedentHtml(ovClone.outerHTML));
    });
    if (overlaySnippets.length) {
      html += '\n\n<!-- 对应弹层容器（置于页面底部复用） -->\n' + overlaySnippets.join('\n\n');
    }
    return cleanHtmlMarkup(html);
  }

  function openHtmlDrawer(titleText, subtitlePath, codeText, triggerEl, segments) {
    if (!mdDrawer || !mdBody) return;
    if (mdTitle) mdTitle.textContent = titleText;
    if (mdPath) {
      mdPath.textContent = subtitlePath || '';
      if (mdPath.parentElement) mdPath.parentElement.hidden = true;
    }
    if (mdCopyPath) mdCopyPath.hidden = true;
    currentDrawerRawText = String(codeText ?? '');
    if (Array.isArray(segments) && segments.length >= 2) {
      mdBody.classList.remove('docs-md-pre--wrap');
      mdBody.innerHTML = '';
      segments.forEach((seg, idx) => {
        const head = document.createElement('div');
        head.className = 'docs-md-seg-head';
        const titleSpan = document.createElement('span');
        titleSpan.textContent = `${idx + 1}. ${seg.label}`;
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'kiln-btn kiln-btn--secondary kiln-btn--sm';
        copyBtn.textContent = '复制此段';
        copyBtn.addEventListener('click', () => {
          window.KilnUI?.copy(seg.code, { successMessage: `已复制「${seg.label}」HTML` });
        });
        head.append(titleSpan, copyBtn);
        const pre = document.createElement('div');
        pre.className = 'docs-md-seg-pre';
        pre.innerHTML = highlightCode(seg.code, 'html');
        mdBody.append(head, pre);
      });
    } else {
      renderDrawerCode(codeText, 'html');
    }
    mdDrawer.dataset.mode = 'html';
    mdDrawer.dataset.currentPath = '';
    window.KilnUI?.drawer.open(mdDrawer.id, triggerEl);
  }

  function collectPageDemoBlocks(page) {
    const slug = page.dataset.docPage || '';
    if (slug === 'shell') {
      const appFrame = page.querySelector('.docs-app-frame');
      const out = appFrame ? [{ label: '独立后台外壳', el: appFrame }] : [];
      page.querySelectorAll('[data-shell-target]').forEach((pane) => {
        const inner = pane.querySelector('.docs-preview-window__canvas') || pane;
        out.push({ label: pane.dataset.shellLabel || '页头', el: inner });
      });
      return out;
    }
    const items = [];
    page.querySelectorAll('.kiln-card').forEach((card, idx) => {
      if (card.closest('.docs-app-frame, .docs-workbench-frame')) return;
      if (card.querySelector('[data-doc-lab]')) return;
      const label = card.querySelector(':scope > .kiln-card__head .kiln-card__title')?.textContent?.trim()
        || card.getAttribute('aria-label')
        || `示例 ${idx + 1}`;
      items.push({ label, el: card, card });
    });
    const standalone = [
      ...page.querySelectorAll(':scope > .docs-workbench-frame, :scope > .kiln-disclosure-group, :scope > .kiln-stat-grid, :scope > .kiln-serp, :scope > form.kiln-stack'),
      ...(slug === 'diff-log' || slug === 'notice' || slug === 'serp' ? [...page.querySelectorAll(':scope > .kiln-stack')] : []),
    ];
    standalone.forEach((el, idx) => {
      const prevEl = el.previousElementSibling;
      const prevTitleEl = prevEl?.matches?.('.kiln-doc-section-title')
        ? prevEl
        : prevEl?.querySelector?.('.kiln-doc-section-title');
      const prevH2 = prevTitleEl ? prevTitleEl.textContent.trim() : `结构片段 ${idx + 1}`;
      items.push({ label: prevH2, el });
    });
    return items;
  }

  pages.forEach((page) => {
    const slug = page.dataset.docPage || '';
    if (nonComponentPages.has(slug)) return;

    const blocks = collectPageDemoBlocks(page);
    if (!blocks.length) return;

    // 1. Single quiet "HTML" button in page header (.kiln-doc-head)
    const docHead = page.querySelector(':scope > .kiln-doc-head');
    if (docHead) {
      const pageBtn = document.createElement('button');
      pageBtn.type = 'button';
      pageBtn.className = 'kiln-btn kiln-btn--secondary kiln-btn--sm docs-page-code-btn';
      pageBtn.innerHTML = '<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#code"></use></svg><span>HTML</span>';
      pageBtn.addEventListener('click', () => {
        const segments = blocks.map((b) => ({ label: b.label, code: extractCleanDemoHtml(b.el) }));
        const combined = segments.length === 1
          ? segments[0].code
          : segments.map((s) => `<!-- ${s.label} -->\n${s.code}`).join('\n\n');
        openHtmlDrawer(`${page.dataset.docTitle || slug} · HTML`, '', combined, pageBtn, segments);
      });

      if (docHead.children.length >= 2) {
        const rightWrap = document.createElement('div');
        rightWrap.className = 'kiln-cluster kiln-cluster--sm';
        while (docHead.children.length > 1) {
          rightWrap.appendChild(docHead.children[1]);
        }
        rightWrap.appendChild(pageBtn);
        docHead.appendChild(rightWrap);
      } else {
        docHead.appendChild(pageBtn);
      }
    }

    // 2. Hover-only subtle icon button on individual headed cards when a page has >= 2 demo blocks
    if (blocks.length >= 2) {
      blocks.forEach((b) => {
        const head = b.card?.querySelector(':scope > .kiln-card__head');
        if (!head) return;
        const iconBtn = document.createElement('button');
        iconBtn.type = 'button';
        iconBtn.className = 'kiln-btn kiln-btn--ghost kiln-btn--icon kiln-btn--sm docs-card-code-btn';
        iconBtn.title = `查看「${b.label}」HTML`;
        iconBtn.setAttribute('aria-label', `查看「${b.label}」HTML`);
        iconBtn.innerHTML = '<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#code"></use></svg>';
        iconBtn.addEventListener('click', () => {
          openHtmlDrawer(b.label, `docs.html#${slug}`, extractCleanDemoHtml(b.el), iconBtn);
        });

        const actions = head.querySelector(':scope > .kiln-card__actions');
        if (actions) {
          actions.appendChild(iconBtn);
        } else if (head.children.length >= 2) {
          const wrap = document.createElement('div');
          wrap.className = 'kiln-card__actions';
          while (head.children.length > 1) {
            wrap.appendChild(head.children[1]);
          }
          wrap.appendChild(iconBtn);
          head.appendChild(wrap);
        } else {
          head.appendChild(iconBtn);
        }
      });
    }
  });

  // Pagination interactive demo
  const pgDemo = document.getElementById('demo-pagination-nav');
  const pgStatus = document.getElementById('demo-pagination-status');
  const pgJump = document.getElementById('demo-pagination-jump');
  if (pgDemo) {
    let pgCurrent = 2;
    const pgTotal = 12;
    const syncPg = (next) => {
      pgCurrent = Math.max(1, Math.min(pgTotal, Number(next) || 1));
      pgDemo.querySelectorAll('[data-demo-page]').forEach((btn) => {
        const val = Number(btn.dataset.demoPage);
        const active = val === pgCurrent;
        btn.classList.toggle('is-active', active);
        if (active) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      const prevBtn = pgDemo.querySelector('[data-demo-page-step="-1"]');
      const nextBtn = pgDemo.querySelector('[data-demo-page-step="1"]');
      if (prevBtn) prevBtn.disabled = pgCurrent <= 1;
      if (nextBtn) nextBtn.disabled = pgCurrent >= pgTotal;
      if (pgStatus) pgStatus.textContent = `当前第 ${pgCurrent} / ${pgTotal} 页`;
      if (pgJump) pgJump.value = String(pgCurrent);
    };
    pgDemo.addEventListener('click', (e) => {
      const pBtn = e.target.closest('[data-demo-page]');
      if (pBtn) { syncPg(pBtn.dataset.demoPage); return; }
      const sBtn = e.target.closest('[data-demo-page-step]');
      if (sBtn && !sBtn.disabled) syncPg(pgCurrent + Number(sBtn.dataset.demoPageStep));
    });
    pgJump?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        syncPg(pgJump.value);
      }
    });
  }

  // Watermark interactive lab
  const wmStage = document.getElementById('demo-watermark-stage');
  if (wmStage && window.KilnUI?.watermark) {
    let wmHandle = window.KilnUI.watermark.mount(wmStage, {
      text: 'Kiln UI 内部资料',
      sub: '林溪 · 仅限内部核对',
      opacity: 0.12,
      gap: 180,
    });
    const wmText = document.getElementById('demo-wm-text');
    const wmSub = document.getElementById('demo-wm-sub');
    const wmOpacity = document.getElementById('demo-wm-opacity');
    const updateWm = () => {
      wmHandle.update({
        text: wmText?.value || 'Kiln UI',
        sub: wmSub?.value || '',
        opacity: Number(wmOpacity?.value || 0.12),
      });
    };
    wmText?.addEventListener('input', updateWm);
    wmSub?.addEventListener('input', updateWm);
    wmOpacity?.addEventListener('input', updateWm);
    document.getElementById('demo-wm-tamper')?.addEventListener('click', () => {
      wmStage.querySelector('.kiln-watermark-layer')?.remove();
      window.KilnUI.toast.show({ type: 'info', title: '已尝试移除水印节点，观察自动恢复' });
    });
  }

  // First-visit boot splash screen dismissal (once per session, respects reduced-motion)
  const bootScreen = document.getElementById('docs-boot-screen');
  if (bootScreen) {
    if (document.documentElement.hasAttribute('data-doc-booted') || reducedMotion()) {
      bootScreen.remove();
    } else {
      try { sessionStorage.setItem('kiln-docs-booted', '1'); } catch {}
      const elapsed = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : 520;
      const wait = Math.max(0, 520 - elapsed);
      window.setTimeout(() => {
        bootScreen.classList.add('is-leaving');
        window.setTimeout(() => {
          bootScreen.remove();
        }, 210);
      }, wait);
    }
  }
});
