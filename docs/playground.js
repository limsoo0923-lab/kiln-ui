/* Kiln UI One-Click Agent Onboarding */
(() => {
  const AGENT_PROMPT = '请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目接入并配置 Kiln UI。';

  function bindAgentActions(container) {
    if (!container) return;
    container.querySelectorAll('[data-doc-code]').forEach((box) => {
      if (!box.textContent.trim()) box.textContent = AGENT_PROMPT;
    });
    container.querySelectorAll('[data-doc-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.KilnUI?.copy(AGENT_PROMPT, { successMessage: '已复制提示词' });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-doc-lab="ai"]').forEach((root) => {
      bindAgentActions(root);
    });
  });
})();
