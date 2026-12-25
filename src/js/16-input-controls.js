/* Enhanced Input Controls: InputNumber Stepper & Range Slider */
(() => {
  const boundNumbers = new Map();
  const boundSliders = new Map();
  const boundOtps = new Map();

  function precisionOf(numStr) {
    const raw = String(numStr || '').trim().toLowerCase();
    if (!raw) return 0;
    const expIdx = raw.indexOf('e');
    let mantissa = raw;
    let exp = 0;
    if (expIdx !== -1) {
      mantissa = raw.slice(0, expIdx);
      exp = parseInt(raw.slice(expIdx + 1), 10) || 0;
    }
    const dotIdx = mantissa.indexOf('.');
    const frac = dotIdx === -1 ? 0 : mantissa.length - dotIdx - 1;
    return Math.max(0, frac - exp);
  }

  function parseBound(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  function roundTo(val, decimals) {
    if (decimals <= 0) return String(Math.round(val));
    const factor = 10 ** decimals;
    return String(Math.round((val + Number.EPSILON) * factor) / factor);
  }

  function initNumber(root) {
    if (boundNumbers.has(root)) return;
    const input = root.querySelector('.kiln-number__input, input[type="number"]');
    const decBtn = root.querySelector('[data-kiln-number-dec]');
    const incBtn = root.querySelector('[data-kiln-number-inc]');
    if (!input) return;
    const ctrl = new AbortController();
    const sig = { signal: ctrl.signal };
    boundNumbers.set(root, ctrl);

    const syncButtons = () => {
      const disabled = Boolean(input.disabled || input.readOnly);
      const min = parseBound(input.getAttribute('min'));
      const max = parseBound(input.getAttribute('max'));
      const val = parseBound(input.value);
      if (decBtn) decBtn.disabled = disabled || (min !== null && val !== null && val <= min);
      if (incBtn) incBtn.disabled = disabled || (max !== null && val !== null && val >= max);
    };

    const stepBy = (dir) => {
      if (input.disabled || input.readOnly) return;
      const stepRaw = input.getAttribute('step');
      const step = stepRaw && stepRaw !== 'any' && Number.isFinite(Number(stepRaw)) && Number(stepRaw) > 0
        ? Number(stepRaw)
        : 1;
      const min = parseBound(input.getAttribute('min'));
      const max = parseBound(input.getAttribute('max'));
      const cur = parseBound(input.value);
      const decimals = Math.max(precisionOf(stepRaw), precisionOf(input.value));
      let next = cur === null ? (min !== null ? min : 0) : cur + dir * step;
      if (min !== null && next < min) next = min;
      if (max !== null && next > max) next = max;
      input.value = roundTo(next, decimals);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      syncButtons();
    };

    const clampOnBlur = () => {
      const min = parseBound(input.getAttribute('min'));
      const max = parseBound(input.getAttribute('max'));
      const val = parseBound(input.value);
      if (val === null) {
        syncButtons();
        return;
      }
      let clamped = val;
      if (min !== null && clamped < min) clamped = min;
      if (max !== null && clamped > max) clamped = max;
      if (clamped !== val) {
        input.value = String(clamped);
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      syncButtons();
    };

    decBtn?.addEventListener('click', () => stepBy(-1), sig);
    incBtn?.addEventListener('click', () => stepBy(1), sig);
    input.addEventListener('input', syncButtons, sig);
    input.addEventListener('change', syncButtons, sig);
    input.addEventListener('blur', clampOnBlur, sig);
    input.form?.addEventListener('reset', () => {
      window.setTimeout(() => { if (!ctrl.signal.aborted) syncButtons(); }, 0);
    }, sig);
    syncButtons();
  }

  function initSlider(root) {
    if (boundSliders.has(root)) return;
    const input = root.querySelector('.kiln-slider__input, input[type="range"]');
    if (!input) return;
    const ctrl = new AbortController();
    const sig = { signal: ctrl.signal };
    boundSliders.set(root, ctrl);

    const output = root.querySelector('[data-kiln-slider-value]');
    const suffix = root.getAttribute('data-kiln-slider-suffix') || '';

    const syncSlider = () => {
      const min = parseBound(input.getAttribute('min')) ?? 0;
      const max = parseBound(input.getAttribute('max')) ?? 100;
      const val = parseBound(input.value) ?? min;
      const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
      input.style.setProperty('--kiln-slider-pct', `${pct}%`);
      if (output) output.textContent = `${val}${suffix}`;
    };

    input.addEventListener('input', syncSlider, sig);
    input.addEventListener('change', syncSlider, sig);
    input.form?.addEventListener('reset', () => {
      window.setTimeout(() => { if (!ctrl.signal.aborted) syncSlider(); }, 0);
    }, sig);
    syncSlider();
  }

  function initOtp(root) {
    if (boundOtps.has(root)) return;
    const cells = Array.from(root.querySelectorAll('.kiln-otp__cell'));
    if (!cells.length) return;
    const ctrl = new AbortController();
    const sig = { signal: ctrl.signal };
    boundOtps.set(root, ctrl);

    const mode = root.getAttribute('data-kiln-otp-mode') === 'alphanumeric' ? 'alphanumeric' : 'numeric';
    const hidden = root.querySelector('input[type="hidden"][data-kiln-otp-value], [data-kiln-otp-value]');

    const sanitize = (raw) => {
      const text = String(raw || '');
      return mode === 'numeric'
        ? text.replace(/\D+/g, '')
        : text.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase();
    };

    const getValue = () => cells.map((cell) => sanitize(cell.value).slice(0, 1)).join('');

    const syncHidden = (value, emitInput = true) => {
      if (!hidden) return;
      hidden.value = value;
      if (emitInput) {
        hidden.dispatchEvent(new Event('input', { bubbles: true }));
        hidden.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };

    const emitChange = (emitHidden = true) => {
      const value = getValue();
      const complete = value.length === cells.length;
      syncHidden(value, emitHidden);
      root.dispatchEvent(new CustomEvent('kiln:otp-change', {
        bubbles: true,
        detail: { value, complete },
      }));
      return { value, complete };
    };

    const emitComplete = (value) => {
      root.dispatchEvent(new CustomEvent('kiln:otp-complete', {
        bubbles: true,
        detail: { value, complete: true },
      }));
    };

    const clearState = () => {
      root.classList.remove('is-invalid', 'is-valid', 'is-shaking');
    };

    const fillFrom = (raw, startIndex = 0, { triggerComplete = true, moveFocus = true } = {}) => {
      const clean = sanitize(raw);
      if (!clean) return;
      const start = clean.length >= cells.length ? 0 : startIndex;
      for (let i = 0; i < clean.length && start + i < cells.length; i += 1) {
        const target = cells[start + i];
        if (target.disabled || target.readOnly) continue;
        target.value = clean[i];
      }
      clearState();
      const { value, complete } = emitChange(true);
      if (moveFocus) {
        const nextIdx = complete
          ? cells.length - 1
          : Math.min(start + clean.length, cells.length - 1);
        cells[nextIdx]?.focus?.();
      }
      if (complete && triggerComplete) emitComplete(value);
    };

    // Sync initial value if server pre-filled cells or hidden field
    const initialFromCells = getValue();
    if (initialFromCells) {
      syncHidden(initialFromCells, false);
    } else if (hidden?.value) {
      const cleanInit = sanitize(hidden.value).slice(0, cells.length);
      cells.forEach((cell, i) => {
        const ch = cleanInit[i] || '';
        cell.value = ch;
        cell.defaultValue = ch;
      });
      syncHidden(cleanInit, false);
    }

    let composing = false;
    const handleCellInput = (cell, index) => {
      if (cell.disabled || cell.readOnly) return;
      const clean = sanitize(cell.value);
      if (clean.length > 1) {
        fillFrom(clean, index, { triggerComplete: true, moveFocus: true });
        return;
      }
      cell.value = clean;
      clearState();
      const { value, complete } = emitChange(true);
      if (clean && index < cells.length - 1) {
        cells[index + 1]?.focus?.();
      }
      if (clean && complete) {
        emitComplete(value);
      }
    };

    cells.forEach((cell, index) => {
      cell.addEventListener('focus', () => cell.select?.(), sig);
      cell.addEventListener('compositionstart', () => { composing = true; }, sig);
      cell.addEventListener('compositionend', () => {
        composing = false;
        handleCellInput(cell, index);
      }, sig);
      cell.addEventListener('input', (e) => {
        if (composing || e?.isComposing) return;
        handleCellInput(cell, index);
      }, sig);

      cell.addEventListener('keydown', (e) => {
        if (cell.disabled || cell.readOnly || composing || e.isComposing) return;
        if (e.key === 'Backspace') {
          clearState();
          if (cell.value) {
            cell.value = '';
            emitChange(true);
            e.preventDefault();
          } else if (index > 0) {
            const prev = cells[index - 1];
            if (!prev.disabled && !prev.readOnly) {
              prev.value = '';
              prev.focus?.();
              emitChange(true);
            }
            e.preventDefault();
          }
        } else if (e.key === 'ArrowLeft' && index > 0) {
          e.preventDefault();
          cells[index - 1]?.focus?.();
        } else if (e.key === 'ArrowRight' && index < cells.length - 1) {
          e.preventDefault();
          cells[index + 1]?.focus?.();
        } else if (e.key === 'Home') {
          e.preventDefault();
          cells[0]?.focus?.();
        } else if (e.key === 'End') {
          e.preventDefault();
          cells[cells.length - 1]?.focus?.();
        }
      }, sig);

      cell.addEventListener('paste', (e) => {
        if (cell.disabled || cell.readOnly) return;
        e.preventDefault?.();
        const raw = e.clipboardData?.getData?.('text') || '';
        fillFrom(raw, index, { triggerComplete: true, moveFocus: true });
      }, sig);
    });

    root.addEventListener('animationend', () => {
      root.classList.remove('is-shaking');
    }, sig);

    const form = root.closest?.('form');
    if (form) {
      form.addEventListener('reset', () => {
        const syncReset = () => {
          if (ctrl.signal.aborted) return;
          clearState();
          const resetVal = getValue();
          syncHidden(resetVal, false);
          root.dispatchEvent(new CustomEvent('kiln:otp-change', {
            bubbles: true,
            detail: { value: resetVal, complete: resetVal.length === cells.length },
          }));
        };
        if (typeof queueMicrotask === 'function') queueMicrotask(syncReset);
        else setTimeout(syncReset, 0);
      }, sig);
    }
  }

  registerCleanup((scope) => {
    [boundNumbers, boundSliders, boundOtps].forEach((map) => {
      for (const [el, ctrl] of [...map.entries()]) {
        if (!el.isConnected || (scope && scope.contains?.(el))) {
          ctrl.abort();
          map.delete(el);
        }
      }
    });
  });

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-number]').forEach(initNumber);
    queryAllWithSelf(scope, '[data-kiln-slider]').forEach(initSlider);
    queryAllWithSelf(scope, '[data-kiln-otp]').forEach(initOtp);
  });
})();
