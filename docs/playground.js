/* Kiln UI One-Click Agent Onboarding & Accent Prompt Sync */
(() => {
  const IS_ZH = /^zh/i.test(document.documentElement.lang || '');
  const REPO_URL = 'https://github.com/limsoo0923-lab/kiln-ui';
  const AGENT_PROMPT = IS_ZH
    ? '请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目的后台接入并配置 Kiln UI。'
    : "Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI for this project's admin UI.";
  const COPY_OK = IS_ZH ? '已复制提示词' : 'Prompt copied';

  const PRESETS = {
    indigo: '#3b5bdb',
    teal: '#087b78',
    amber: '#b45309',
    crimson: '#be123c',
    wpblue: '#2271b1',
    slate: '#1e293b',
  };

  const DEFAULTS = {
    accent: 'indigo',
    hex: PRESETS.indigo,
  };

  function isDefaultState(state) {
    return state.accent === DEFAULTS.accent;
  }

  function buildPrompt(state) {
    if (isDefaultState(state)) return AGENT_PROMPT;
    if (IS_ZH) {
      return `请阅读 ${REPO_URL} 仓库的 AGENTS.md 文档，按照步骤为当前项目的后台接入并配置 Kiln UI，品牌主色使用 ${state.hex}（在项目根复合选择器下覆写 --kiln-primary 及派生变量，并调用 KilnUI.syncTheme() 同步浮层）。`;
    }
    return `Read AGENTS.md from ${REPO_URL} and follow its steps to integrate and configure Kiln UI for this project's admin UI, using brand accent ${state.hex} (override --kiln-primary and derived tokens under my compound root selector and call KilnUI.syncTheme()).`;
  }

  function bindAgentActions(container) {
    if (!container) return;
    const box = container.querySelector('[data-doc-code]');
    const resetBtn = container.querySelector('[data-pb-reset]');
    const swatchBtns = [...container.querySelectorAll('[data-pb-accent]')];
    const customInput = container.querySelector('[data-pb-custom-color]');
    const customHexEl = container.querySelector('[data-pb-custom-hex]');
    const customWrap = customInput?.closest('.docs-pb-custom');

    const state = { ...DEFAULTS };
    const initialAccent = window.KilnDocsShell?.getAccentState?.();
    if (initialAccent?.preset && initialAccent.hex) {
      state.accent = initialAccent.preset;
      state.hex = initialAccent.hex.toLowerCase();
    } else {
      try {
        const stored = (sessionStorage.getItem('kiln_accent_preset') || '').trim().toLowerCase();
        if (/^#[0-9a-f]{6}$/.test(stored)) {
          state.accent = 'custom';
          state.hex = stored;
        } else if (PRESETS[stored]) {
          state.accent = stored;
          state.hex = PRESETS[stored];
        }
      } catch {}
    }

    let flashTimer = 0;

    function syncControls() {
      const isCustom = state.accent === 'custom';
      swatchBtns.forEach((btn) => {
        const active = !isCustom && btn.dataset.pbAccent === state.accent;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (customInput) customInput.value = state.hex;
      if (customWrap) customWrap.classList.toggle('is-active', isCustom);
      if (customHexEl) {
        customHexEl.textContent = state.hex;
        customHexEl.hidden = !isCustom;
      }
    }

    function renderPrompt({ flash = false } = {}) {
      syncControls();
      if (box) {
        box.textContent = buildPrompt(state);
        if (flash) {
          box.classList.add('is-updated');
          window.clearTimeout(flashTimer);
          flashTimer = window.setTimeout(() => box.classList.remove('is-updated'), 420);
        }
      }
      if (resetBtn) resetBtn.hidden = isDefaultState(state);
    }

    swatchBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.pbAccent || DEFAULTS.accent;
        state.accent = key;
        state.hex = PRESETS[key] || DEFAULTS.hex;
        if (window.KilnDocsShell?.applyAccent) {
          window.KilnDocsShell.applyAccent(key);
        }
        renderPrompt({ flash: true });
      });
    });

    customInput?.addEventListener('input', (e) => {
      const hex = String(e.target.value || '').trim().toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(hex)) return;
      state.accent = 'custom';
      state.hex = hex;
      if (window.KilnDocsShell?.applyCustomAccent) {
        window.KilnDocsShell.applyCustomAccent(hex);
      }
      renderPrompt({ flash: true });
    });

    resetBtn?.addEventListener('click', () => {
      Object.assign(state, DEFAULTS);
      if (window.KilnDocsShell?.applyAccent) {
        window.KilnDocsShell.applyAccent(DEFAULTS.accent);
      }
      renderPrompt({ flash: true });
    });

    document.addEventListener('kiln:docs-accent-change', (e) => {
      const detail = e.detail;
      if (!detail?.preset || !detail?.hex) return;
      const nextHex = String(detail.hex).toLowerCase();
      if (state.accent === detail.preset && state.hex === nextHex) return;
      state.accent = detail.preset;
      state.hex = nextHex;
      renderPrompt({ flash: true });
    });

    container.querySelectorAll('[data-doc-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = box?.textContent?.trim() || AGENT_PROMPT;
        window.KilnUI?.copy(text, { successMessage: COPY_OK });
      });
    });

    renderPrompt({ flash: false });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-doc-lab="ai"]').forEach((root) => {
      bindAgentActions(root);
    });
  });
})();
