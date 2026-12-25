/* Declarative Date Range Picker ([data-kiln-date-range]) */
(() => {
  let serial = 0;
  let openInst = null;
  let globalsBound = false;
  const instances = new Set();

  const mk = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (tag === 'button') el.type = 'button';
    if (text != null) el.textContent = text;
    return el;
  };

  function parseIso(raw) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2] - 1, d = +m[3];
    const dt = new Date(y, mo, d);
    return dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d ? dt : null;
  }

  function fmtIso(dt) {
    if (!(dt instanceof Date) || Number.isNaN(dt.getTime())) return '';
    return `${String(dt.getFullYear()).padStart(4, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  const normIso = (raw) => { const dt = parseIso(raw); return dt ? fmtIso(dt) : ''; };
  const addDays = (iso, n) => { const dt = parseIso(iso); if (!dt) return ''; dt.setDate(dt.getDate() + n); return fmtIso(dt); };
  const clamp = (iso, min, max) => (!iso ? '' : min && iso < min ? min : max && iso > max ? max : iso);

  function countDays(aIso, bIso) {
    const a = parseIso(aIso), b = parseIso(bIso);
    if (!a || !b) return 0;
    return Math.round(Math.abs(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1;
  }

  const todayOf = (inst) => normIso(inst.wrap.getAttribute('data-today')) || fmtIso(new Date());

  function getPresets(inst) {
    const i18n = getI18n(inst.wrap);
    const today = clamp(todayOf(inst), inst.min, inst.max) || todayOf(inst);
    const dt = parseIso(today) || new Date();
    const mStart = fmtIso(new Date(dt.getFullYear(), dt.getMonth(), 1));
    return [
      ['today', i18n.dateRangePresetToday, today, today],
      ['7d', i18n.dateRangePreset7d, addDays(today, -6), today],
      ['30d', i18n.dateRangePreset30d, addDays(today, -29), today],
      ['month', i18n.dateRangePresetMonth, mStart, today],
    ].map(([key, label, s0, e0]) => {
      let s = clamp(s0, inst.min, inst.max), e = clamp(e0, inst.min, inst.max);
      if (s && e && s > e) [s, e] = [e, s];
      return { key, label, start: s, end: e };
    });
  }

  function place(inst) {
    if (!inst || inst.panel.hidden) return;
    positionFloating(inst.wrap, inst.panel, { align: inst.wrap.getAttribute('data-kiln-align') || 'start', gap: 6, edge: 12 });
  }

  function close(inst, restoreFocus = false, immediate = false) {
    if (!inst) return;
    inst.draft = '';
    inst.hover = '';
    hideFloatingPanel(inst.panel, immediate);
    inst.trigger.setAttribute('aria-expanded', 'false');
    if (openInst === inst) openInst = null;
    if (restoreFocus && inst.trigger.isConnected) inst.trigger.focus();
  }

  function teardown(inst) {
    if (openInst === inst) close(inst, false, true);
    inst.ctrl.abort();
    inst.saved.forEach(({ el, hidden, ah, ti }) => {
      el.hidden = hidden;
      if (ah == null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', ah);
      if (ti == null) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', ti);
    });
    inst.trigger.remove();
    inst.clearBtn.remove();
    inst.panel.remove();
    inst.wrap.classList.remove('has-value');
    delete inst.wrap.dataset.kilnDateRangeReady;
    instances.delete(inst);
  }

  function syncUi(inst) {
    const i18n = getI18n(inst.wrap);
    const disabled = Boolean(inst.wrap.hasAttribute('data-disabled') || inst.sIn?.disabled || inst.eIn?.disabled);
    const hasVal = Boolean(inst.start && inst.end);
    inst.trigger.disabled = disabled;
    inst.wrap.classList.toggle('has-value', hasVal);
    inst.valueEl.textContent = hasVal ? `${inst.start} ~ ${inst.end}` : (inst.wrap.getAttribute('data-placeholder') || i18n.dateRangePlaceholder);
    inst.badgeEl.textContent = hasVal ? `${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : '';
    inst.badgeEl.hidden = !hasVal;
    inst.clearBtn.hidden = !hasVal || disabled;
    inst.clearBtn.setAttribute('aria-label', i18n.dateRangeClearLabel);
  }

  function syncGrid(inst) {
    const i18n = getI18n(inst.wrap);
    let rs = inst.start, re = inst.end;
    if (inst.draft) {
      rs = inst.hover && inst.hover < inst.draft ? inst.hover : inst.draft;
      re = inst.hover && inst.hover > inst.draft ? inst.hover : inst.draft;
    }
    const span = Boolean(rs && re && rs !== re);
    inst.days.forEach((btn) => {
      const d = btn.dataset.date || '';
      const isS = Boolean(rs && d === rs), isE = Boolean(re && d === re);
      btn.classList.toggle('is-range-start', isS);
      btn.classList.toggle('is-range-end', isE);
      btn.classList.toggle('is-in-range', Boolean(span && d > rs && d < re));
      btn.classList.toggle('has-span', span && (isS || isE));
      btn.setAttribute('aria-pressed', String(isS || isE));
    });
    const presets = getPresets(inst);
    inst.pBtns.forEach((btn, i) => {
      const p = presets[i];
      btn.classList.toggle('is-active', Boolean(!inst.draft && p && inst.start && inst.start === p.start && inst.end === p.end));
    });
    inst.hintEl.textContent = inst.draft
      ? (inst.hover ? `${rs} ~ ${re} · ${countDays(rs, re)} ${i18n.dateRangeDaysUnit}` : `${inst.draft} · ${i18n.dateRangePickEndHint}`)
      : (inst.start && inst.end ? `${inst.start} ~ ${inst.end} · ${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : i18n.dateRangeEmptyHint);
  }

  function renderMonth(inst) {
    const i18n = getI18n(inst.wrap);
    const months = String(i18n.dateRangeMonths || defaultI18n.dateRangeMonths).split(',');
    const monthNum = inst.vm + 1;
    inst.titleEl.textContent = formatI18n(i18n.dateRangeMonthTitle || defaultI18n.dateRangeMonthTitle, {
      year: inst.vy,
      month: monthNum,
      month2: String(monthNum).padStart(2, '0'),
      monthName: (months[inst.vm] || String(monthNum)).trim(),
    });
    if (!inst.weekdaysEl.children.length) {
      String(i18n.dateRangeWeekdays || defaultI18n.dateRangeWeekdays).split(',').slice(0, 7).forEach((w) => {
        inst.weekdaysEl.appendChild(mk('span', '', w.trim()));
      });
    }
    const presets = getPresets(inst);
    if (!inst.pBtns.length) {
      presets.forEach((p) => {
        const b = mk('button', 'kiln-date-range__preset', p.label);
        b.dataset.preset = p.key;
        inst.presetsEl.appendChild(b);
        inst.pBtns.push(b);
      });
    } else {
      inst.pBtns.forEach((b, i) => { if (presets[i]) b.textContent = presets[i].label; });
    }
    while (inst.gridEl.children.length) inst.gridEl.children[inst.gridEl.children.length - 1].remove();
    inst.days = [];
    const offset = (new Date(inst.vy, inst.vm, 1).getDay() + 6) % 7;
    const today = todayOf(inst);
    for (let i = 0; i < 42; i += 1) {
      const dt = new Date(inst.vy, inst.vm, 1 - offset + i);
      const iso = fmtIso(dt);
      const b = mk('button', 'kiln-date-range__day', String(dt.getDate()));
      b.dataset.date = iso;
      b.setAttribute('aria-label', iso);
      if (dt.getMonth() !== inst.vm) b.classList.add('is-outside');
      if (iso === today) b.classList.add('is-today');
      if ((inst.min && iso < inst.min) || (inst.max && iso > inst.max)) b.disabled = true;
      inst.gridEl.appendChild(b);
      inst.days.push(b);
    }
    syncGrid(inst);
  }

  function commit(inst, nextS, nextE, emit = true) {
    let s = normIso(nextS), e = normIso(nextE);
    if (s && e && s > e) [s, e] = [e, s];
    s = clamp(s, inst.min, inst.max);
    e = clamp(e, inst.min, inst.max);
    if (!s || !e) s = e = '';
    inst.start = s;
    inst.end = e;
    inst.draft = '';
    inst.hover = '';
    if (inst.sIn) inst.sIn.value = s;
    if (inst.eIn) inst.eIn.value = e;
    syncUi(inst);
    if (!inst.panel.hidden) syncGrid(inst);
    if (emit) {
      inst.emitting = true;
      try {
        [inst.sIn, inst.eIn].forEach((inp) => {
          if (!inp) return;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        });
        inst.wrap.dispatchEvent(new CustomEvent('kiln:date-range-change', {
          bubbles: true,
          detail: { start: s, end: e, days: s && e ? countDays(s, e) : 0 },
        }));
      } finally {
        inst.emitting = false;
      }
    }
  }

  function open(inst) {
    if (inst.trigger.disabled) return;
    if (openInst && openInst !== inst) close(openInst, false, true);
    closeAllFloating();
    getPortal(inst.wrap).appendChild(inst.panel);
    syncPortalTheme(inst.trigger);
    const dt = parseIso(inst.end || inst.start || todayOf(inst)) || new Date();
    inst.vy = dt.getFullYear();
    inst.vm = dt.getMonth();
    inst.draft = '';
    inst.hover = '';
    renderMonth(inst);
    openInst = inst;
    inst.trigger.setAttribute('aria-expanded', 'true');
    showFloatingPanel(inst.panel, () => place(inst));
    const target = inst.days.find((b) => b.dataset.date === (inst.start || todayOf(inst)) && !b.disabled) || inst.days.find((b) => !b.disabled && !b.classList.contains('is-outside')) || inst.days.find((b) => !b.disabled);
    window.requestAnimationFrame(() => target?.focus());
  }

  registerFloatingController({
    isOpen: () => Boolean(openInst && !openInst.panel.hidden),
    close: (restore) => { if (openInst) close(openInst, restore); },
  });

  registerCleanup((scope) => {
    for (const inst of [...instances]) {
      if (!inst.wrap.isConnected || (scope && scope.contains(inst.wrap))) teardown(inst);
    }
  });

  function bindGlobals() {
    if (globalsBound) return;
    globalsBound = true;
    document.addEventListener('pointerdown', (e) => {
      if (openInst && !openInst.wrap.contains(e.target) && !openInst.panel.contains(e.target)) close(openInst);
    });
    const repos = rafThrottle(() => {
      if (!openInst) return;
      if (!isAnchorInView(openInst.trigger)) {
        close(openInst, false, true);
        return;
      }
      place(openInst);
    });
    const onRouteChange = () => { if (openInst) close(openInst, false, true); };
    window.addEventListener('resize', repos, { passive: true });
    document.addEventListener('scroll', repos, { capture: true, passive: true });
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
  }

  registerModule((scope) => {
    bindGlobals();
    queryAllWithSelf(scope, '[data-kiln-date-range]').forEach((wrap) => {
      if (wrap.dataset.kilnDateRangeReady === 'true') return;
      wrap.dataset.kilnDateRangeReady = 'true';
      const ctrl = new AbortController();
      const { signal } = ctrl;
      const inputs = [...wrap.querySelectorAll('input')];
      const sIn = wrap.querySelector('[data-kiln-date-start]') || inputs[0] || null;
      const eIn = wrap.querySelector('[data-kiln-date-end]') || inputs[1] || null;
      const saved = [sIn, eIn].filter(Boolean).map((el) => {
        const rec = { el, hidden: Boolean(el.hidden), ah: el.getAttribute('aria-hidden'), ti: el.getAttribute('tabindex') };
        if (el.getAttribute('type') !== 'hidden') {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
          el.setAttribute('tabindex', '-1');
        }
        return rec;
      });

      const id = `kiln-date-range-panel-${++serial}`;
      const i18n = getI18n(wrap);
      const label = wrap.getAttribute('aria-label');

      const trigger = mk('button', 'kiln-date-range__trigger');
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', id);
      if (label) trigger.setAttribute('aria-label', label);
      const valueEl = mk('span', 'kiln-date-range__value');
      const badgeEl = mk('span', 'kiln-date-range__badge');
      badgeEl.hidden = true;
      trigger.appendChild(createIconSvg('calendar', 'kiln-icon kiln-icon--sm', wrap));
      trigger.appendChild(valueEl);
      trigger.appendChild(badgeEl);

      const clearBtn = mk('button', 'kiln-date-range__clear');
      clearBtn.hidden = true;
      clearBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', wrap));
      wrap.appendChild(trigger);
      wrap.appendChild(clearBtn);

      const panel = mk('div', 'kiln-date-range__panel');
      panel.id = id;
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'false');
      panel.setAttribute('aria-label', label || i18n.dateRangePlaceholder);
      panel.hidden = true;

      const presetsEl = mk('div', 'kiln-date-range__presets');
      const mainEl = mk('div', 'kiln-date-range__main');
      const headEl = mk('div', 'kiln-date-range__head');
      const prevBtn = mk('button', 'kiln-date-range__nav');
      prevBtn.setAttribute('aria-label', i18n.dateRangePrevMonth);
      prevBtn.appendChild(createIconSvg('chevron-left', 'kiln-icon kiln-icon--sm', wrap));
      const titleEl = mk('div', 'kiln-date-range__title');
      const nextBtn = mk('button', 'kiln-date-range__nav');
      nextBtn.setAttribute('aria-label', i18n.dateRangeNextMonth);
      nextBtn.appendChild(createIconSvg('chevron-right', 'kiln-icon kiln-icon--sm', wrap));
      headEl.appendChild(prevBtn);
      headEl.appendChild(titleEl);
      headEl.appendChild(nextBtn);

      const weekdaysEl = mk('div', 'kiln-date-range__weekdays');
      const gridEl = mk('div', 'kiln-date-range__grid');
      mainEl.appendChild(headEl);
      mainEl.appendChild(weekdaysEl);
      mainEl.appendChild(gridEl);

      const footEl = mk('div', 'kiln-date-range__foot');
      const hintEl = mk('span', 'kiln-date-range__hint');
      footEl.appendChild(hintEl);
      panel.appendChild(presetsEl);
      panel.appendChild(mainEl);
      panel.appendChild(footEl);
      getPortal(wrap).appendChild(panel);
      registerFloatingPanel(panel, trigger);

      const inst = {
        ctrl, wrap, sIn, eIn, saved, trigger, valueEl, badgeEl, clearBtn, panel,
        presetsEl, titleEl, weekdaysEl, gridEl, hintEl, pBtns: [], days: [],
        min: normIso(sIn?.getAttribute('min') || wrap.getAttribute('data-min')),
        max: normIso(eIn?.getAttribute('max') || wrap.getAttribute('data-max')),
        start: '', end: '', draft: '', hover: '', vy: 2026, vm: 0,
      };

      const initialStart = sIn?.value || '';
      const initialEnd = eIn?.value || '';
      inst.emitting = false;
      commit(inst, initialStart, initialEnd, false);

      const wrappingLabel = wrap.closest('label');
      if (wrappingLabel) {
        wrappingLabel.addEventListener('click', (e) => {
          if (trigger.contains(e.target) || clearBtn.contains(e.target) || panel.contains(e.target)) return;
          e.preventDefault();
          trigger.focus();
          if (panel.hidden || !panel.classList.contains('is-open')) open(inst);
        }, { signal });
      }
      trigger.addEventListener('click', () => ((panel.hidden || !panel.classList.contains('is-open')) ? open(inst) : close(inst)));
      trigger.addEventListener('keydown', (e) => {
        if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(inst); }
        else if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); close(inst); }
      });
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        commit(inst, '', '', true);
        if (!panel.hidden) close(inst, true); else trigger.focus();
      });

      const stepMo = (d) => { const nx = new Date(inst.vy, inst.vm + d, 1); inst.vy = nx.getFullYear(); inst.vm = nx.getMonth(); renderMonth(inst); place(inst); };
      prevBtn.addEventListener('click', () => stepMo(-1));
      nextBtn.addEventListener('click', () => stepMo(1));

      presetsEl.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__preset') : null;
        const p = b && getPresets(inst).find((it) => it.key === b.dataset.preset);
        if (p?.start && p?.end) { commit(inst, p.start, p.end, true); close(inst, true); }
      });

      gridEl.addEventListener('mouseover', (e) => {
        if (!inst.draft) return;
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
        if (b && !b.disabled && b.dataset.date !== inst.hover) { inst.hover = b.dataset.date || ''; syncGrid(inst); }
      });

      gridEl.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
        const iso = b && !b.disabled ? b.dataset.date : '';
        if (!iso) return;
        if (!inst.draft) { inst.draft = iso; inst.hover = iso; syncGrid(inst); }
        else { commit(inst, inst.draft, iso, true); close(inst, true); }
      });

      panel.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(inst, true); return; }
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        const cur = step && document.activeElement?.closest?.('.kiln-date-range__day');
        if (!cur || !panel.contains(cur)) return;
        e.preventDefault();
        const nextIso = clamp(addDays(cur.dataset.date || '', step), inst.min, inst.max);
        const dt = parseIso(nextIso);
        if (!dt) return;
        if (dt.getFullYear() !== inst.vy || dt.getMonth() !== inst.vm) { inst.vy = dt.getFullYear(); inst.vm = dt.getMonth(); renderMonth(inst); }
        const target = inst.days.find((b) => b.dataset.date === nextIso && !b.disabled);
        if (target) { if (inst.draft) { inst.hover = nextIso; syncGrid(inst); } target.focus(); }
      });

      const syncExt = () => {
        if (inst.emitting) return;
        commit(inst, sIn?.value || '', eIn?.value || '', false);
      };
      sIn?.addEventListener('change', syncExt, { signal });
      eIn?.addEventListener('change', syncExt, { signal });
      (sIn?.form || eIn?.form || wrap.closest('form'))?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (signal.aborted) return;
          const nextS = sIn && sIn.getAttribute('type') !== 'hidden' ? (sIn.value || '') : initialStart;
          const nextE = eIn && eIn.getAttribute('type') !== 'hidden' ? (eIn.value || '') : initialEnd;
          commit(inst, nextS, nextE, false);
        });
      }, { signal });

      instances.add(inst);
    });
  });
})();
