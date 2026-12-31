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
  const setAttr = (el, k, v) => el?.setAttribute(k, v);
  const getAttr = (el, k) => el?.getAttribute(k);
  const clearChildren = (el) => { while (el.children.length) el.children[el.children.length - 1].remove(); };
  const iconSm = (name, wrap) => createIconSvg(name, 'kiln-icon kiln-icon--sm', wrap);
  const wd = (dt) => (dt.getDay() + 6) % 7;
  const outOfBounds = (d, min, max) => Boolean((min && d < min) || (max && d > max));
  const fireField = (inp) => {
    if (!inp) return;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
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
    first.setDate(Math.min(day, new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()));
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
    return parseDateTime(getAttr(wrap, 'data-now'))?.date || normIso(getAttr(wrap, 'data-today')) || fmtIso(new Date());
  }

  function nowOf(wrap) {
    const p = parseDateTime(getAttr(wrap, 'data-now'));
    if (p?.hasTimePart) return `${p.date}T${p.time}`;
    const dt = new Date();
    return `${todayOf(wrap)}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  }

  function emitCommitted(inst, inputs, evName, detail) {
    inst.emitting = true;
    try {
      inputs.forEach(fireField);
      inst.wrap.dispatchEvent(new CustomEvent(evName, { bubbles: true, detail }));
    } finally { inst.emitting = false; }
  }

  function placePanel(inst) {
    if (!inst || inst.panel.hidden) return;
    if ((window.innerWidth || document.documentElement.clientWidth || 1280) <= 600) {
      inst.panel.dataset.placement = 'sheet';
      inst.panel.style.left = '';
      inst.panel.style.top = '';
      inst.panel.style.maxHeight = '';
      return;
    }
    positionFloating(inst.wrap, inst.panel, {
      align: getAttr(inst.wrap, 'data-kiln-align') || 'start',
      gap: 6,
      edge: 12,
    });
  }

  function hideInputs(els) {
    return els.filter(Boolean).map((el) => {
      const rec = { el, hidden: Boolean(el.hidden), ah: getAttr(el, 'aria-hidden'), ti: getAttr(el, 'tabindex') };
      if (getAttr(el, 'type') !== 'hidden') {
        el.hidden = true;
        setAttr(el, 'aria-hidden', 'true');
        setAttr(el, 'tabindex', '-1');
      }
      return rec;
    });
  }

  function restoreInputs(saved) {
    saved.forEach(({ el, hidden, ah, ti }) => {
      el.hidden = hidden;
      if (ah == null) el.removeAttribute('aria-hidden'); else setAttr(el, 'aria-hidden', ah);
      if (ti == null) el.removeAttribute('tabindex'); else setAttr(el, 'tabindex', ti);
    });
  }

  function syncPresetBtns(inst, cls, presets, isActive) {
    if (inst.presetsEl && !inst.pBtns.length) {
      presets.forEach((p) => {
        const b = mk('button', cls, p.label);
        b.dataset.preset = p.key;
        inst.presetsEl.appendChild(b);
        inst.pBtns.push(b);
      });
    }
    inst.pBtns.forEach((b, i) => {
      const p = presets[i];
      if (!p) return;
      b.textContent = p.label;
      if ('disabled' in p) b.disabled = p.disabled;
      b.classList.toggle('is-active', Boolean(isActive(p)));
    });
  }

  function renderCalendarGrid(inst, dayClass, minDate, maxDate) {
    const i18n = getI18n(inst.wrap);
    const months = String(i18n.dateRangeMonths || defaultI18n.dateRangeMonths).split(',');
    const mNum = inst.vm + 1;
    inst.titleEl.textContent = formatI18n(i18n.dateRangeMonthTitle || defaultI18n.dateRangeMonthTitle, {
      year: inst.vy, month: mNum, month2: pad2(mNum), monthName: (months[inst.vm] || String(mNum)).trim(),
    });
    setAttr(inst.prevBtn, 'aria-label', i18n.dateRangePrevMonth);
    setAttr(inst.nextBtn, 'aria-label', i18n.dateRangeNextMonth);

    const wdKey = String(i18n.dateRangeWeekdays || defaultI18n.dateRangeWeekdays);
    if (inst.weekdaysKey !== wdKey || inst.weekdaysEl.children.length !== 7) {
      inst.weekdaysKey = wdKey;
      clearChildren(inst.weekdaysEl);
      wdKey.split(',').slice(0, 7).forEach((w) => inst.weekdaysEl.appendChild(mk('span', '', w.trim())));
    }

    clearChildren(inst.gridEl);
    inst.days = [];
    const offset = wd(new Date(inst.vy, inst.vm, 1));
    const today = todayOf(inst.wrap);
    for (let i = 0; i < 42; i += 1) {
      const dt = new Date(inst.vy, inst.vm, 1 - offset + i);
      const iso = fmtIso(dt);
      const b = mk('button', dayClass, String(dt.getDate()));
      b.dataset.date = iso;
      setAttr(b, 'aria-label', iso);
      if (dt.getMonth() !== inst.vm) b.classList.add('is-outside');
      if (iso === today) { b.classList.add('is-today'); setAttr(b, 'aria-current', 'date'); }
      if (outOfBounds(iso, minDate, maxDate)) b.disabled = true;
      b.tabIndex = -1;
      setAttr(b, 'tabindex', '-1');
      inst.gridEl.appendChild(b);
      inst.days.push(b);
    }
    syncRovingDay(inst);
  }

  function syncRovingDay(inst, preferredIso) {
    if (!inst?.days?.length) return null;
    const findDay = (iso, inMonthOnly = false) =>
      iso ? inst.days.find((b) => b.dataset.date === iso && !b.disabled && (!inMonthOnly || !b.classList.contains('is-outside'))) : null;
    const activeDay = inst.days.includes(document.activeElement) && !document.activeElement.disabled ? document.activeElement : null;
    const selIso = inst.getAnchorDate?.() || '';
    const today = todayOf(inst.wrap);
    const anchor =
      findDay(preferredIso) ||
      activeDay ||
      findDay(inst.rovingDate, true) ||
      findDay(selIso, true) ||
      findDay(selIso) ||
      findDay(today, true) ||
      findDay(today) ||
      inst.days.find((b) => !b.disabled && !b.classList.contains('is-outside')) ||
      inst.days.find((b) => !b.disabled) ||
      null;
    inst.rovingDate = anchor ? (anchor.dataset.date || '') : '';
    inst.days.forEach((b) => {
      const val = b === anchor ? 0 : -1;
      b.tabIndex = val;
      setAttr(b, 'tabindex', String(val));
    });
    return anchor;
  }

  function createCalendarShell(wrap, prefix, hasBadge, hasPresets, panelMod, defaultLabel) {
    const id = `${prefix}-panel-${++serial}`;
    const i18n = getI18n(wrap);
    const label = getAttr(wrap, 'aria-label');
    const labelledBy = getAttr(wrap, 'aria-labelledby');

    const trigger = mk('button', `${prefix}__trigger`);
    setAttr(trigger, 'aria-haspopup', 'dialog');
    setAttr(trigger, 'aria-expanded', 'false');
    setAttr(trigger, 'aria-controls', id);
    if (label) setAttr(trigger, 'aria-label', label);
    if (labelledBy) setAttr(trigger, 'aria-labelledby', labelledBy);

    const valueEl = mk('span', `${prefix}__value`);
    trigger.appendChild(iconSm('calendar', wrap));
    trigger.appendChild(valueEl);
    let badgeEl = null;
    if (hasBadge) {
      badgeEl = mk('span', `${prefix}__badge`);
      badgeEl.hidden = true;
      trigger.appendChild(badgeEl);
    }

    const clearBtn = mk('button', `${prefix}__clear`);
    clearBtn.hidden = true;
    clearBtn.appendChild(iconSm('x', wrap));
    wrap.appendChild(trigger);
    wrap.appendChild(clearBtn);

    const panel = mk('div', panelMod ? `${prefix}__panel ${panelMod}` : `${prefix}__panel`);
    panel.id = id;
    setAttr(panel, 'role', 'dialog');
    setAttr(panel, 'aria-modal', 'false');
    setAttr(panel, 'aria-label', label || defaultLabel);
    panel.hidden = true;

    let presetsEl = null;
    if (hasPresets) {
      presetsEl = mk('div', `${prefix}__presets`);
      panel.appendChild(presetsEl);
    }

    const mainEl = mk('div', `${prefix}__main`);
    const headEl = mk('div', `${prefix}__head`);
    const mkNav = (lbl, ic) => {
      const b = mk('button', `${prefix}__nav`);
      setAttr(b, 'aria-label', lbl);
      b.appendChild(iconSm(ic, wrap));
      return b;
    };
    const prevBtn = mkNav(i18n.dateRangePrevMonth, 'chevron-left');
    const titleEl = mk('div', `${prefix}__title`);
    const nextBtn = mkNav(i18n.dateRangeNextMonth, 'chevron-right');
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

  function bindShellLifecycle(inst, readyKey, daySelector, onOpenSeed, onClear, getBounds, onActivateDate, onBeforeClose, onFocusDate) {
    const { wrap, trigger, clearBtn, panel, prevBtn, nextBtn, ctrl } = inst;
    const { signal } = ctrl;

    inst.close = (restoreFocus = false, immediate = false) => {
      onBeforeClose?.();
      hideFloatingPanel(panel, immediate);
      setAttr(trigger, 'aria-expanded', 'false');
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
      inst.rovingDate = focusDate || '';
      inst.render();
      openInst = inst;
      setAttr(trigger, 'aria-expanded', 'true');
      showFloatingPanel(panel, () => placePanel(inst));
      const target = syncRovingDay(inst, focusDate);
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

    wrap.closest('label')?.addEventListener('click', (e) => {
      if (trigger.contains(e.target) || clearBtn.contains(e.target) || panel.contains(e.target)) return;
      e.preventDefault();
      trigger.focus();
      if (panel.hidden || !panel.classList.contains('is-open')) inst.open();
    }, { signal });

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
      inst.rovingDate = '';
      inst.render();
      placePanel(inst);
    };
    prevBtn.addEventListener('click', () => stepMo(-1));
    nextBtn.addEventListener('click', () => stepMo(1));

    inst.gridEl.addEventListener('focusin', (e) => {
      const b = e.target instanceof Element ? e.target.closest(daySelector) : null;
      if (b && !b.disabled && inst.gridEl.contains(b)) syncRovingDay(inst, b.dataset.date || '');
    });
    inst.gridEl.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest(daySelector) : null;
      if (b && !b.disabled) onActivateDate(b.dataset.date || '');
    });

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
      else if (e.key === 'Home') { const dt = parseIso(curIso); if (dt) nextIso = addDays(curIso, -wd(dt)); }
      else if (e.key === 'End') { const dt = parseIso(curIso); if (dt) nextIso = addDays(curIso, 6 - wd(dt)); }
      else return;

      e.preventDefault();
      const { minDate, maxDate } = getBounds();
      nextIso = clamp(nextIso, minDate, maxDate);
      const dt = parseIso(nextIso);
      if (!dt) return;
      inst.rovingDate = nextIso;
      if (dt.getFullYear() !== inst.vy || dt.getMonth() !== inst.vm) {
        inst.vy = dt.getFullYear();
        inst.vm = dt.getMonth();
        inst.render();
        placePanel(inst);
      }
      const target = inst.days.find((b) => b.dataset.date === nextIso && !b.disabled);
      if (target) {
        target.focus();
        syncRovingDay(inst, nextIso);
        onFocusDate?.(nextIso);
      }
    });

    instByWrap.set(wrap, inst);
    instances.add(inst);
  }

  function reuseReady(wrap, key) {
    if (wrap.dataset[key] !== 'true') {
      wrap.dataset[key] = 'true';
      return false;
    }
    const existing = instByWrap.get(wrap);
    if (existing) { existing.syncUi(); if (!existing.panel.hidden) existing.render(); }
    return true;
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
    window.addEventListener('resize', repos, { passive: true });
    document.addEventListener('scroll', repos, { capture: true, passive: true });
    ['hashchange', 'popstate'].forEach((ev) => window.addEventListener(ev, () => openInst?.close(false, true)));
  }

  /* 1. Date Range Picker ([data-kiln-date-range]) */
  function mountDateRange(wrap) {
    if (reuseReady(wrap, 'kilnDateRangeReady')) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    const inputs = [...wrap.querySelectorAll('input')];
    const sIn = wrap.querySelector('[data-kiln-date-start]') || inputs[0] || null;
    const eIn = wrap.querySelector('[data-kiln-date-end]') || inputs[1] || null;
    const saved = hideInputs([sIn, eIn]);
    const shell = createCalendarShell(wrap, 'kiln-date-range', true, true, '', getI18n(wrap).dateRangePlaceholder);
    const hintEl = mk('span', 'kiln-date-range__hint');
    shell.footEl.appendChild(hintEl);

    const inst = {
      ...shell, ctrl, wrap, sIn, eIn, saved, hintEl, pBtns: [], days: [], weekdaysKey: '',
      min: normIso(getAttr(sIn, 'min') || getAttr(wrap, 'data-min')),
      max: normIso(getAttr(eIn, 'max') || getAttr(wrap, 'data-max')),
      start: '', end: '', draft: '', hover: '', rovingDate: '', vy: 2026, vm: 0, emitting: false,
      getAnchorDate: () => inst.draft || inst.start || inst.end,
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
      inst.valueEl.textContent = hasVal ? `${inst.start} ~ ${inst.end}` : (getAttr(wrap, 'data-placeholder') || i18n.dateRangePlaceholder);
      inst.badgeEl.textContent = hasVal ? `${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : '';
      inst.badgeEl.hidden = !hasVal;
      inst.clearBtn.hidden = !hasVal || disabled;
      setAttr(inst.clearBtn, 'aria-label', i18n.dateRangeClearLabel);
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
        setAttr(btn, 'aria-pressed', String(isS || isE));
      });
      syncPresetBtns(inst, 'kiln-date-range__preset', getPresets(), (p) => !inst.draft && inst.start && inst.start === p.start && inst.end === p.end);
      const fmtSpan = (a, b) => `${a} ~ ${b} · ${countDays(a, b)} ${i18n.dateRangeDaysUnit}`;
      hintEl.textContent = inst.draft
        ? (inst.hover ? fmtSpan(rs, re) : `${inst.draft} · ${i18n.dateRangePickEndHint}`)
        : (inst.start && inst.end ? fmtSpan(inst.start, inst.end) : i18n.dateRangeEmptyHint);
      syncRovingDay(inst);
    };

    inst.render = () => {
      syncPresetBtns(inst, 'kiln-date-range__preset', getPresets(), () => false);
      renderCalendarGrid(inst, 'kiln-date-range__day', inst.min, inst.max);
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
      if (emit) emitCommitted(inst, [sIn, eIn], 'kiln:date-range-change', { start: s, end: e, days: s && e ? countDays(s, e) : 0 });
    };

    const pickDay = (iso) => {
      if (!iso) return;
      inst.rovingDate = iso;
      if (!inst.draft) { inst.draft = iso; inst.hover = iso; syncGrid(); }
      else { commit(inst.draft, iso, true); inst.close(true); }
    };

    bindShellLifecycle(
      inst,
      'kilnDateRangeReady',
      '.kiln-date-range__day',
      () => { inst.draft = ''; inst.hover = ''; return { viewDate: inst.end || inst.start || todayOf(wrap), focusDate: inst.start || todayOf(wrap) }; },
      () => commit('', '', true),
      () => ({ minDate: inst.min, maxDate: inst.max }),
      pickDay,
      () => { inst.draft = ''; inst.hover = ''; },
      (nextIso) => { if (inst.draft) { inst.hover = nextIso; syncGrid(); } },
    );

    const initialStart = sIn?.value || '';
    const initialEnd = eIn?.value || '';
    commit(initialStart, initialEnd, false);

    inst.presetsEl?.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__preset') : null;
      const p = b && getPresets().find((it) => it.key === b.dataset.preset);
      if (p?.start && p?.end) { commit(p.start, p.end, true); inst.close(true); }
    });
    inst.gridEl.addEventListener('mouseover', (e) => {
      if (!inst.draft) return;
      const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
      if (b && !b.disabled && b.dataset.date !== inst.hover) { inst.hover = b.dataset.date || ''; syncGrid(); }
    });

    const syncExt = () => { if (!inst.emitting) commit(sIn?.value || '', eIn?.value || '', false); };
    sIn?.addEventListener('change', syncExt, { signal });
    eIn?.addEventListener('change', syncExt, { signal });
    (sIn?.form || eIn?.form || wrap.closest('form'))?.addEventListener('reset', () => {
      queueMicrotask(() => {
        if (signal.aborted) return;
        commit(
          sIn && getAttr(sIn, 'type') !== 'hidden' ? (sIn.value || '') : initialStart,
          eIn && getAttr(eIn, 'type') !== 'hidden' ? (eIn.value || '') : initialEnd,
          false,
        );
      });
    }, { signal });
  }

  /* 2. Single Date & DateTime Picker ([data-kiln-date-picker]) */
  const SINGLE_PRESETS = new Set(['yesterday', 'today', 'tomorrow', 'next7', 'next30', 'now']);

  function mountDatePicker(wrap) {
    if (reuseReady(wrap, 'kilnDatePickerReady')) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    const input = wrap.querySelector('input') || null;
    const saved = hideInputs([input]);
    const hasTime = wrap.hasAttribute('data-kiln-time') && String(getAttr(wrap, 'data-kiln-time')).trim().toLowerCase() !== 'false';
    const rawStep = parseInt(getAttr(wrap, 'data-kiln-minute-step') || '1', 10);
    const minuteStep = Number.isFinite(rawStep) && rawStep >= 1 ? Math.min(30, rawStep) : 1;
    const rawPresets = wrap.hasAttribute('data-kiln-presets') ? String(getAttr(wrap, 'data-kiln-presets') || '').trim().toLowerCase() : 'false';
    const presetKeys = rawPresets === 'false' || rawPresets === 'none'
      ? []
      : (!rawPresets || rawPresets === 'true' ? ['yesterday', 'today', 'tomorrow'] : [...new Set(rawPresets.split(',').map((s) => s.trim()).filter((k) => SINGLE_PRESETS.has(k)))]);

    const i18nInit = getI18n(wrap);
    const shell = createCalendarShell(
      wrap,
      'kiln-date-picker',
      false,
      presetKeys.length > 0,
      presetKeys.length > 0 ? 'kiln-date-picker__panel--presets' : '',
      hasTime ? i18nInit.datePickerTimePlaceholder : i18nInit.datePickerPlaceholder,
    );

    let hourSel = null, minSel = null, timeLabelText = null;
    if (hasTime) {
      const mkTimeSel = (part) => { const s = mk('select', 'kiln-date-picker__time-select'); setAttr(s, 'data-part', part); return s; };
      const timeEl = mk('div', 'kiln-date-picker__time');
      const timeLabelEl = mk('span', 'kiln-date-picker__time-label');
      timeLabelEl.appendChild(iconSm('clock', wrap));
      timeLabelText = mk('span', '', i18nInit.datePickerTimeLabel);
      timeLabelEl.appendChild(timeLabelText);
      const controlsEl = mk('div', 'kiln-date-picker__time-controls');
      hourSel = mkTimeSel('hour');
      const sepEl = mk('span', 'kiln-date-picker__time-sep', ':');
      setAttr(sepEl, 'aria-hidden', 'true');
      minSel = mkTimeSel('minute');
      controlsEl.appendChild(hourSel);
      controlsEl.appendChild(sepEl);
      controlsEl.appendChild(minSel);
      timeEl.appendChild(timeLabelEl);
      timeEl.appendChild(controlsEl);
      shell.mainEl.appendChild(timeEl);
    }

    const quickBtn = mk('button', 'kiln-date-picker__action', hasTime ? i18nInit.datePickerNow : i18nInit.datePickerToday);
    setAttr(quickBtn, 'data-action', hasTime ? 'now' : 'today');
    shell.footEl.appendChild(quickBtn);

    let confirmBtn = null, footClearBtn = null;
    if (hasTime) {
      confirmBtn = mk('button', 'kiln-date-picker__confirm', i18nInit.datePickerConfirm);
      setAttr(confirmBtn, 'data-action', 'confirm');
      shell.footEl.appendChild(confirmBtn);
    } else {
      footClearBtn = mk('button', 'kiln-date-picker__action', i18nInit.datePickerClear);
      setAttr(footClearBtn, 'data-action', 'clear');
      footClearBtn.hidden = true;
      shell.footEl.appendChild(footClearBtn);
    }

    const inst = {
      ...shell, ctrl, wrap, input, saved, hasTime, minuteStep, presetKeys,
      hourSel, minSel, timeLabelText, quickBtn, confirmBtn, footClearBtn,
      pBtns: [], days: [], weekdaysKey: '', minOptionsSig: '',
      value: '', date: '', time: '', draftDate: '', draftHour: '00', draftMinute: '00', rovingDate: '',
      vy: 2026, vm: 0, emitting: false,
      getAnchorDate: () => (hasTime ? (inst.draftDate || inst.date) : inst.date),
    };

    const isClearable = () => String(getAttr(wrap, 'data-kiln-clearable') || '').trim().toLowerCase() !== 'false';

    const getBounds = () => {
      const rMin = getAttr(input, 'min') || getAttr(wrap, 'data-min') || '';
      const rMax = getAttr(input, 'max') || getAttr(wrap, 'data-max') || '';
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
      const defs = {
        yesterday: ['datePickerPresetYesterday', -1],
        today: ['datePickerToday', 0],
        tomorrow: ['datePickerPresetTomorrow', 1],
        next7: ['datePickerPresetNext7', 7],
        next30: ['datePickerPresetNext30', 30],
        now: ['datePickerNow', 0, true],
      };
      return presetKeys.map((key) => {
        const [i18nKey, offset, isNow = false] = defs[key];
        const date = offset ? addDays(today, offset) : today;
        return { key, label: i18n[i18nKey], date, isNow, disabled: outOfBounds(date, bounds.minDate, bounds.maxDate) };
      });
    };

    const syncTimeSelects = () => {
      if (!hasTime) return;
      const addOpt = (sel, n) => { const v = pad2(n); const o = mk('option', '', v); o.value = v; sel.appendChild(o); };
      if (!hourSel.children.length) for (let h = 0; h < 24; h += 1) addOpt(hourSel, h);
      const mins = [];
      for (let m = 0; m < 60; m += minuteStep) mins.push(m);
      const curM = +inst.draftMinute;
      if (!Number.isNaN(curM) && curM >= 0 && curM <= 59 && !mins.includes(curM)) { mins.push(curM); mins.sort((a, b) => a - b); }
      const sig = mins.join(',');
      if (inst.minOptionsSig !== sig) {
        inst.minOptionsSig = sig;
        clearChildren(minSel);
        mins.forEach((m) => addOpt(minSel, m));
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
      const placeholder = getAttr(wrap, 'data-kiln-placeholder') || getAttr(wrap, 'data-placeholder') || (hasTime ? i18n.datePickerTimePlaceholder : i18n.datePickerPlaceholder);
      inst.trigger.disabled = disabled;
      wrap.classList.toggle('has-value', hasVal);
      inst.valueEl.textContent = hasVal ? (hasTime ? `${inst.date} ${inst.time}` : inst.date) : placeholder;
      inst.clearBtn.hidden = !hasVal || disabled || !isClearable();
      setAttr(inst.clearBtn, 'aria-label', i18n.datePickerClearLabel);
      if (!getAttr(wrap, 'aria-label')) setAttr(inst.panel, 'aria-label', placeholder);
    };

    const syncGrid = () => {
      const i18n = getI18n(wrap);
      const bounds = getBounds();
      const activeDate = hasTime ? inst.draftDate : inst.date;
      inst.days.forEach((btn) => {
        const isSel = Boolean(activeDate && btn.dataset.date === activeDate);
        btn.classList.toggle('is-selected', isSel);
        setAttr(btn, 'aria-pressed', String(isSel));
      });
      if (inst.pBtns.length) {
        syncPresetBtns(inst, 'kiln-date-picker__preset', getPresets(bounds), (p) => activeDate && !p.isNow && activeDate === p.date);
      }
      const today = todayOf(wrap);
      quickBtn.textContent = hasTime ? i18n.datePickerNow : i18n.datePickerToday;
      quickBtn.disabled = outOfBounds(today, bounds.minDate, bounds.maxDate);
      if (hasTime) {
        timeLabelText.textContent = i18n.datePickerTimeLabel;
        setAttr(hourSel, 'aria-label', i18n.datePickerHourLabel);
        setAttr(minSel, 'aria-label', i18n.datePickerMinuteLabel);
        confirmBtn.textContent = i18n.datePickerConfirm;
        syncTimeSelects();
      } else if (footClearBtn) {
        footClearBtn.textContent = i18n.datePickerClear;
        footClearBtn.hidden = !inst.value || !isClearable();
      }
      syncRovingDay(inst);
    };

    inst.render = () => {
      const bounds = getBounds();
      if (inst.presetsEl) syncPresetBtns(inst, 'kiln-date-picker__preset', getPresets(bounds), () => false);
      renderCalendarGrid(inst, 'kiln-date-picker__day', bounds.minDate, bounds.maxDate);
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
      if (emit) emitCommitted(inst, [input], 'kiln:date-change', { value: inst.value, date: inst.date, time: inst.time });
    };

    const pickDay = (iso) => {
      if (!iso) return;
      inst.rovingDate = iso;
      if (!hasTime) { commit(iso, true); inst.close(true); }
      else { inst.draftDate = iso; clampDraft(); syncGrid(); }
    };

    const clampedToday = (b = getBounds()) => clamp(todayOf(wrap), b.minDate, b.maxDate) || todayOf(wrap);

    bindShellLifecycle(
      inst,
      'kilnDatePickerReady',
      '.kiln-date-picker__day',
      () => {
        inst.draftDate = inst.date;
        if (hasTime) [inst.draftHour, inst.draftMinute] = inst.time ? inst.time.split(':') : ['00', '00'];
        return { viewDate: inst.date || clampedToday(), focusDate: inst.date || todayOf(wrap) };
      },
      () => commit('', true),
      getBounds,
      pickDay,
    );

    const initialDefault = input && 'defaultValue' in input ? input.defaultValue : null;
    commit(input?.value || getAttr(input, 'value') || getAttr(wrap, 'data-value') || '', false);
    const initialVal = inst.value;

    inst.presetsEl?.addEventListener('click', (e) => {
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

    if (hasTime) {
      const onTimeChange = () => {
        const h = parseInt(hourSel.value, 10), m = parseInt(minSel.value, 10);
        if (Number.isFinite(h) && h >= 0 && h <= 23) inst.draftHour = pad2(h);
        if (Number.isFinite(m) && m >= 0 && m <= 59) inst.draftMinute = pad2(m);
        if (!inst.draftDate) inst.draftDate = clampedToday();
        clampDraft();
        syncGrid();
      };
      hourSel.addEventListener('change', onTimeChange);
      minSel.addEventListener('change', onTimeChange);
      confirmBtn.addEventListener('click', () => {
        const d = inst.draftDate || clampedToday();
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
        const nextRaw = input && 'defaultValue' in input && (input.defaultValue !== '' || initialDefault !== '' || getAttr(input, 'type') !== 'hidden')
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
