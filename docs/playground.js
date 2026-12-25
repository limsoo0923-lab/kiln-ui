/* Kiln UI One-Click Agent Onboarding */
(() => {
  const IS_ZH = /^zh/i.test(document.documentElement.lang || '');
  const AGENT_PROMPT = IS_ZH
    ? '请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目接入并配置 Kiln UI。'
    : 'Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI in this project.';
  const COPY_OK = IS_ZH ? '已复制提示词' : 'Prompt copied';

  function bindAgentActions(container) {
    if (!container) return;
    container.querySelectorAll('[data-doc-code]').forEach((box) => {
      if (!box.textContent.trim()) box.textContent = AGENT_PROMPT;
    });
    container.querySelectorAll('[data-doc-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const box = container.querySelector('[data-doc-code]');
        const text = box?.textContent?.trim() || AGENT_PROMPT;
        window.KilnUI?.copy(text, { successMessage: COPY_OK });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-doc-lab="ai"]').forEach((root) => {
      bindAgentActions(root);
    });
  });
})();
