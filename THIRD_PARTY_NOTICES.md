# Third-party notices

## Core UI Icons (`kiln-ui.svg`)

`src/icons/kiln-ui.svg` (and its built copy `dist/icons/kiln-ui.svg`) contains selected Lucide icons used by Kiln UI. The upstream Lucide license identifies icons derived from Feather and includes the applicable terms.

- [Lucide project](https://lucide.dev/)
- [Upstream license](https://github.com/lucide-icons/lucide/blob/main/LICENSE)
- [Included ISC and MIT license notices](dist/icons/LUCIDE-LICENSE.txt)

## Optional Platform Brand Marks (`kiln-brands.svg`)

`src/icons/kiln-brands.svg` (and its built copy `dist/icons/kiln-brands.svg`) provides optional monochrome (`currentColor`) marks for AI and search platform identification (e.g. OpenAI, Claude, Gemini, Perplexity, DeepSeek, Meta, Google, Bing).

- These marks are included solely for nominal identification (such as model selectors or GEO monitoring dashboards) and do not imply endorsement or affiliation.
- All trademarks and logos remain the property of their respective owners.
- The vector paths are sourced from [Simple Icons](https://simpleicons.org/) (`simple-icons@16.41.0` for `claude`, `gemini` / `googlegemini`, `perplexity`, `deepseek`, `meta`, and `google`; `simple-icons@11.15.0` for `openai` and `bing` / `microsoftbing`), and adapted as `24×24` monochrome `<symbol>` entries.
- Simple Icons data is provided under CC0 1.0; replace any mark with the vendor's official brand asset when strict brand-guideline fidelity is required.

## Website Display Font (`docs/assets/fonts/plus-jakarta-sans-latin.woff2`)

The documentation homepage loads a self-hosted Latin variable subset of `Plus Jakarta Sans` (originally designed by Tokotype), packaged via `@fontsource-variable/plus-jakarta-sans`.

- License: [SIL Open Font License 1.1 (OFL-1.1)](https://openfontlicense.org/open-font-license-official-text/)
- Scope: Used solely for the Kiln UI marketing and documentation homepage (`docs/home.css`). It is **not** bundled into the zero-dependency core UI library (`dist/`).
