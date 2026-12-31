/* Declarative Date Range Picker ([data-kiln-date-range]) & Single Date / DateTime Picker ([data-kiln-date-picker]) */
(() => {
  let serial = 0;
  let openInst = null;
  let globalsBound = false;
  const instances = new Set();
  const instByWrap = new WeakMap();

  const mk = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (tag === 'button') el.type = 'button';
    if (text != null) el.textContent = text;
    return el;
  };

  /* Shared Calendar & Date/Time Engine */
  const pad2 = (n) => String(n).padStart(2, '0');

  function parseIso(raw) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2] - 1, d = +m[3];
    const dt = new Date(y, mo, d);
    return dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d ? dt : null;
  }

  function fmtIso(dt) {
    if (!(dt instanceof Date) || Number.isNaN(dt.getTime())) return '';
    return `${String(dt.getFullYear()).padStart(4, '0')}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
  }

  const normIso = (raw) => { const dt = parseIso(raw); return dt ? fmtIso(dt) : ''; };

  function addDays(iso, n) {
    const dt = parseIso(iso);
    if (!dt) return '';
    dt.setDate(dt.getDate() + n);
    return fmtIso(dt);
  }

  function addMonths(iso, delta) {
    const dt = parseIso(iso);
    if (!dt) return '';
    const day = dt.getDate();
    const first = new Date(dt.getFullYear(), dt.getMonth() + delta, 1);
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    first.setDate(Math.min(day, lastDay));
    return fmtIso(first);
  }

  const clamp = (val, min, max) => (!val || (min && max && min > max) ? val : min && val < min ? min : max && val > max ? max : val);

  function countDays(aIso, bIso) {
    const a = parseIso(aIso), b = parseIso(bIso);
    if (!a || !b) return 0;
    return Math.round(Math.abs(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1;
  }

  function parseDateTime(raw) {
    const m = /^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}):(\d{2})(?::\d{2})?)?$/.exec(String(raw || '').trim());
    if (!m) return null;
    const date = normIso(m[1]);
    if (!date) return null;
    if (m[2] == null) return { date, hour: 0, minute: 0, time: '00:00', hasTimePart: false };
    const hour = +m[2], minute = +m[3];
    if (hour > 23 || minute > 59) return null;
    return { date, hour, minute, time: `${pad2(hour)}:${pad2(minute)}`, hasTimePart: true };
  }

  function normPickerVal(raw, hasTime) {
    if (!hasTime) {
      const s = String(raw || '').trim();
      return normIso(s.length >= 10 ? s.slice(0, 10) : s);
    }
    const p = parseDateTime(raw);
    return p ? `${p.date}T${p.time}` : '';
  }

  function todayOf(wrap) {
    const p = parseDateTime(wrap.getAttribute('data-now'));
    return (p && p.date) || normIso(wrap.getAttribute('data-today')) || fmtIso(new Date());
  }

  function nowOf(wrap) {
    const p = parseDateTime(wrap.getAttribute('data-now'));
    if (p && p.hasTimePart) return `${p.date}T${p.time}`;
    const dt = new Date();
    return `${normIso(wrap.getAttribute('data-today')) || fmtIso(dt)}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  }

  function placePanel(inst) {
    if (!inst || inst.panel.hidden) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    if (vw <= 600) {
      inst.panel.dataset.placement = 'sheet';
      inst.panel.style.left = '';
      inst.panel.style.top = '';
      inst.panel.style.maxHeight = '';
      return;
    }
    positionFloating(inst.wrap, inst.panel, {
      align: inst.wrap.getAttribute('data-kiln-align') || 'start',
      gap: 6,
      edge: 12,
    });
  }

  function hideInputs(els) {
    return els.filter(Boolean).map((el) => {
      const rec = { el, hidden: Boolean(el.hidden), ah: el.getAttribute('aria-hidden'), ti: el.getAttribute('tabindex') };
      if (el.getAttribute('type') !== 'hidden') {
        el.hidden = true;
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('tabindex', '-1');
      }
      return rec;
    });
  }

  function restoreInputs(saved) {
    saved.forEach(({ el, hidden, ah, ti }) => {
      el.hidden = hidden;
      if (ah == null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', ah);
      if (ti == null) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', ti);
    });
  }

  function renderCalendarGrid(inst, { dayClass, minDate, maxDate }) {
    const i18n = getI18n(inst.wrap);
    const months = String(i18n.dateRangeMonths || defaultI18n.dateRangeMonths).split(',');
    const mNum = inst.vm + 1;
    inst.titleEl.textContent = formatI18n(i18n.dateRangeMonthTitle || defaultI18n.dateRangeMonthTitle, {
      year: inst.vy, month: mNum, month2: pad2(mNum), monthName: (months[inst.vm] || String(mNum)).trim(),
    });
    inst.prevBtn.setAttribute('aria-label', i18n.dateRangePrevMonth);
    inst.nextBtn.setAttribute('aria-label', i18n.dateRangeNextMonth);

    const wdKey = String(i18n.dateRangeWeekdays || defaultI18n.dateRangeWeekdays);
    if (inst.weekdaysKey !== wdKey || inst.weekdaysEl.children.length !== 7) {
      inst.weekdaysKey = wdKey;
      while (inst.weekdaysEl.children.length) inst.weekdaysEl.children[inst.weekdaysEl.children.length - 1].remove();
      wdKey.split(',').slice(0, 7).forEach((w) => inst.weekdaysEl.appendChild(mk('span', '', w.trim())));
    }

    while (inst.gridEl.children.length) inst.gridEl.children[inst.gridEl.children.length - 1].remove();
    inst.days = [];
    const offset = (new Date(inst.vy, inst.vm, 1).getDay() + 6) % 7;
    const today = todayOf(inst.wrap);
    for (let i = 0; i < 42; i += 1) {
      const dt = new Date(inst.vy, inst.vm, 1 - offset + i);
      const iso = fmtIso(dt);
      const b = mk('button', dayClass, String(dt.getDate()));
      b.dataset.date = iso;
      b.setAttribute('aria-label', iso);
      if (dt.getMonth() !== inst.vm) b.classList.add('is-outside');
      if (iso === today) { b.classList.add('is-today'); b.setAttribute('aria-current', 'date'); }
      if ((minDate && iso < minDate) || (maxDate && iso > maxDate)) b.disabled = true;
      inst.gridEl.appendChild(b);
      inst.days.push(b);
    }
  }

  function createCalendarShell(wrap, prefix, { hasBadge = false, hasPresets = false, panelMod = '', defaultLabel = '' }) {
    const id = `${prefix}-panel-${++serial}`;
    const i18n = getI18n(wrap);
    const label = wrap.getAttribute('aria-label');
    const labelledBy = wrap.getAttribute('aria-labelledby');

    const trigger = mk('button', `${prefix}__trigger`);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', id);
    if (label) trigger.setAttribute('aria-label', label);
    if (labelledBy) trigger.setAttribute('aria-labelledby', labelledBy);

    const valueEl = mk('span', `${prefix}__value`);
    trigger.appendChild(createIconSvg('calendar', 'kiln-icon kiln-icon--sm', wrap));
    trigger.appendChild(valueEl);
    let badgeEl = null;
    if (hasBadge) {
      badgeEl = mk('span', `${prefix}__badge`);
      badgeEl.hidden = true;
      trigger.appendChild(badgeEl);
    }

    const clearBtn = mk('button', `${prefix}__clear`);
    clearBtn.hidden = true;
    clearBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', wrap));
    wrap.appendChild(trigger);
    wrap.appendChild(clearBtn);

    const panel = mk('div', panelMod ? `${prefix}__panel ${panelMod}` : `${prefix}__panel`);
    panel.id = id;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-label', label || defaultLabel);
    panel.hidden = true;

    let presetsEl = null;
    if (hasPresets) {
      presetsEl = mk('div', `${prefix}__presets`);
      panel.appendChild(presetsEl);
    }

    const mainEl = mk('div', `${prefix}__main`);
    const headEl = mk('div', `${prefix}__head`);
    const prevBtn = mk('button', `${prefix}__nav`);
    prevBtn.setAttribute('aria-label', i18n.dateRangePrevMonth);
    prevBtn.appendChild(createIconSvg('chevron-left', 'kiln-icon kiln-icon--sm', wrap));
    const titleEl = mk('div', `${prefix}__title`);
    const nextBtn = mk('button', `${prefix}__nav`);
    nextBtn.setAttribute('aria-label', i18n.dateRangeNextMonth);
    nextBtn.appendChild(createIconSvg('chevron-right', 'kiln-icon kiln-icon--sm', wrap));
    headEl.appendChild(prevBtn);
    headEl.appendChild(titleEl);
    headEl.appendChild(nextBtn);

    const weekdaysEl = mk('div', `${prefix}__weekdays`);
    const gridEl = mk('div', `${prefix}__grid`);
    mainEl.appendChild(headEl);
    mainEl.appendChild(weekdaysEl);
    mainEl.appendChild(gridEl);

    const footEl = mk('div', `${prefix}__foot`);
    panel.appendChild(mainEl);
    panel.appendChild(footEl);
    getPortal(wrap).appendChild(panel);
    registerFloatingPanel(panel, trigger);

    return { trigger, valueEl, badgeEl, clearBtn, panel, presetsEl, mainEl, prevBtn, nextBtn, titleEl, weekdaysEl, gridEl, footEl };
  }

  function bindShellLifecycle(inst, { readyKey, daySelector, onOpenSeed, onBeforeClose, onClear, onRender, getBounds, onFocusDate, onActivateDate }) {
    const { wrap, trigger, clearBtn, panel, prevBtn, nextBtn, ctrl } = inst;
    const { signal } = ctrl;

    inst.close = (restoreFocus = false, immediate = false) => {
      if (onBeforeClose) onBeforeClose();
      hideFloatingPanel(panel, immediate);
      trigger.setAttribute('aria-expanded', 'false');
      if (openInst === inst) openInst = null;
      if (restoreFocus && trigger.isConnected) trigger.focus();
    };

    inst.open = () => {
      inst.syncUi();
      if (trigger.disabled) return;
      if (openInst && openInst !== inst) openInst.close(false, true);
      closeAllFloating();
      getPortal(wrap).appendChild(panel);
      syncPortalTheme(trigger);
      const { viewDate, focusDate } = onOpenSeed();
      const dt = parseIso(viewDate) || new Date();
      inst.vy = dt.getFullYear();
      inst.vm = dt.getMonth();
      onRender();
      openInst = inst;
      trigger.setAttribute('aria-expanded', 'true');
      showFloatingPanel(panel, () => placePanel(inst));
      const target =
        (focusDate && inst.days.find((b) => b.dataset.date === focusDate && !b.disabled)) ||
        inst.days.find((b) => b.dataset.date === todayOf(wrap) && !b.disabled) ||
        inst.days.find((b) => !b.disabled && !b.classList.contains('is-outside')) ||
        inst.days.find((b) => !b.disabled);
      window.requestAnimationFrame(() => target?.focus());
    };

    inst.teardown = () => {
      if (openInst === inst) inst.close(false, true);
      ctrl.abort();
      restoreInputs(inst.saved);
      trigger.remove();
      clearBtn.remove();
      panel.remove();
      wrap.classList.remove('has-value');
      delete wrap.dataset[readyKey];
      instByWrap.delete(wrap);
      instances.delete(inst);
    };

    const wrappingLabel = wrap.closest('label');
    if (wrappingLabel) {
      wrappingLabel.addEventListener('click', (e) => {
        if (trigger.contains(e.target) || clearBtn.contains(e.target) || panel.contains(e.target)) return;
        e.preventDefault();
        trigger.focus();
        if (panel.hidden || !panel.classList.contains('is-open')) inst.open();
      }, { signal });
    }

    trigger.addEventListener('click', () => ((panel.hidden || !panel.classList.contains('is-open')) ? inst.open() : inst.close()));
    trigger.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); inst.open(); }
      else if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); inst.close(); }
    });
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onClear();
      if (!panel.hidden) inst.close(true); else trigger.focus();
    });

    const stepMo = (d) => {
      const nx = new Date(inst.vy, inst.vm + d, 1);
      inst.vy = nx.getFullYear();
      inst.vm = nx.getMonth();
      onRender();
      placePanel(inst);
    };
    prevBtn.addEventListener('click', () => stepMo(-1));
    nextBtn.addEventListener('click', () => stepMo(1));

    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); inst.close(true); return; }
      const cur = document.activeElement?.closest?.(daySelector);
      if (!cur || !panel.contains(cur)) return;
      if ((e.key === 'Enter' || e.key === ' ') && !cur.disabled) {
        e.preventDefault();
        onActivateDate(cur.dataset.date || '');
        return;
      }
      const curIso = cur.dataset.date || '';
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      let nextIso = '';
      if (step) nextIso = addDays(curIso, step);
      else if (e.key === 'PageUp') nextIso = addMonths(curIso, e.shiftKey ? -12 : -1);
      else if (e.key === 'PageDown') nextIso = addMonths(curIso, e.shiftKey ? 12 : 1);
      else if (e.key === 'Home') { const dt = parseIso(curIso); if (dt) nextIso = addDays(curIso, -((dt.getDay() + 6) % 7)); }
      else if (e.key === 'End') { const dt = parseIso(curIso); if (dt) nextIso = addDays(curIso, 6 - ((dt.getDay() + 6) % 7)); }
      else return;

      e.preventDefault();
      const { minDate, maxDate } = getBounds();
      nextIso = clamp(nextIso, minDate, maxDate);
      const dt = parseIso(nextIso);
      if (!dt) return;
      if (dt.getFullYear() !== inst.vy || dt.getMonth() !== inst.vm) {
        inst.vy = dt.getFullYear();
        inst.vm = dt.getMonth();
        onRender();
        placePanel(inst);
      }
      const target = inst.days.find((b) => b.dataset.date === nextIso && !b.disabled);
      if (target) { if (onFocusDate) onFocusDate(nextIso); target.focus(); }
    });

    instByWrap.set(wrap, inst);
    instances.add(inst);
  }

  registerFloatingController({
    isOpen: () => Boolean(openInst && !openInst.panel.hidden),
    close: (restore) => { if (openInst) openInst.close(restore); },
  });

  registerCleanup((scope) => {
    for (const inst of [...instances]) {
      if (!inst.wrap.isConnected || (scope && scope.contains(inst.wrap))) inst.teardown();
    }
  });

  function bindGlobals() {
    if (globalsBound) return;
    globalsBound = true;
    document.addEventListener('pointerdown', (e) => {
      if (openInst && !openInst.wrap.contains(e.target) && !openInst.panel.contains(e.target)) openInst.close();
    });
    const repos = rafThrottle(() => {
      if (!openInst) return;
      if (openInst.panel.dataset.placement !== 'sheet' && !isAnchorInView(openInst.trigger)) { openInst.close(false, true); return; }
      placePanel(openInst);
    });
    const onRouteChange = () => { if (openInst) openInst.close(false, true); };
    window.addEventListener('resize', repos, { passive: true });
    document.addEventListener('scroll', repos, { capture: true, passive: true });
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
  }

  /* 1. Date Range Picker ([data-kiln-date-range]) */
  function mountDateRange(wrap) {
    if (wrap.dataset.kilnDateRangeReady === 'true') {
      const existing = instByWrap.get(wrap);
      if (existing) { existing.syncUi(); if (!existing.panel.hidden) existing.render(); }
      return;
    }
    wrap.dataset.kilnDateRangeReady = 'true';
    const ctrl = new AbortController();
    const { signal } = ctrl;
    const inputs = [...wrap.querySelectorAll('input')];
    const sIn = wrap.querySelector('[data-kiln-date-start]') || inputs[0] || null;
    const eIn = wrap.querySelector('[data-kiln-date-end]') || inputs[1] || null;
    const saved = hideInputs([sIn, eIn]);
    const shell = createCalendarShell(wrap, 'kiln-date-range', {
      hasBadge: true, hasPresets: true, defaultLabel: getI18n(wrap).dateRangePlaceholder,
    });
    const hintEl = mk('span', 'kiln-date-range__hint');
    shell.footEl.appendChild(hintEl);

    const inst = {
      ...shell, ctrl, wrap, sIn, eIn, saved, hintEl, pBtns: [], days: [], weekdaysKey: '',
      min: normIso(sIn?.getAttribute('min') || wrap.getAttribute('data-min')),
      max: normIso(eIn?.getAttribute('max') || wrap.getAttribute('data-max')),
      start: '', end: '', draft: '', hover: '', vy: 2026, vm: 0, emitting: false,
    };

    const getPresets = () => {
      const i18n = getI18n(wrap);
      const today = clamp(todayOf(wrap), inst.min, inst.max) || todayOf(wrap);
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
    };

    inst.syncUi = () => {
      const i18n = getI18n(wrap);
      const disabled = Boolean(wrap.hasAttribute('data-disabled') || sIn?.disabled || eIn?.disabled);
      const hasVal = Boolean(inst.start && inst.end);
      inst.trigger.disabled = disabled;
      wrap.classList.toggle('has-value', hasVal);
      inst.valueEl.textContent = hasVal ? `${inst.start} ~ ${inst.end}` : (wrap.getAttribute('data-placeholder') || i18n.dateRangePlaceholder);
      inst.badgeEl.textContent = hasVal ? `${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : '';
      inst.badgeEl.hidden = !hasVal;
      inst.clearBtn.hidden = !hasVal || disabled;
      inst.clearBtn.setAttribute('aria-label', i18n.dateRangeClearLabel);
    };

    const syncGrid = () => {
      const i18n = getI18n(wrap);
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
      const presets = getPresets();
      inst.pBtns.forEach((btn, i) => {
        const p = presets[i];
        btn.classList.toggle('is-active', Boolean(!inst.draft && p && inst.start && inst.start === p.start && inst.end === p.end));
      });
      hintEl.textContent = inst.draft
        ? (inst.hover ? `${rs} ~ ${re} · ${countDays(rs, re)} ${i18n.dateRangeDaysUnit}` : `${inst.draft} · ${i18n.dateRangePickEndHint}`)
        : (inst.start && inst.end ? `${inst.start} ~ ${inst.end} · ${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : i18n.dateRangeEmptyHint);
    };

    inst.render = () => {
      const presets = getPresets();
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
      renderCalendarGrid(inst, { dayClass: 'kiln-date-range__day', minDate: inst.min, maxDate: inst.max });
      syncGrid();
    };

    const commit = (nextS, nextE, emit = true) => {
      let s = normIso(nextS), e = normIso(nextE);
      if (s && e && s > e) [s, e] = [e, s];
      s = clamp(s, inst.min, inst.max);
      e = clamp(e, inst.min, inst.max);
      if (!s || !e) s = e = '';
      inst.start = s; inst.end = e; inst.draft = ''; inst.hover = '';
      if (sIn) sIn.value = s;
      if (eIn) eIn.value = e;
      inst.syncUi();
      if (!inst.panel.hidden) syncGrid();
      if (emit) {
        inst.emitting = true;
        try {
          [sIn, eIn].forEach((inp) => {
            if (!inp) return;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          });
          wrap.dispatchEvent(new CustomEvent('kiln:date-range-change', {
            bubbles: true, detail: { start: s, end: e, days: s && e ? countDays(s, e) : 0 },
          }));
        } finally { inst.emitting = false; }
      }
    };

    const pickDay = (iso) => {
      if (!iso) return;
      if (!inst.draft) { inst.draft = iso; inst.hover = iso; syncGrid(); }
      else { commit(inst.draft, iso, true); inst.close(true); }
    };

    bindShellLifecycle(inst, {
      readyKey: 'kilnDateRangeReady',
      daySelector: '.kiln-date-range__day',
      onOpenSeed: () => { inst.draft = ''; inst.hover = ''; return { viewDate: inst.end || inst.start || todayOf(wrap), focusDate: inst.start || todayOf(wrap) }; },
      onBeforeClose: () => { inst.draft = ''; inst.hover = ''; },
      onClear: () => commit('', '', true),
      onRender: inst.render,
      getBounds: () => ({ minDate: inst.min, maxDate: inst.max }),
      onFocusDate: (nextIso) => { if (inst.draft) { inst.hover = nextIso; syncGrid(); } },
      onActivateDate: pickDay,
    });

    const initialStart = sIn?.value || '';
    const initialEnd = eIn?.value || '';
    commit(initialStart, initialEnd, false);

    inst.presetsEl.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__preset') : null;
      const p = b && getPresets().find((it) => it.key === b.dataset.preset);
      if (p?.start && p?.end) { commit(p.start, p.end, true); inst.close(true); }
    });
    inst.gridEl.addEventListener('mouseover', (e) => {
      if (!inst.draft) return;
      const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
      if (b && !b.disabled && b.dataset.date !== inst.hover) { inst.hover = b.dataset.date || ''; syncGrid(); }
    });
    inst.gridEl.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
      if (b && !b.disabled) pickDay(b.dataset.date || '');
    });

    const syncExt = () => { if (!inst.emitting) commit(sIn?.value || '', eIn?.value || '', false); };
    sIn?.addEventListener('change', syncExt, { signal });
    eIn?.addEventListener('change', syncExt, { signal });
    (sIn?.form || eIn?.form || wrap.closest('form'))?.addEventListener('reset', () => {
      queueMicrotask(() => {
        if (signal.aborted) return;
        commit(
          sIn && sIn.getAttribute('type') !== 'hidden' ? (sIn.value || '') : initialStart,
          eIn && eIn.getAttribute('type') !== 'hidden' ? (eIn.value || '') : initialEnd,
          false,
        );
      });
    }, { signal });
  }

  /* 2. Single Date & DateTime Picker ([data-kiln-date-picker]) */
  const SINGLE_PRESETS = new Set(['yesterday', 'today', 'tomorrow', 'next7', 'next30', 'now']);

  function mountDatePicker(wrap) {
    if (wrap.dataset.kilnDatePickerReady === 'true') {
      const existing = instByWrap.get(wrap);
      if (existing) { existing.syncUi(); if (!existing.panel.hidden) existing.render(); }
      return;
    }
    wrap.dataset.kilnDatePickerReady = 'true';
    const ctrl = new AbortController();
    const { signal } = ctrl;
    const input = wrap.querySelector('input') || null;
    const saved = hideInputs([input]);
    const hasTime = wrap.hasAttribute('data-kiln-time') && String(wrap.getAttribute('data-kiln-time')).trim().toLowerCase() !== 'false';
    const rawStep = parseInt(wrap.getAttribute('data-kiln-minute-step') || '1', 10);
    const minuteStep = Number.isFinite(rawStep) && rawStep >= 1 ? Math.min(30, rawStep) : 1;
    const rawPresets = wrap.hasAttribute('data-kiln-presets') ? String(wrap.getAttribute('data-kiln-presets') || '').trim().toLowerCase() : 'false';
    const presetKeys = rawPresets === 'false' || rawPresets === 'none'
      ? []
      : (!rawPresets || rawPresets === 'true' ? ['yesterday', 'today', 'tomorrow'] : [...new Set(rawPresets.split(',').map((s) => s.trim()).filter((k) => SINGLE_PRESETS.has(k)))]);

    const i18nInit = getI18n(wrap);
    const shell = createCalendarShell(wrap, 'kiln-date-picker', {
      hasPresets: presetKeys.length > 0,
      panelMod: presetKeys.length > 0 ? 'kiln-date-picker__panel--presets' : '',
      defaultLabel: hasTime ? i18nInit.datePickerTimePlaceholder : i18nInit.datePickerPlaceholder,
    });

    let hourSel = null, minSel = null, timeLabelText = null;
    if (hasTime) {
      const timeEl = mk('div', 'kiln-date-picker__time');
      const timeLabelEl = mk('span', 'kiln-date-picker__time-label');
      timeLabelEl.appendChild(createIconSvg('clock', 'kiln-icon kiln-icon--sm', wrap));
      timeLabelText = mk('span', '', i18nInit.datePickerTimeLabel);
      timeLabelEl.appendChild(timeLabelText);
      const controlsEl = mk('div', 'kiln-date-picker__time-controls');
      hourSel = mk('select', 'kiln-date-picker__time-select');
      hourSel.setAttribute('data-part', 'hour');
      const sepEl = mk('span', 'kiln-date-picker__time-sep', ':');
      sepEl.setAttribute('aria-hidden', 'true');
      minSel = mk('select', 'kiln-date-picker__time-select');
      minSel.setAttribute('data-part', 'minute');
      controlsEl.appendChild(hourSel);
      controlsEl.appendChild(sepEl);
      controlsEl.appendChild(minSel);
      timeEl.appendChild(timeLabelEl);
      timeEl.appendChild(controlsEl);
      shell.mainEl.appendChild(timeEl);
    }

    const quickBtn = mk('button', 'kiln-date-picker__action', hasTime ? i18nInit.datePickerNow : i18nInit.datePickerToday);
    quickBtn.setAttribute('data-action', hasTime ? 'now' : 'today');
    shell.footEl.appendChild(quickBtn);

    let confirmBtn = null, footClearBtn = null;
    if (hasTime) {
      confirmBtn = mk('button', 'kiln-date-picker__confirm', i18nInit.datePickerConfirm);
      confirmBtn.setAttribute('data-action', 'confirm');
      shell.footEl.appendChild(confirmBtn);
    } else {
      footClearBtn = mk('button', 'kiln-date-picker__action', i18nInit.datePickerClear);
      footClearBtn.setAttribute('data-action', 'clear');
      footClearBtn.hidden = true;
      shell.footEl.appendChild(footClearBtn);
    }

    const inst = {
      ...shell, ctrl, wrap, input, saved, hasTime, minuteStep, presetKeys,
      hourSel, minSel, timeLabelText, quickBtn, confirmBtn, footClearBtn,
      pBtns: [], days: [], weekdaysKey: '', minOptionsSig: '',
      value: '', date: '', time: '', draftDate: '', draftHour: '00', draftMinute: '00',
      vy: 2026, vm: 0, emitting: false,
    };

    const isClearable = () => String(wrap.getAttribute('data-kiln-clearable') || '').trim().toLowerCase() !== 'false';

    const getBounds = () => {
      const rMin = input?.getAttribute('min') || wrap.getAttribute('data-min') || '';
      const rMax = input?.getAttribute('max') || wrap.getAttribute('data-max') || '';
      if (!hasTime) {
        const minDate = normPickerVal(rMin, false), maxDate = normPickerVal(rMax, false);
        return { minDate, maxDate, minVal: minDate, maxVal: maxDate };
      }
      const pMin = parseDateTime(rMin), pMax = parseDateTime(rMax);
      return {
        minDate: pMin ? pMin.date : '', maxDate: pMax ? pMax.date : '',
        minVal: pMin ? `${pMin.date}T${pMin.hasTimePart ? pMin.time : '00:00'}` : '',
        maxVal: pMax ? `${pMax.date}T${pMax.hasTimePart ? pMax.time : '23:59'}` : '',
      };
    };

    const getPresets = (bounds) => {
      const i18n = getI18n(wrap);
      const today = todayOf(wrap);
      const map = {
        yesterday: [i18n.datePickerPresetYesterday, addDays(today, -1), false],
        today: [i18n.datePickerToday, today, false],
        tomorrow: [i18n.datePickerPresetTomorrow, addDays(today, 1), false],
        next7: [i18n.datePickerPresetNext7, addDays(today, 7), false],
        next30: [i18n.datePickerPresetNext30, addDays(today, 30), false],
        now: [i18n.datePickerNow, today, true],
      };
      return presetKeys.map((key) => {
        const [label, date, isNow] = map[key];
        return { key, label, date, isNow, disabled: Boolean((bounds.minDate && date < bounds.minDate) || (bounds.maxDate && date > bounds.maxDate)) };
      });
    };

    const syncTimeSelects = () => {
      if (!hasTime) return;
      if (!hourSel.children.length) {
        for (let h = 0; h < 24; h += 1) { const v = pad2(h); const o = mk('option', '', v); o.value = v; hourSel.appendChild(o); }
      }
      const mins = [];
      for (let m = 0; m < 60; m += minuteStep) mins.push(m);
      const curM = +inst.draftMinute;
      if (!Number.isNaN(curM) && curM >= 0 && curM <= 59 && !mins.includes(curM)) { mins.push(curM); mins.sort((a, b) => a - b); }
      const sig = mins.join(',');
      if (inst.minOptionsSig !== sig) {
        inst.minOptionsSig = sig;
        while (minSel.children.length) minSel.children[minSel.children.length - 1].remove();
        mins.forEach((m) => { const v = pad2(m); const o = mk('option', '', v); o.value = v; minSel.appendChild(o); });
      }
      hourSel.value = inst.draftHour;
      minSel.value = inst.draftMinute;
    };

    const clampDraft = () => {
      if (!hasTime || !inst.draftDate) return;
      const b = getBounds();
      const p = parseDateTime(clamp(`${inst.draftDate}T${inst.draftHour}:${inst.draftMinute}`, b.minVal, b.maxVal));
      if (p) { inst.draftDate = p.date; inst.draftHour = pad2(p.hour); inst.draftMinute = pad2(p.minute); }
    };

    inst.syncUi = () => {
      const i18n = getI18n(wrap);
      const disabled = Boolean(wrap.hasAttribute('data-disabled') || input?.disabled);
      const hasVal = Boolean(inst.value);
      const placeholder = wrap.getAttribute('data-kiln-placeholder') || wrap.getAttribute('data-placeholder') || (hasTime ? i18n.datePickerTimePlaceholder : i18n.datePickerPlaceholder);
      inst.trigger.disabled = disabled;
      wrap.classList.toggle('has-value', hasVal);
      inst.valueEl.textContent = hasVal ? (hasTime ? `${inst.date} ${inst.time}` : inst.date) : placeholder;
      inst.clearBtn.hidden = !hasVal || disabled || !isClearable();
      inst.clearBtn.setAttribute('aria-label', i18n.datePickerClearLabel);
      if (!wrap.getAttribute('aria-label')) inst.panel.setAttribute('aria-label', placeholder);
    };

    const syncGrid = () => {
      const i18n = getI18n(wrap);
      const bounds = getBounds();
      const activeDate = hasTime ? inst.draftDate : inst.date;
      inst.days.forEach((btn) => {
        const isSel = Boolean(activeDate && btn.dataset.date === activeDate);
        btn.classList.toggle('is-selected', isSel);
        btn.setAttribute('aria-pressed', String(isSel));
      });
      if (inst.pBtns.length) {
        const presets = getPresets(bounds);
        inst.pBtns.forEach((btn, i) => {
          const p = presets[i];
          if (!p) return;
          btn.textContent = p.label;
          btn.disabled = p.disabled;
          btn.classList.toggle('is-active', Boolean(activeDate && !p.isNow && activeDate === p.date));
        });
      }
      const today = todayOf(wrap);
      quickBtn.textContent = hasTime ? i18n.datePickerNow : i18n.datePickerToday;
      quickBtn.disabled = Boolean((bounds.minDate && today < bounds.minDate) || (bounds.maxDate && today > bounds.maxDate));
      if (hasTime) {
        timeLabelText.textContent = i18n.datePickerTimeLabel;
        hourSel.setAttribute('aria-label', i18n.datePickerHourLabel);
        minSel.setAttribute('aria-label', i18n.datePickerMinuteLabel);
        confirmBtn.textContent = i18n.datePickerConfirm;
        syncTimeSelects();
      } else if (footClearBtn) {
        footClearBtn.textContent = i18n.datePickerClear;
        footClearBtn.hidden = !inst.value || !isClearable();
      }
    };

    inst.render = () => {
      const bounds = getBounds();
      if (inst.presetsEl && !inst.pBtns.length) {
        getPresets(bounds).forEach((p) => {
          const b = mk('button', 'kiln-date-picker__preset', p.label);
          b.dataset.preset = p.key;
          b.disabled = p.disabled;
          inst.presetsEl.appendChild(b);
          inst.pBtns.push(b);
        });
      }
      renderCalendarGrid(inst, { dayClass: 'kiln-date-picker__day', minDate: bounds.minDate, maxDate: bounds.maxDate });
      syncGrid();
    };

    const commit = (rawVal, emit = true) => {
      const b = getBounds();
      let val = normPickerVal(rawVal, hasTime);
      if (val) val = clamp(val, b.minVal, b.maxVal);
      if (!val) { inst.value = inst.date = inst.time = ''; }
      else if (hasTime) {
        const p = parseDateTime(val);
        inst.date = p ? p.date : '';
        inst.time = p ? p.time : '';
        inst.value = p ? `${p.date}T${p.time}` : '';
      } else { inst.value = inst.date = val; inst.time = ''; }
      if (input) input.value = inst.value;
      inst.syncUi();
      if (!inst.panel.hidden) {
        inst.draftDate = inst.date;
        if (hasTime && inst.time) [inst.draftHour, inst.draftMinute] = inst.time.split(':');
        syncGrid();
      }
      if (emit) {
        inst.emitting = true;
        try {
          if (input) {
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }
          wrap.dispatchEvent(new CustomEvent('kiln:date-change', {
            bubbles: true, detail: { value: inst.value, date: inst.date, time: inst.time },
          }));
        } finally { inst.emitting = false; }
      }
    };

    const pickDay = (iso) => {
      if (!iso) return;
      if (!hasTime) { commit(iso, true); inst.close(true); }
      else { inst.draftDate = iso; clampDraft(); syncGrid(); }
    };

    bindShellLifecycle(inst, {
      readyKey: 'kilnDatePickerReady',
      daySelector: '.kiln-date-picker__day',
      onOpenSeed: () => {
        inst.draftDate = inst.date;
        if (hasTime) [inst.draftHour, inst.draftMinute] = inst.time ? inst.time.split(':') : ['00', '00'];
        const b = getBounds();
        return { viewDate: inst.date || clamp(todayOf(wrap), b.minDate, b.maxDate) || todayOf(wrap), focusDate: inst.date || todayOf(wrap) };
      },
      onClear: () => commit('', true),
      onRender: inst.render,
      getBounds,
      onActivateDate: pickDay,
    });

    const initialDefault = input && 'defaultValue' in input ? input.defaultValue : null;
    commit(input?.value || input?.getAttribute('value') || wrap.getAttribute('data-value') || '', false);
    const initialVal = inst.value;

    inst.gridEl.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest('.kiln-date-picker__day') : null;
      if (b && !b.disabled) pickDay(b.dataset.date || '');
    });

    if (inst.presetsEl) {
      inst.presetsEl.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-picker__preset') : null;
        if (!b || b.disabled) return;
        const p = getPresets(getBounds()).find((it) => it.key === b.dataset.preset);
        if (!p || p.disabled) return;
        if (p.isNow && hasTime) { commit(nowOf(wrap), true); inst.close(true); }
        else if (!hasTime) { commit(p.date, true); inst.close(true); }
        else {
          inst.draftDate = p.date;
          clampDraft();
          const dt = parseIso(inst.draftDate);
          if (dt) { inst.vy = dt.getFullYear(); inst.vm = dt.getMonth(); }
          inst.render();
          placePanel(inst);
        }
      });
    }

    if (hasTime) {
      const onTimeChange = () => {
        const h = parseInt(hourSel.value, 10), m = parseInt(minSel.value, 10);
        if (Number.isFinite(h) && h >= 0 && h <= 23) inst.draftHour = pad2(h);
        if (Number.isFinite(m) && m >= 0 && m <= 59) inst.draftMinute = pad2(m);
        if (!inst.draftDate) {
          const b = getBounds();
          inst.draftDate = clamp(todayOf(wrap), b.minDate, b.maxDate) || todayOf(wrap);
        }
        clampDraft();
        syncGrid();
      };
      hourSel.addEventListener('change', onTimeChange);
      minSel.addEventListener('change', onTimeChange);
      confirmBtn.addEventListener('click', () => {
        const b = getBounds();
        const d = inst.draftDate || clamp(todayOf(wrap), b.minDate, b.maxDate) || todayOf(wrap);
        if (!d) return;
        commit(`${d}T${inst.draftHour}:${inst.draftMinute}`, true);
        inst.close(true);
      });
    }

    quickBtn.addEventListener('click', () => {
      if (quickBtn.disabled) return;
      commit(hasTime ? nowOf(wrap) : todayOf(wrap), true);
      inst.close(true);
    });
    footClearBtn?.addEventListener('click', () => { commit('', true); inst.close(true); });

    input?.addEventListener('change', () => { if (!inst.emitting) commit(input.value || '', false); }, { signal });
    (input?.form || wrap.closest('form'))?.addEventListener('reset', () => {
      queueMicrotask(() => {
        if (signal.aborted) return;
        const nextRaw = input && 'defaultValue' in input && (input.defaultValue !== '' || initialDefault !== '' || input.getAttribute('type') !== 'hidden')
          ? input.defaultValue
          : initialVal;
        commit(nextRaw, false);
      });
    }, { signal });
  }

  registerModule((scope) => {
    bindGlobals();
    queryAllWithSelf(scope, '[data-kiln-date-range]').forEach(mountDateRange);
    queryAllWithSelf(scope, '[data-kiln-date-picker]').forEach(mountDatePicker);
  });
})();
