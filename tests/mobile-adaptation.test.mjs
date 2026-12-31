import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cssDir = path.join(rootDir, 'src/css');

function readCss(name) {
  return fs.readFileSync(path.join(cssDir, name), 'utf8');
}

test('mobile CSS syntax, vh-before-dvh, and -webkit-backdrop-filter compatibility hold across all stylesheets', () => {
  const files = fs.readdirSync(cssDir).filter((f) => f.endsWith('.css')).sort();
  assert.ok(files.length >= 19, 'Expected all Kiln UI CSS partials');

  for (const file of files) {
    const css = readCss(file);
    // Verify balanced braces (stripping comments and strings)
    const stripped = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
    let depth = 0;
    for (const ch of stripped) {
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      assert.ok(depth >= 0, `${file} has unexpected closing brace`);
    }
    assert.equal(depth, 0, `${file} has unclosed CSS brace(s): depth=${depth}`);

    const lines = css.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      const dvhMatch = /^([a-z-]+)\s*:\s*(.+?)\b(\d+)dvh\b/.exec(line);
      if (dvhMatch) {
        const prop = dvhMatch[1];
        const prev = (lines[i - 1] || '').trim();
        assert.ok(
          prev.startsWith(`${prop}:`) && prev.includes('vh') && !prev.includes('dvh'),
          `${file}:${i + 1} missing vh fallback before "${line}" (prev: "${prev}")`,
        );
      }
      if (/^backdrop-filter\s*:/.test(line)) {
        const prev = (lines[i - 1] || '').trim();
        assert.ok(
          prev.startsWith('-webkit-backdrop-filter:'),
          `${file}:${i + 1} missing -webkit-backdrop-filter before "${line}" (prev: "${prev}")`,
        );
      }
    }
  }
});

test('layout, card, form, and navigation stylesheets enforce 320px-782px mobile containment without overflow', () => {
  const baseCss = readCss('01-base.css');
  assert.match(baseCss, /:not\(pre\)\s*>\s*code[\s\S]*?overflow-wrap:\s*anywhere;/);

  const layoutCss = readCss('02-layout.css');
  assert.match(layoutCss, /@media\s*\(max-width:\s*360px\)[\s\S]*?\.kiln-shell[\s\S]*?width:\s*calc\(100%\s*-\s*var\(--kiln-space-6\)\);/);
  assert.match(layoutCss, /@media\s*\(max-width:\s*480px\)[\s\S]*?\.kiln-form-row--inline-action:not\(:has\(>\s*\.kiln-btn--icon:last-child\)\)[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\);/);
  assert.match(layoutCss, /@media\s*\(max-width:\s*768px\)[\s\S]*?\.kiln-stepper:not\(\.kiln-stepper--vertical\):not\(\.kiln-stepper--compact\)\s+\.kiln-stepper__label[\s\S]*?white-space:\s*normal;/);
  assert.match(layoutCss, /\.kiln-stepper:not\(\.kiln-stepper--compact\)\.kiln-stepper--interactive\s+\.kiln-stepper__btn[\s\S]*?align-items:\s*flex-start;/);

  const buttonsCss = readCss('03-buttons.css');
  assert.match(buttonsCss, /\.kiln-btn\s*\{[\s\S]*?max-width:\s*100%;[\s\S]*?touch-action:\s*manipulation;/);
  assert.match(buttonsCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-btn-group--attached[\s\S]*?overflow-x:\s*auto;/);

  const cardsCss = readCss('04-cards.css');
  assert.match(cardsCss, /\.kiln-card__tabs-meta\s*\{[\s\S]*?min-width:\s*0;[\s\S]*?max-width:\s*100%;/);
  assert.match(cardsCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-section\s*\+\s*\.kiln-section[\s\S]*?margin-inline:\s*calc\(var\(--kiln-space-4\)\s*\*\s*-1\);/);
  assert.match(cardsCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?:where\(\.kiln-stat__foot\s+a:not\(\.kiln-btn\)\)[\s\S]*?white-space:\s*normal;/);
  assert.match(cardsCss, /@media\s*\(max-width:\s*359px\)[\s\S]*?\.kiln-stat-grid:not\(\.kiln-stat-grid--grouped\)[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\);/);

  const formsCss = readCss('05-forms.css');
  assert.match(formsCss, /\.kiln-segmented\s*\{[\s\S]*?max-width:\s*100%;[\s\S]*?overflow-x:\s*auto;/);
  assert.match(formsCss, /\.kiln-segmented__item\s*\{[\s\S]*?flex:\s*0\s+0\s+auto;[\s\S]*?white-space:\s*nowrap;/);
  assert.match(formsCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-setting-row:not\(:has\(>\s*input\[type="checkbox"\]\.kiln-switch:last-child\)\)[\s\S]*?flex-wrap:\s*wrap;/);
  assert.match(formsCss, /@media\s*\(max-width:\s*420px\)[\s\S]*?\.kiln-otp__cell\s*\{[\s\S]*?flex:\s*1\s+1\s+0;[\s\S]*?min-width:\s*0;/);
  assert.match(formsCss, /@media\s*\(max-width:\s*420px\)[\s\S]*?\.kiln-input-group:has\(>\s*\.kiln-input-group__addon\):has\(>\s*\.kiln-btn\)[\s\S]*?flex-direction:\s*column;/);

  const navCss = readCss('09-navigation.css');
  assert.match(navCss, /@media\s*\(max-width:\s*782px\)[\s\S]*?\.kiln-tabs--vertical\s*>\s*\.kiln-tabs__list[\s\S]*?flex-direction:\s*row;/);
  assert.match(navCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-section-nav\s*\{[\s\S]*?overflow-x:\s*auto;/);
});

test('table, compare sticky column, pagination, diff, and log stylesheets adapt cleanly on narrow phones', () => {
  const tableCss = readCss('07-table.css');
  assert.match(tableCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-pagination\s*\{[\s\S]*?max-width:\s*100%;[\s\S]*?overflow-x:\s*auto;/);
  assert.match(tableCss, /\.kiln-affix--bottom\s+\.kiln-bulk-bar[\s\S]*?env\(safe-area-inset-bottom,\s*0px\)/);

  const respTableCss = readCss('07b-responsive-table.css');
  assert.match(respTableCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\[data-kiln-table="compare"\]\s+\.kiln-table\s+tr\s*>\s*:first-child[\s\S]*?max-width:\s*min\(140px,\s*44vw\);/);
  assert.match(respTableCss, /@container\s+kiln-data\s*\(max-width:\s*600px\)[\s\S]*?\[data-kiln-table="compare"\]\s+\.kiln-table\s+tr\s*>\s*:first-child[\s\S]*?max-width:\s*min\(140px,\s*44cqi\);/);

  const dataCss = readCss('08-data-display.css');
  assert.match(dataCss, /@media\s*\(max-width:\s*680px\)[\s\S]*?\.kiln-diff\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\);/);
  assert.match(dataCss, /@media\s*\(max-width:\s*480px\)[\s\S]*?\.kiln-log__row[\s\S]*?\.kiln-log__msg\s*\{\s*grid-column:\s*1\s*\/\s*-1;/);
  assert.match(dataCss, /\.kiln-code-block\s*\{[\s\S]*?max-width:\s*100%;/);
  assert.match(dataCss, /\.kiln-loading-screen\s*\{[\s\S]*?env\(safe-area-inset-bottom,\s*0px\)/);
});

test('overlays, command palette, feedback, patterns, workbench, and app shell respect safe areas, cascade order, and clamping', () => {
  const listboxCss = readCss('06-listbox.css');
  assert.match(listboxCss, /\.kiln-listbox__menu\s*\{[\s\S]*?max-width:\s*calc\(100vw\s*-\s*16px\);/);
  assert.match(listboxCss, /@media\s*\(max-width:\s*768px\)[\s\S]*?\.kiln-combobox__search[\s\S]*?font-size:\s*16px;/);

  const appCss = readCss('09b-app.css');
  assert.match(appCss, /\.kiln-app-drawer\s+\.kiln-app__sidebar[\s\S]*?env\(safe-area-inset-bottom,\s*0px\)/);
  assert.match(appCss, /@media\s*\(hover:\s*none\),\s*\(pointer:\s*coarse\)[\s\S]*?\.kiln-app__item[\s\S]*?min-height:\s*44px;/);

  const wbCss = readCss('09c-workbench.css');
  assert.match(wbCss, /@media\s*\(max-width:\s*860px\)[\s\S]*?\.kiln-entry--split\s+\.kiln-entry__main\s*>\s*\.kiln-entry__foot[\s\S]*?calc\(var\(--kiln-space-6\)\s*\*\s*-1\)/);
  assert.match(wbCss, /@container\s+kiln-entry\s*\(max-width:\s*760px\)[\s\S]*?\.kiln-entry__main\s*>\s*\.kiln-entry__foot[\s\S]*?calc\(var\(--kiln-space-6\)\s*\*\s*-1\)/);

  const overlaysCss = readCss('10-overlays.css');
  assert.match(overlaysCss, /\.kiln-drawer:not\(\.kiln-app-drawer\)\s+\.kiln-drawer__panel\s*\{[\s\S]*?width:\s*100%;/);
  // Cascade guard: mobile lightbox rules must appear AFTER base .kiln-lightbox__close definition
  const baseLightboxIdx = overlaysCss.indexOf('.kiln-lightbox__close {\n  top: 20px;');
  const mobileLightboxIdx = overlaysCss.indexOf('.kiln-lightbox__close,\n  .kiln-lightbox__nav {\n    width: 44px;');
  assert.ok(baseLightboxIdx > 0 && mobileLightboxIdx > baseLightboxIdx, 'Mobile lightbox rules must come after base lightbox rules');

  const cmdCss = readCss('10b-command.css');
  assert.match(cmdCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-command__panel[\s\S]*?max-height:\s*calc\(100dvh\s*-\s*32px/);

  const feedbackCss = readCss('11-feedback.css');
  assert.match(feedbackCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-notice__content[\s\S]*?flex:\s*1\s+1\s+140px;/);
  assert.match(feedbackCss, /body:has\(\.kiln-save-bar:not\(\[hidden\]\)\)\s+\.kiln-toast-region[\s\S]*?bottom:\s*calc\(116px\s*\+\s*env\(safe-area-inset-bottom,\s*0px\)\);/);

  const patternsCss = readCss('11b-patterns.css');
  assert.match(patternsCss, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.kiln-repeater__row,/);
  assert.match(patternsCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-gallery-grid--hero[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/);
  // Cascade guard: mobile cover picker rules must appear AFTER base .kiln-media-picker--cover.has-media rules
  const baseCoverIdx = patternsCss.indexOf('.kiln-media-picker--cover.has-media .kiln-media-picker__actions {\n  position: absolute;');
  const mobileCoverIdx = patternsCss.indexOf('.kiln-media-picker--cover.has-media { min-height: 176px; }');
  assert.ok(baseCoverIdx > 0 && mobileCoverIdx > baseCoverIdx, 'Mobile cover media-picker rules must come after base cover rules');

  const previewCss = readCss('11c-preview-frame.css');
  assert.match(previewCss, /\.kiln-editor-bar:not\(\.is-scrolled\)::before\s*\{\s*inset:\s*0;\s*\}/);

  const otherCss = readCss('11e-other.css');
  assert.match(otherCss, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.kiln-affix--bottom[\s\S]*?env\(safe-area-inset-bottom,\s*0px\)/);
});

test('WordPress compatibility layer preserves mobile 782px typography, 44px touch targets, and 320px OTP responsiveness', () => {
  const wpCss = readCss('12-wp-compat.css');
  assert.match(wpCss, /@media\s*\(max-width:\s*782px\)[\s\S]*?margin-right:\s*0;[\s\S]*?env\(safe-area-inset-bottom,\s*0px\)/);
  assert.match(wpCss, /@media\s*\(max-width:\s*782px\)[\s\S]*?select\.kiln-select[\s\S]*?font-size:\s*16px;/);
  assert.match(wpCss, /@media\s*\(max-width:\s*420px\)[\s\S]*?input\.kiln-otp__cell[\s\S]*?min-width:\s*0;/);
  assert.match(wpCss, /@media\s*\(hover:\s*none\),\s*\(pointer:\s*coarse\)[\s\S]*?\.kiln-btn:not\(\.kiln-btn--link\)[\s\S]*?min-height:\s*44px;/);
  assert.match(wpCss, /\.kiln-admin--metabox\s*\{[\s\S]*?max-width:\s*100%;/);
});
