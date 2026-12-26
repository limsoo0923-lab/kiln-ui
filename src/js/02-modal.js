/* Unified Modal, Drawer & Promise-based Confirm Engine */
const overlayEngine = (() => {
  const modalStack = [];
  const origins = new Map();
  let activeModal = null;
  let pendingConfirm = null;
  let pendingPrompt = null;
  let backgroundInertState = null;
  let backdropPress = null;
  let listenersBound = false;

  const focusableSelector =
    'a[href], button, input, select, textarea, summary, [tabindex]';

  function canFocus(element) {
    return element instanceof HTMLElement && element.isConnected &&
      !element.matches(':disabled, [aria-disabled="true"]') &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
      (typeof element.getClientRects !== 'function' || element.getClientRects().length > 0);
  }

  function getFocusable(modal) {
    return [...modal.querySelectorAll(focusableSelector)].filter((element) => element.tabIndex >= 0 && canFocus(element));
  }

  function getDialog(modal) {
    return modal.querySelector('.kiln-modal__dialog, .kiln-drawer__panel, [role="dialog"], [role="alertdialog"]') || modal;
  }

  function focusDialog(modal) {
    const cancel = modal.querySelector('[data-confirm-cancel]');
    const explicit = modal.querySelector('[data-kiln-initial-focus], [data-modal-initial-focus]');
    const firstInput = [...modal.querySelectorAll('input:not([type="hidden"]):not([readonly]), select, textarea:not([readonly])')]
      .find((element) => element.tabIndex >= 0 && canFocus(element));
    const target = [cancel, explicit, firstInput, getFocusable(modal)[0]].find(canFocus);
    const dialog = getDialog(modal);
    if (!target && !dialog.hasAttribute('tabindex')) dialog.tabIndex = -1;
    (target || dialog).focus({ preventScroll: true });
  }

  function findModal(id) {
    if (!id) return null;
    if (id instanceof Element) return id;
    return document.getElementById(id);
  }

  function applyBackgroundInert(portal) {
    if (backgroundInertState) return;
    const candidates = [hostAdapter.background?.(), ...document.querySelectorAll('.kiln-admin')];
    const targets = [...new Set(candidates.filter((node) => node && !node.contains(portal) && !portal.contains(node)))];
    backgroundInertState = true;
    acquireInert('modal', targets);
  }

  function restoreBackgroundInert() {
    if (!backgroundInertState) return;
    backgroundInertState = null;
    releaseInert('modal');
  }

  function ensureConfirmDialog() {
    let dialog = findModal('kiln-confirm-dialog') || findModal('kiln-confirm-action');
    if (dialog) return dialog;
    dialog = document.createElement('div');
    dialog.id = 'kiln-confirm-dialog';
    dialog.className = 'kiln-modal kiln-modal--sm kiln-confirm';
    dialog.setAttribute('data-kiln-modal', '');
    dialog.setAttribute('aria-hidden', 'true');
    dialog.setAttribute('inert', '');
    dialog.innerHTML = `
      <div class="kiln-modal__dialog" role="alertdialog" aria-modal="true" aria-labelledby="kiln-confirm-title" aria-describedby="kiln-confirm-body kiln-confirm-description">
        <button type="button" class="kiln-modal__close kiln-confirm__close" data-kiln-modal-close data-confirm-close>${iconMarkup('x')}</button>
        <div class="kiln-modal__body kiln-confirm__content">
          <div class="kiln-confirm__title-row">
            <span class="kiln-confirm__icon" data-confirm-icon hidden>${iconMarkup('triangle-alert')}</span>
            <h2 class="kiln-modal__title kiln-confirm__title" id="kiln-confirm-title" data-confirm-title></h2>
          </div>
          <div class="kiln-confirm__copy">
            <div class="kiln-confirm__body" id="kiln-confirm-body" data-confirm-body></div>
            <p class="kiln-confirm__description" id="kiln-confirm-description" data-confirm-description hidden></p>
            <ul class="kiln-confirm__details" data-confirm-details hidden></ul>
            <label class="kiln-field kiln-confirm__verification" data-confirm-verification hidden>
              <span class="kiln-label" data-confirm-verification-label></span>
              <input class="kiln-input" type="text" autocomplete="off" spellcheck="false">
            </label>
          </div>
        </div>
        <footer class="kiln-modal__foot kiln-confirm__actions">
          <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close data-confirm-cancel></button>
          <button type="button" class="kiln-btn" data-confirm-submit></button>
        </footer>
      </div>`;
    getPortal().appendChild(dialog);
    return dialog;
  }

  function ensurePromptDialog() {
    let dialog = findModal('kiln-prompt-dialog');
    if (dialog) return dialog;
    dialog = document.createElement('div');
    dialog.id = 'kiln-prompt-dialog';
    dialog.className = 'kiln-modal kiln-modal--sm kiln-confirm kiln-prompt';
    dialog.setAttribute('data-kiln-modal', '');
    dialog.setAttribute('aria-hidden', 'true');
    dialog.setAttribute('inert', '');
    dialog.innerHTML = `
      <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="kiln-prompt-title" aria-describedby="kiln-prompt-desc">
        <button type="button" class="kiln-modal__close kiln-confirm__close" data-kiln-modal-close data-prompt-close>${iconMarkup('x')}</button>
        <form class="kiln-prompt__form" data-prompt-form novalidate>
          <div class="kiln-modal__body kiln-confirm__content">
            <div class="kiln-confirm__title-row">
              <span class="kiln-confirm__icon" data-prompt-icon hidden>${iconMarkup('pencil')}</span>
              <h2 class="kiln-modal__title kiln-confirm__title" id="kiln-prompt-title" data-prompt-title></h2>
            </div>
            <div class="kiln-confirm__copy">
              <p class="kiln-confirm__description" id="kiln-prompt-desc" data-prompt-desc hidden></p>
              <label class="kiln-field kiln-prompt__field">
                <span class="kiln-label" data-prompt-label hidden></span>
                <input class="kiln-input" type="text" data-prompt-input data-kiln-initial-focus autocomplete="off">
                <span class="kiln-error" data-prompt-error hidden></span>
              </label>
            </div>
          </div>
          <footer class="kiln-modal__foot kiln-confirm__actions">
            <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close data-prompt-cancel></button>
            <button type="submit" class="kiln-btn kiln-btn--primary" data-prompt-submit></button>
          </footer>
        </form>
      </div>`;
    const form = dialog.querySelector('[data-prompt-form]');
    const input = dialog.querySelector('[data-prompt-input]');
    const errorEl = dialog.querySelector('[data-prompt-error]');
    input?.addEventListener('input', () => {
      if (errorEl) errorEl.hidden = true;
      input.removeAttribute('aria-invalid');
    });
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!pendingPrompt || pendingPrompt.modal !== activeModal || isBusy(activeModal)) return;
      const val = input.value;
      if (typeof pendingPrompt.validate === 'function') {
        const result = pendingPrompt.validate(val);
        if (typeof result === 'string' && result.trim()) {
          errorEl.textContent = result;
          errorEl.hidden = false;
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          return;
        }
        if (result === false) {
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          return;
        }
      }
      const resolve = pendingPrompt.resolve;
      pendingPrompt = null;
      close();
      if (typeof resolve === 'function') resolve(val);
    });
    getPortal().appendChild(dialog);
    return dialog;
  }

  let savedBodyPaddingRight = null;

  function lockScroll() {
    if (typeof acquireScrollLock === 'function') {
      acquireScrollLock('modal');
      return;
    }
    if (document.documentElement.classList.contains('kiln-modal-open')) return;
    const root = document.documentElement;
    const canMeasure = typeof root.getBoundingClientRect === 'function';
    const beforeWidth = canMeasure ? root.getBoundingClientRect().width : 0;
    root.classList.add('kiln-modal-open');
    document.body.classList.add('kiln-modal-open');
    const afterWidth = canMeasure ? root.getBoundingClientRect().width : 0;
    const delta = canMeasure ? Math.max(0, Math.round(afterWidth - beforeWidth)) : 0;
    if (delta > 0) {
      savedBodyPaddingRight = document.body.style.paddingRight;
      const computedPad = typeof window.getComputedStyle === 'function'
        ? (parseFloat(window.getComputedStyle(document.body).paddingRight) || 0)
        : 0;
      document.body.style.paddingRight = `${computedPad + delta}px`;
      root.style?.setProperty('--kiln-scrollbar-compensation', `${delta}px`);
    }
  }

  function unlockScroll() {
    if (typeof releaseScrollLock === 'function') {
      releaseScrollLock('modal');
      return;
    }
    document.body.classList.remove('kiln-modal-open');
    document.documentElement.classList.remove('kiln-modal-open');
    document.documentElement.style?.removeProperty('--kiln-scrollbar-compensation');
    if (savedBodyPaddingRight !== null) {
      document.body.style.paddingRight = savedBodyPaddingRight;
      savedBodyPaddingRight = null;
    }
  }

  function open(target, trigger = null, source = null) {
    const modal = findModal(target);
    if (!modal || modalStack.some((frame) => frame.modal === modal)) return;
    const parent = modalStack.at(-1);
    const focused = getFloatingTrigger(trigger || document.activeElement);
    const savedTrigger = focused instanceof HTMLElement ? focused : null;
    const themeSource = source || savedTrigger?.closest('.kiln-admin') || parent?.themeSource || modal.closest('.kiln-admin') || origins.get(modal)?.parentElement?.closest('.kiln-admin');
    closeAllFloating();
    const portal = getPortal(themeSource);
    if (!portal.contains(modal)) {
      if (modal.parentNode) {
        const anchor = document.createComment('kiln-overlay');
        modal.before(anchor);
        origins.set(modal, anchor);
      }
      portal.appendChild(modal);
      void modal.offsetWidth;
    } else if (portal.lastElementChild !== modal) {
      portal.appendChild(modal);
    }

    applyBackgroundInert(portal);
    if (activeModal && activeModal !== modal) {
      activeModal.classList?.add('is-stacked-parent');
      activeModal.setAttribute('aria-hidden', 'true');
      activeModal.setAttribute('inert', '');
    }

    activeModal = modal;
    if (themeSource) overlayOwners.set(modal, themeSource);
    modalStack.push({ modal, trigger: savedTrigger, themeSource, lastFocus: null });
    modal.removeAttribute('inert');
    void modal.offsetWidth;
    modal.setAttribute('aria-hidden', 'false');
    lockScroll();
    modal.dispatchEvent(new CustomEvent('kiln:modal-open', { bubbles: true }));

    window.requestAnimationFrame(() => {
      if (activeModal === modal) focusDialog(modal);
    });
  }

  function close() {
    if (!activeModal) return;
    closeAllFloating();
    const closing = activeModal;
    const frame = modalStack.pop();
    const trigger = frame?.trigger || null;

    if (pendingConfirm?.modal === closing) {
      const resolve = pendingConfirm.resolve;
      pendingConfirm = null;
      if (typeof resolve === 'function') resolve(false);
    }
    if (pendingPrompt?.modal === closing) {
      const resolve = pendingPrompt.resolve;
      pendingPrompt = null;
      if (typeof resolve === 'function') resolve(null);
    }

    closing.dispatchEvent(new CustomEvent('kiln:modal-close', { bubbles: true }));
    closing.setAttribute('aria-hidden', 'true');
    closing.setAttribute('inert', '');

    overlayOwners.delete(closing);
    const parent = modalStack.at(-1);
    activeModal = parent?.modal || null;
    if (activeModal) {
      activeModal.classList?.remove('is-stacked-parent');
      activeModal.removeAttribute('inert');
      activeModal.setAttribute('aria-hidden', 'false');
      syncPortalTheme(parent.themeSource);
    } else {
      restoreBackgroundInert();
      unlockScroll();
    }

    if (canFocus(trigger) && (!activeModal || activeModal.contains(trigger))) {
      trigger.focus({ preventScroll: true });
    } else if (activeModal) {
      if (canFocus(parent.lastFocus)) {
        parent.lastFocus.focus({ preventScroll: true });
      } else {
        focusDialog(activeModal);
      }
    } else if (frame?.themeSource?.isConnected) {
      getFocusable(frame.themeSource)[0]?.focus({ preventScroll: true });
    }
  }

  function isBusy(modal) {
    return modal.matches('[aria-busy="true"]') || getDialog(modal).matches('[aria-busy="true"]');
  }

  function requestClose(trigger = null, reason = 'api') {
    if (!activeModal || isBusy(activeModal)) return;
    const modalToClose = activeModal;
    const beforeClose = new CustomEvent('kiln:modal-before-close', {
      bubbles: true,
      cancelable: true,
      detail: { reason, trigger },
    });
    if (!modalToClose.dispatchEvent(beforeClose) || activeModal !== modalToClose) return;
    const isConfirm = modalToClose.id === 'kiln-confirm-dialog' || modalToClose.id === 'kiln-confirm-action' || modalToClose.id === 'kiln-prompt-dialog';
    const dirtyForms = isConfirm
      ? []
      : [...modalToClose.querySelectorAll('form')].filter((form) => form.dataset.dirty === 'true');

    if (dirtyForms.length === 0) {
      close();
      return;
    }

    const returnFocus = trigger || modalStack.at(-1).lastFocus;
    confirm({
      root: modalToClose,
      title: t('unsavedModalTitle', modalToClose),
      body: t('unsavedModalBody', modalToClose),
      confirmLabel: t('unsavedModalConfirm', modalToClose),
      cancelLabel: t('unsavedModalCancel', modalToClose),
    }, returnFocus, { keepEditing: true }).then((confirmed) => {
      if (!confirmed || activeModal !== modalToClose || isBusy(modalToClose)) return;
      dirtyForms.forEach((form) => form.dispatchEvent(new CustomEvent('kiln:modal-discard')));
      close();
    });
  }

  function confirm(options = {}, trigger = null, { keepEditing = false } = {}) {
    if (pendingConfirm || pendingPrompt) return Promise.resolve(false);
    options = { ...options, root: options.root || sourceRoot(trigger) || modalStack.at(-1)?.themeSource || feedbackRoot() };
    return new Promise((resolve) => {
      const modal = ensureConfirmDialog();
      const titleEl = modal.querySelector('[data-confirm-title]');
      const descEl = modal.querySelector('[data-confirm-description]');
      const bodyEl = modal.querySelector('[data-confirm-body]');
      const iconEl = modal.querySelector('[data-confirm-icon]');
      const submitBtn = modal.querySelector('[data-confirm-submit]');
      const cancelBtn = modal.querySelector('[data-confirm-cancel]');
      const closeBtn = modal.querySelector('[data-confirm-close]');
      const danger = options.danger === true;
      const warning = options.warning === true || keepEditing;
      const details = modal.querySelector('[data-confirm-details]');
      const verification = modal.querySelector('[data-confirm-verification]');
      const verificationInput = verification?.querySelector('input');
      const verificationCode = options.verification?.code;

      if (options.verification && (!verificationInput || !verificationCode)) {
        resolve(false);
        return;
      }

      const tone = danger ? 'danger' : (warning ? 'warning' : 'default');
      modal.setAttribute('data-confirm-tone', tone);
      if (titleEl) titleEl.textContent = options.title || t('confirmDefaultTitle', options.root);
      if (descEl) {
        descEl.textContent = options.description || '';
        descEl.hidden = !options.description;
      }
      if (bodyEl) {
        const rawBody = options.body === undefined ? t('confirmDefaultBody', options.root) : String(options.body || '');
        const paragraphs = rawBody.split(/\r?\n\s*\r?\n/).map((part) => part.trim()).filter(Boolean);
        bodyEl.replaceChildren(...paragraphs.map((text) => {
          const p = document.createElement('p');
          p.className = 'kiln-confirm__paragraph';
          p.textContent = text;
          return p;
        }));
        bodyEl.hidden = !paragraphs.length;
      }
      if (details) {
        details.replaceChildren(...(options.details || []).map((item) => {
          const row = document.createElement('li');
          row.textContent = item;
          return row;
        }));
        details.hidden = !details.childElementCount;
      }
      if (verification && verificationInput) {
        verification.hidden = !verificationCode;
        verification.querySelector('[data-confirm-verification-label]').textContent = options.verification?.label || verificationCode || '';
        verificationInput.value = '';
        verificationInput.oninput = verificationCode ? () => {
          if (submitBtn) submitBtn.disabled = verificationInput.value.trim() !== verificationCode;
        } : null;
      }
      if (iconEl) {
        const customIcon = typeof options.icon === 'string' ? options.icon.trim() : '';
        const iconName = (options.icon === false || options.icon === null)
          ? ''
          : (customIcon || ((danger || warning) ? 'triangle-alert' : ''));
        const showIcon = Boolean(iconName);
        iconEl.hidden = !showIcon;
        iconEl.classList.toggle('is-danger', danger);
        iconEl.classList.toggle('is-warning', !danger && warning);
        if (showIcon) {
          const spriteUrl = typeof resolveSpriteUrl === 'function'
            ? resolveSpriteUrl(options.root)
            : './dist/icons/kiln-ui.svg';
          iconEl.querySelector('use')?.setAttribute('href', `${spriteUrl}#${iconName}`);
        }
      }
      if (closeBtn) {
        closeBtn.hidden = keepEditing;
        closeBtn.setAttribute('aria-label', t('closeDialog', options.root));
      }
      if (cancelBtn) {
        cancelBtn.textContent = options.cancelLabel || t('cancelLabel', options.root);
        cancelBtn.classList.toggle('kiln-btn--primary', keepEditing);
        cancelBtn.classList.toggle('kiln-btn--secondary', !keepEditing);
      }
      if (submitBtn) {
        submitBtn.disabled = Boolean(verificationCode);
        submitBtn.textContent = options.confirmLabel || t('confirmLabel', options.root);
        submitBtn.classList.toggle('kiln-btn--danger-solid', danger);
        submitBtn.classList.toggle('kiln-btn--primary', !danger && !keepEditing);
        submitBtn.classList.toggle('kiln-btn--ghost', keepEditing);
      }
      if (cancelBtn && submitBtn && cancelBtn.parentElement && cancelBtn.parentElement === submitBtn.parentElement) {
        const btnParent = cancelBtn.parentElement;
        if (keepEditing) {
          btnParent.insertBefore(cancelBtn, submitBtn.nextSibling || null);
        } else {
          btnParent.insertBefore(submitBtn, cancelBtn.nextSibling || null);
        }
      }

      pendingConfirm = { modal, resolve, verificationInput, verificationCode };
      open(modal, trigger, options.root);
    });
  }

  function prompt(options = {}, trigger = null) {
    if (pendingPrompt || pendingConfirm) return Promise.resolve(null);
    options = { ...options, root: options.root || sourceRoot(trigger) || modalStack.at(-1)?.themeSource || feedbackRoot() };
    return new Promise((resolve) => {
      const modal = ensurePromptDialog();
      const titleEl = modal.querySelector('[data-prompt-title]');
      const descEl = modal.querySelector('[data-prompt-desc]');
      const labelEl = modal.querySelector('[data-prompt-label]');
      const inputEl = modal.querySelector('[data-prompt-input]');
      const errorEl = modal.querySelector('[data-prompt-error]');
      const iconEl = modal.querySelector('[data-prompt-icon]');
      const cancelBtn = modal.querySelector('[data-prompt-cancel]');
      const submitBtn = modal.querySelector('[data-prompt-submit]');

      if (titleEl) titleEl.textContent = options.title || t('confirmDefaultTitle', options.root);
      if (descEl) {
        descEl.textContent = options.description || '';
        descEl.hidden = !options.description;
      }
      if (labelEl) {
        labelEl.textContent = options.label || '';
        labelEl.hidden = !options.label;
      }
      if (inputEl) {
        inputEl.type = options.inputType || 'text';
        inputEl.placeholder = options.placeholder || '';
        inputEl.value = options.defaultValue ?? '';
        inputEl.removeAttribute('aria-invalid');
      }
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.hidden = true;
      }
      if (iconEl) {
        const customIcon = typeof options.icon === 'string' ? options.icon.trim() : '';
        iconEl.hidden = !customIcon;
        if (customIcon) {
          iconEl.querySelector('use')?.setAttribute('href', `${resolveSpriteUrl(options.root)}#${customIcon}`);
        }
      }
      const promptCloseBtn = modal.querySelector('[data-prompt-close]');
      if (promptCloseBtn) promptCloseBtn.setAttribute('aria-label', t('closeDialog', options.root));
      if (cancelBtn) cancelBtn.textContent = options.cancelLabel || t('cancelLabel', options.root);
      if (submitBtn) submitBtn.textContent = options.confirmLabel || t('confirmLabel', options.root);

      pendingPrompt = { modal, resolve, validate: options.validate };
      open(modal, trigger, options.root);
      if (inputEl && inputEl.value) {
        window.requestAnimationFrame(() => inputEl.select());
      }
    });
  }

  function isBackdropElement(target) {
    if (!activeModal || !target) return false;
    return target === activeModal ||
      (target instanceof Element && target.classList.contains('kiln-drawer__stage') && activeModal.contains(target));
  }

  function preventBackgroundScroll(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (hostAdapter.ownsOverlay?.(target)) return;
    if (target.closest('.kiln-listbox__menu, .kiln-combobox__menu, .kiln-dropdown__menu, .kiln-popover__panel, .kiln-popconfirm, .kiln-date-range__panel, .kiln-command__list')) return;
    if (!activeModal) {
      if (typeof hasScrollLock === 'function' && hasScrollLock() && !target.closest('[data-kiln-scrollable]')) {
        event.preventDefault();
      }
      return;
    }
    const scrollable = target.closest('.kiln-modal__body, .kiln-drawer__body, .kiln-phone__screen, [data-kiln-scrollable]');
    if (scrollable && activeModal.contains(scrollable)) return;
    event.preventDefault();
  }

  function bindGlobalListeners() {
    if (listenersBound) return;
    listenersBound = true;

    document.addEventListener('wheel', preventBackgroundScroll, { passive: false });
    document.addEventListener('touchmove', preventBackgroundScroll, { passive: false });
    document.addEventListener('pointerdown', (event) => {
      backdropPress = isBackdropElement(event.target) ? activeModal : null;
    }, true);
    document.addEventListener('focusin', (event) => {
      if (activeModal?.contains(event.target)) modalStack.at(-1).lastFocus = event.target;
    });

    document.addEventListener('click', (event) => {
      const pressedBackdrop = backdropPress;
      backdropPress = null;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const confirmSubmit = target.closest('[data-confirm-submit]');
      if (confirmSubmit && pendingConfirm?.modal === activeModal && activeModal?.contains(confirmSubmit)) {
        event.preventDefault();
        if (isBusy(activeModal) || confirmSubmit.disabled ||
            (pendingConfirm.verificationCode && pendingConfirm.verificationInput.value.trim() !== pendingConfirm.verificationCode)) return;
        const resolve = pendingConfirm.resolve;
        pendingConfirm = null;
        close();
        if (typeof resolve === 'function') resolve(true);
        return;
      }

      const openTrigger = target.closest('[data-kiln-modal-open], [data-kiln-drawer-open], [data-modal-open]');
      if (openTrigger) {
        event.preventDefault();
        const modalId = openTrigger.dataset.kilnModalOpen || openTrigger.dataset.kilnDrawerOpen || openTrigger.dataset.modalOpen;
        open(modalId, openTrigger);
        return;
      }

      const closeTrigger = target.closest('[data-kiln-modal-close], [data-kiln-drawer-close], [data-modal-close]');
      if (closeTrigger && activeModal && activeModal.contains(closeTrigger)) {
        event.preventDefault();
        requestClose(closeTrigger, 'button');
        return;
      }

      if (activeModal && isBackdropElement(target) && !activeModal.hasAttribute('data-kiln-static') &&
          (event.detail === 0 || pressedBackdrop === activeModal)) {
        if (closeTopFloating(true)) return;
        requestClose(null, 'backdrop');
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!activeModal || event.defaultPrevented) return;
      if (event.target instanceof Element && hostAdapter.ownsOverlay?.(event.target)) return;

      if (event.key === 'Escape') {
        // Priority: close any inner floating menu (Listbox / Dropdown / Popover) before closing the modal/drawer.
        if (closeTopFloating(true)) {
          event.preventDefault();
          return;
        }
        if (!activeModal.hasAttribute('data-kiln-static')) {
          event.preventDefault();
          requestClose(null, 'escape');
        }
        return;
      }

      if (event.key !== 'Tab') return;
      const inOpenFloat = document.activeElement instanceof Element
        && document.activeElement.closest('.kiln-popconfirm, .kiln-popover__panel, .kiln-dropdown__menu, .kiln-listbox__menu, .kiln-combobox__menu, .kiln-date-range__panel, .kiln-command');
      if (inOpenFloat) return;
      closeTopFloating(true);
      const focusable = getFocusable(activeModal);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      if (!activeModal.contains(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  registerCleanup((scope) => {
    const removed = (node) => node && (!node.isConnected || scope?.contains(node));
    const first = modalStack.findIndex(({ modal, themeSource }) =>
      removed(modal) || removed(themeSource) || removed(origins.get(modal)));
    if (first >= 0) while (modalStack.length > first) close();
    for (const [modal, anchor] of origins) {
      if (!removed(anchor)) continue;
      if (anchor.parentNode) anchor.replaceWith(modal);
      else modal.remove();
      origins.delete(modal);
    }
  });

  registerModule((scope) => {
    bindGlobalListeners();
    queryAllWithSelf(scope, '[data-kiln-modal], [data-kiln-drawer], [data-modal]').forEach((modal) => {
      if (modal.dataset.kilnOverlayReady === 'true') return;
      modal.dataset.kilnOverlayReady = 'true';
      modal.setAttribute('aria-hidden', 'true');
      modal.setAttribute('inert', '');
    });
  });

  return {
    modal: {
      open,
      close,
      requestClose,
      getActive: () => activeModal,
    },
    drawer: {
      open,
      close,
      requestClose,
      getActive: () => activeModal,
    },
    confirm,
    prompt,
  };
})();
