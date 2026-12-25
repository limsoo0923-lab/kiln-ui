/* Kiln UI One-Click Agent Onboarding & Prompt Builder */
(() => {
  const IS_ZH = /^zh/i.test(document.documentElement.lang || '');
  const REPO_URL = 'https://github.com/limsoo0923-lab/kiln-ui';
  const AGENT_PROMPT = IS_ZH
    ? '请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目接入并配置 Kiln UI。'
    : 'Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI in this project.';
  const COPY_OK = IS_ZH ? '已复制提示词' : 'Prompt copied';
  const STATUS_DEFAULT = IS_ZH
    ? '默认通用指令，可直接复制；点选上方配置会实时生成定制指令。'
    : 'Ready to copy as-is, or pick options above to tailor the prompt.';
  const STATUS_CUSTOM = IS_ZH
    ? '已按所选配置实时生成，复制后直接发给 AI Agent 即可。'
    : 'Prompt updated for your selections — copy and send to your AI agent.';

  const PRESETS = {
    indigo: '#3b5bdb',
    teal: '#087b78',
    amber: '#b45309',
    crimson: '#be123c',
    wpblue: '#2271b1',
    slate: '#1e293b',
  };

  const DEFAULTS = {
    host: 'web-standalone',
    mode: 'new',
    accent: 'indigo',
    hex: PRESETS.indigo,
    lang: 'auto',
    offline: false,
  };

  function isDefaultState(state) {
    return (
      state.host === DEFAULTS.host &&
      state.mode === DEFAULTS.mode &&
      state.accent === DEFAULTS.accent &&
      state.lang === DEFAULTS.lang &&
      !state.offline
    );
  }

  function buildPrompt(state) {
    if (isDefaultState(state)) return AGENT_PROMPT;

    if (IS_ZH) {
      const source = state.offline
        ? '请直接读取本地离线包 `<KILN_DIR>/AGENTS.md`（禁止联网克隆或修改离线包内文件）'
        : `请阅读 ${REPO_URL} 仓库的 AGENTS.md 文档`;

      const hostMap = {
        'web-standalone': '独立 Web 后台（`--host web`，使用内置 `.kiln-app` 壳与起始布局）',
        'web-embedded': '嵌入现有 Web 后台（`--host web`，仅用 `.kiln-shell` 复用宿主导航与鉴权）',
        wp: 'WordPress 插件后台（`--host wp`，复用 WP 菜单、权限与 nonce，使用 `KilnAssets.php`）',
      };
      const modeMap = {
        new: '新建页面并接入',
        migrate: '迁移旧后台并接入',
        upgrade: '原地升级现有 Kiln UI',
      };

      const parts = [`${source}，按规范为当前项目${modeMap[state.mode]}：宿主为${hostMap[state.host]}`];
      if (state.accent !== DEFAULTS.accent) {
        parts.push(`品牌主色使用 \`${state.hex}\`（在项目根复合选择器下覆写 \`--kiln-primary\` 及 hover/active/soft/border 派生变量，并调用 \`KilnUI.syncTheme()\` 同步浮层）`);
      }
      if (state.lang !== 'auto') {
        const locale = state.lang === 'zh' ? 'zh-CN' : 'en';
        parts.push(`界面语言显式配置为 \`KilnUI.configure({ locale: '${locale}' })\``);
      }

      const tailMap = {
        new: '完成后跑通 `--strict` 静态审计（`static-pass`）。',
        migrate: '请先只读盘点现有页面、权限与表单字段并输出映射方案，待我确认后再修改代码，交付前跑通 `--strict` 静态审计。',
        upgrade: '请先运行 `init-project.mjs --check --json` 检查版本、重复目录与漂移项，确认后原地升级并清理过期的 `.kiln/private-styles.json` 临时项，最后跑通 `--strict` 静态审计。',
      };
      return `${parts.join('，')}。${tailMap[state.mode]}`;
    }

    const source = state.offline
      ? 'Read `<KILN_DIR>/AGENTS.md` from my local offline kit (do not clone from GitHub or modify files inside `<KILN_DIR>`)'
      : `Read AGENTS.md from ${REPO_URL}`;

    const hostMap = {
      'web-standalone': 'a standalone Web Admin app (`--host web` with the built-in `.kiln-app` shell)',
      'web-embedded': 'an embedded Web Admin view (`--host web` using `.kiln-shell`, reusing the host navigation and auth)',
      wp: 'a WordPress plugin admin screen (`--host wp` via `KilnAssets.php`, keeping native WP menus, capabilities, and nonces)',
    };
    const modeMap = {
      new: 'set up and build new admin pages for',
      migrate: 'migrate the existing admin UI to Kiln UI for',
      upgrade: 'upgrade the existing Kiln UI installation in place for',
    };

    const clauses = [`${source} and ${modeMap[state.mode]} ${hostMap[state.host]}`];
    if (state.accent !== DEFAULTS.accent) {
      clauses.push(`using brand accent \`${state.hex}\` (override \`--kiln-primary\` plus derived hover/active/soft/border tokens under my compound root selector and call \`KilnUI.syncTheme()\`)`);
    }
    if (state.lang !== 'auto') {
      const locale = state.lang === 'zh' ? 'zh-CN' : 'en';
      clauses.push(`with \`KilnUI.configure({ locale: '${locale}' })\``);
    }

    const tailMap = {
      new: 'Finish by passing `audit-plugin.mjs --strict` (`static-pass`).',
      migrate: 'First do a read-only inventory of existing routes, capabilities, nonces, and form fields and share a page mapping plan for approval before editing code, then pass `--strict` audit.',
      upgrade: 'First run `init-project.mjs --check --json` to report version, duplicate directories, and helper drift; after confirmation, upgrade in place, review stale `.kiln/private-styles.json` entries, and pass `--strict` audit.',
    };
    return `${clauses.join(', ')}. ${tailMap[state.mode]}`;
  }

  function bindAgentActions(container) {
    if (!container) return;
    const box = container.querySelector('[data-doc-code]');
    const statusEl = container.querySelector('[data-pb-status]');
    const resetBtn = container.querySelector('[data-pb-reset]');
    const hostBtns = [...container.querySelectorAll('[data-pb-host]')];
    const modeBtns = [...container.querySelectorAll('[data-pb-mode]')];
    const swatchBtns = [...container.querySelectorAll('[data-pb-accent]')];
    const customInput = container.querySelector('[data-pb-custom-color]');
    const customWrap = customInput?.closest('.docs-pb-custom');
    const langSelect = container.querySelector('[data-pb-lang]');
    const offlineCheck = container.querySelector('[data-pb-offline]');

    const state = { ...DEFAULTS };
    const initialAccent = window.KilnDocsShell?.getAccentState?.();
    if (initialAccent?.preset && initialAccent.hex) {
      state.accent = initialAccent.preset;
      state.hex = initialAccent.hex.toLowerCase();
    }

    let flashTimer = 0;

    function syncControls() {
      hostBtns.forEach((btn) => {
        const active = btn.dataset.pbHost === state.host;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      modeBtns.forEach((btn) => {
        const active = btn.dataset.pbMode === state.mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      swatchBtns.forEach((btn) => {
        const active = state.accent !== 'custom' && btn.dataset.pbAccent === state.accent;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (customInput) customInput.value = state.hex;
      if (customWrap) customWrap.classList.toggle('is-active', state.accent === 'custom');
      if (langSelect) langSelect.value = state.lang;
      if (offlineCheck) offlineCheck.checked = state.offline;
    }

    function renderPrompt({ flash = false } = {}) {
      syncControls();
      const prompt = buildPrompt(state);
      if (box) {
        box.textContent = prompt;
        if (flash) {
          box.classList.add('is-updated');
          window.clearTimeout(flashTimer);
          flashTimer = window.setTimeout(() => box.classList.remove('is-updated'), 420);
        }
      }
      const isDef = isDefaultState(state);
      if (statusEl) statusEl.textContent = isDef ? STATUS_DEFAULT : STATUS_CUSTOM;
      if (resetBtn) resetBtn.hidden = isDef;
    }

    hostBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.host = btn.dataset.pbHost || DEFAULTS.host;
        renderPrompt({ flash: true });
      });
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.pbMode || DEFAULTS.mode;
        renderPrompt({ flash: true });
      });
    });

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

    langSelect?.addEventListener('change', (e) => {
      state.lang = e.target.value || 'auto';
      renderPrompt({ flash: true });
    });

    offlineCheck?.addEventListener('change', (e) => {
      state.offline = Boolean(e.target.checked);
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
