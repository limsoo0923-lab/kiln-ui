/* Smooth WAAPI Disclosure & Accordion Controller (zero padding jump, mid-flight interruptible) */
(() => {
  let bound = false;
  const runningAnims = new WeakMap();

  function cancelAnim(details) {
    const anim = runningAnims.get(details);
    if (anim) {
      anim.cancel();
      runningAnims.delete(details);
    }
  }

  function openDisclosure(details) {
    const body = details.querySelector(':scope > .kiln-disclosure__body');
    cancelAnim(details);
    details.classList.remove('is-closing');
    details.open = true;
    if (!body || reducedMotion() || typeof body.animate !== 'function') return;

    const styles = window.getComputedStyle(body);
    const fullHeight = body.getBoundingClientRect().height;
    const pt = styles.paddingTop;
    const pb = styles.paddingBottom;
    const bt = styles.borderTopWidth;
    body.style.overflow = 'hidden';
    body.style.boxSizing = 'border-box';

    const anim = body.animate(
      [
        { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', opacity: 0 },
        { height: `${fullHeight}px`, paddingTop: pt, paddingBottom: pb, borderTopWidth: bt, opacity: 1 },
      ],
      { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    runningAnims.set(details, anim);
    const clean = () => {
      body.style.overflow = '';
      body.style.boxSizing = '';
      runningAnims.delete(details);
    };
    anim.onfinish = clean;
    anim.oncancel = clean;
  }

  function closeDisclosure(details) {
    if (!details.open || details.classList.contains('is-closing')) return;
    const body = details.querySelector(':scope > .kiln-disclosure__body');
    cancelAnim(details);
    if (!body || reducedMotion() || typeof body.animate !== 'function') {
      details.open = false;
      details.classList.remove('is-closing');
      return;
    }

    const styles = window.getComputedStyle(body);
    const startHeight = body.getBoundingClientRect().height;
    const pt = styles.paddingTop;
    const pb = styles.paddingBottom;
    const bt = styles.borderTopWidth;
    details.classList.add('is-closing');
    body.style.overflow = 'hidden';
    body.style.boxSizing = 'border-box';

    const anim = body.animate(
      [
        { height: `${startHeight}px`, paddingTop: pt, paddingBottom: pb, borderTopWidth: bt, opacity: 1 },
        { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', opacity: 0 },
      ],
      { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
    );
    runningAnims.set(details, anim);
    anim.onfinish = () => {
      body.style.overflow = '';
      body.style.boxSizing = '';
      runningAnims.delete(details);
      details.open = false;
      details.classList.remove('is-closing');
    };
    anim.oncancel = () => {
      body.style.overflow = '';
      body.style.boxSizing = '';
      runningAnims.delete(details);
      details.classList.remove('is-closing');
    };
  }

  function bindGlobal() {
    if (bound) return;
    bound = true;

    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const summary = event.target.closest('details.kiln-disclosure > summary');
      if (!summary) return;
      const interactive = event.target.closest('a, button, input, select, textarea, label');
      if (interactive && summary.contains(interactive)) return;
      const details = summary.parentElement;
      if (!(details instanceof HTMLDetailsElement)) return;
      event.preventDefault();

      if (details.open && !details.classList.contains('is-closing')) {
        closeDisclosure(details);
      } else {
        const group = details.closest('[data-kiln-disclosure-group]');
        if (group) {
          group.querySelectorAll('details.kiln-disclosure[open]').forEach((sibling) => {
            if (sibling !== details && !sibling.contains(details) && sibling.closest('[data-kiln-disclosure-group]') === group && sibling.parentElement === details.parentElement) {
              closeDisclosure(sibling);
            }
          });
        }
        openDisclosure(details);
      }
    });
  }

  registerModule(() => {
    bindGlobal();
  });
})();
