# 附表 · 源码与资料逐项对照

[返回第一阶段盘点](README.md) · 2026-12-17 · 本地快照，后续更新需重新核对

## 如何读表

- CSS 以未压缩产物中的 511 个不同 `.kiln-*` 选择器类名为范围，排除注释后与源码集合相符。**一行代表一个类名**。含子元素、状态、内部节点与宿主标记，不是 511 个组件。带 `--` 的有 132 项。
- 来源编号对应 [CSS](../../src/css/) 或 [JS](../../src/js/) 的文件前缀。示例列为 [首页](../../index.html) 的分页面名、页外浮层、演示脚本、模板或 PHP 示例。名称定位按源码文本，未判断注释、运行条件、可见性或交互完整性。
- 手册、测试按完整字面名称匹配 [SPEC](../SPEC.md) 和 [测试源码](../../tests/)。简写、动态拼接、间接测试会漏计。空白用「—」表示，不能单凭该列判断违规或没有测试。旧副本列指两份本地 LocalizeWP 系列 CSS 是否也定义同名选择器，不保证行为相同。
- 对照中的 43 个变体名称在示例材料中出现但未在手册中逐字出现，先核对简写和内部项，再补公共说明。发布白名单需人工划定。

## 变体复核队列

`kiln-avatar--lg`、`kiln-avatar--square`、`kiln-badge--danger`、`kiln-badge--info`、`kiln-badge--warning`、`kiln-batch__metric--danger`、`kiln-batch__metric--success`、`kiln-batch__metric--warning`、`kiln-card__actions--nowrap`、`kiln-drawer--lg`、`kiln-drawer--md`、`kiln-drawer--sm`、`kiln-drawer__banner--warning`、`kiln-form-row--2-1`、`kiln-form-row--3`、`kiln-form-row--inline-action`、`kiln-kv--stacked`、`kiln-log__row--error`、`kiln-log__row--success`、`kiln-log__row--warning`、`kiln-notice--danger`、`kiln-notice--info`、`kiln-notice--success`、`kiln-progress--danger`、`kiln-progress--warning`、`kiln-skeleton--circle`、`kiln-skeleton--pill`、`kiln-skeleton--text`、`kiln-skeleton--title`、`kiln-spinner--lg`、`kiln-stack--lg`、`kiln-stack--sm`、`kiln-status--danger`、`kiln-status--info`、`kiln-status--neutral`、`kiln-summary-grid--3col`、`kiln-summary-grid--plain`、`kiln-summary-grid__item--span`、`kiln-table--fixed`、`kiln-toast--error`、`kiln-toast--loading`、`kiln-toast--success`、`kiln-toast--warning`

## 基础变量

[00-tokens.css](../../src/css/00-tokens.css) 共 103 个不同变量。这里只记录默认值，不含运行时覆盖。

| 名称 | 默认值 |
|---|---|
| `--kiln-bg-canvas` | `#f4f7f7` |
| `--kiln-bg-surface` | `#ffffff` |
| `--kiln-bg-subtle` | `#f8fafa` |
| `--kiln-bg-muted` | `#edf2f4` |
| `--kiln-bg-disabled` | `#f1f4f6` |
| `--kiln-bg-code` | `#f5f8f9` |
| `--kiln-bg-overlay` | `rgba(15, 23, 42, 0.42)` |
| `--kiln-bg-ink` | `#17212b` |
| `--kiln-text` | `#17212b` |
| `--kiln-text-secondary` | `#3c4a57` |
| `--kiln-text-muted` | `#5c6975` |
| `--kiln-text-subtle` | `#6e7b87` |
| `--kiln-text-placeholder` | `#8a96a3` |
| `--kiln-text-disabled` | `#8a96a3` |
| `--kiln-text-on-dark` | `#ffffff` |
| `--kiln-border` | `#e6ecef` |
| `--kiln-border-control` | `#d4dde3` |
| `--kiln-border-strong` | `#b4c2cc` |
| `--kiln-primary` | `#3b5bdb` |
| `--kiln-primary-hover` | `#2f4cc4` |
| `--kiln-primary-active` | `#2640ab` |
| `--kiln-primary-soft` | `rgba(59, 91, 219, 0.08)` |
| `--kiln-primary-border` | `rgba(59, 91, 219, 0.24)` |
| `--kiln-focus-color` | `#2640ab` |
| `--kiln-focus-ring` | `0 0 0 3px rgba(59, 91, 219, 0.18)` |
| `--kiln-success` | `#087b78` |
| `--kiln-success-strong` | `#075f5d` |
| `--kiln-success-soft` | `#eef7f6` |
| `--kiln-success-border` | `#c5e6e1` |
| `--kiln-warning` | `#a65f00` |
| `--kiln-warning-strong` | `#854a00` |
| `--kiln-warning-soft` | `#fdf7ec` |
| `--kiln-warning-border` | `#edd7aa` |
| `--kiln-danger` | `#b42318` |
| `--kiln-danger-strong` | `#912018` |
| `--kiln-danger-soft` | `#fef5f4` |
| `--kiln-danger-border` | `#f8d2cf` |
| `--kiln-info` | `#2f54eb` |
| `--kiln-info-strong` | `#2341c4` |
| `--kiln-info-soft` | `#f2f5ff` |
| `--kiln-info-border` | `#d4ddfe` |
| `--kiln-font-sans` | `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", ui-sans-serif, system-ui, sans-serif` |
| `--kiln-font-mono` | `ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace` |
| `--kiln-text-xs` | `12px` |
| `--kiln-text-sm` | `13px` |
| `--kiln-text-md` | `14px` |
| `--kiln-text-lg` | `16px` |
| `--kiln-text-xl` | `18px` |
| `--kiln-text-2xl` | `24px` |
| `--kiln-leading-none` | `1` |
| `--kiln-leading-tight` | `1.3` |
| `--kiln-leading-snug` | `1.45` |
| `--kiln-leading-normal` | `1.55` |
| `--kiln-space-0` | `0px` |
| `--kiln-space-1` | `4px` |
| `--kiln-space-1_5` | `6px` |
| `--kiln-space-2` | `8px` |
| `--kiln-space-2_5` | `10px` |
| `--kiln-space-3` | `12px` |
| `--kiln-space-4` | `16px` |
| `--kiln-space-5` | `20px` |
| `--kiln-space-6` | `24px` |
| `--kiln-space-8` | `32px` |
| `--kiln-space-10` | `40px` |
| `--kiln-radius-xs` | `4px` |
| `--kiln-radius-control` | `6px` |
| `--kiln-radius-sm` | `6px` |
| `--kiln-radius-md` | `8px` |
| `--kiln-radius-lg` | `10px` |
| `--kiln-radius-pill` | `999px` |
| `--kiln-radius-round` | `50%` |
| `--kiln-h-sm` | `30px` |
| `--kiln-h-md` | `36px` |
| `--kiln-h-lg` | `40px` |
| `--kiln-h-input` | `36px` |
| `--kiln-switch-width` | `38px` |
| `--kiln-switch-height` | `22px` |
| `--kiln-shell-width` | `1040px` |
| `--kiln-shell-narrow` | `780px` |
| `--kiln-shell-dashboard` | `920px` |
| `--kiln-shell-wide` | `1280px` |
| `--kiln-shadow-control` | `0 1px 2px rgba(23, 33, 43, 0.05), 0 1px 1px rgba(23, 33, 43, 0.03)` |
| `--kiln-shadow-inset` | `inset 0 1px 2px rgba(23, 33, 43, 0.045)` |
| `--kiln-shadow-xs` | `0 1px 2px rgba(23, 33, 43, 0.045), 0 1px 1px rgba(23, 33, 43, 0.025)` |
| `--kiln-shadow-sm` | `0 1px 3px rgba(23, 33, 43, 0.06), 0 1px 2px rgba(23, 33, 43, 0.035)` |
| `--kiln-shadow-md` | `0 10px 26px -4px rgba(15, 23, 42, 0.12), 0 3px 8px -2px rgba(15, 23, 42, 0.06), 0 0 0 1px rgba(15, 23, 42, 0.04)` |
| `--kiln-shadow-lg` | `0 14px 32px -4px rgba(15, 23, 42, 0.26), 0 4px 10px -2px rgba(15, 23, 42, 0.14)` |
| `--kiln-shadow-xl` | `0 18px 44px -10px rgba(15, 23, 42, 0.24), 0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.05)` |
| `--kiln-backdrop-blur` | `none` |
| `--kiln-z-base` | `1` |
| `--kiln-z-sticky` | `20` |
| `--kiln-z-dropdown` | `1000` |
| `--kiln-z-backdrop` | `100000` |
| `--kiln-z-modal` | `100010` |
| `--kiln-z-popover` | `100020` |
| `--kiln-z-toast` | `100100` |
| `--kiln-z-tooltip` | `100200` |
| `--kiln-duration-fast` | `150ms` |
| `--kiln-duration-base` | `220ms` |
| `--kiln-duration-slow` | `300ms` |
| `--kiln-ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--kiln-ease-in` | `cubic-bezier(0.4, 0, 0.85, 0.15)` |
| `--kiln-ease-spring` | `cubic-bezier(0.32, 1.38, 0.56, 1)` |

## 图标白名单

[SVG](../../src/icons/kiln-ui.svg) 与手册的 49 个符号通过仓库一致性测试。许可随文件分发。

`arrow-left`、`arrow-right`、`arrow-up-right`、`chevron-down`、`chevron-up`、`chevron-left`、`chevron-right`、`external-link`、`menu`、`check`、`circle-check`、`circle-alert`、`triangle-alert`、`info`、`shield-check`、`plus`、`x`、`search`、`filter`、`sliders-horizontal`、`copy`、`eye`、`eye-off`、`pencil`、`trash-2`、`refresh-cw`、`download`、`upload`、`more-horizontal`、`more-vertical`、`settings`、`inbox`、`file-text`、`file-check`、`file-warning`、`folder`、`link`、`tag`、`book-open`、`bell`、`calendar`、`clock`、`key`、`database`、`globe`、`user`、`code`、`image`、`languages`

## 事件名

JS 中逐字出现的 17 项，含内部属性、派发与监听。仅通过 dataset 驼峰读取的字段不在本统计内。

| 名称 | JS | 手册 | 测试 |
|---|---|---|---|
| `kiln:change` | 08 / 09 | 有 | — |
| `kiln:color-change` | 09 | 有 | — |
| `kiln:dirty-change` | 08 / 09 | 有 | — |
| `kiln:form-clean` | 08 | 有 | — |
| `kiln:media-change` | 09 | 有 | — |
| `kiln:media-pick` | 09 | — | — |
| `kiln:modal-before-close` | 02 | 有 | 有 |
| `kiln:modal-close` | 02 | — | — |
| `kiln:modal-discard` | 02 / 08 | — | — |
| `kiln:modal-open` | 02 | — | — |
| `kiln:repeater-change` | 09 | 有 | — |
| `kiln:selection-change` | 08 | 有 | — |
| `kiln:sort` | 08 | 有 | — |
| `kiln:tab-change` | 05 | 有 | — |
| `kiln:table-sync` | 08 | 有 | — |
| `kiln:tag-remove` | 08 | 有 | — |
| `kiln:tags-change` | 09 | 有 | — |

## 声明式属性

JS 中逐字出现的 66 项，含内部属性、派发与监听。仅通过 dataset 驼峰读取的字段不在本统计内。

| 名称 | JS | 手册 | 测试 |
|---|---|---|---|
| `data-kiln-bulk-bar` | 08 | 有 | — |
| `data-kiln-bulk-clear` | 08 | 有 | — |
| `data-kiln-bulk-count` | 08 | 有 | — |
| `data-kiln-card-tabs` | 09 | 有 | — |
| `data-kiln-color` | 09 | 有 | — |
| `data-kiln-color-preset` | 09 | 有 | — |
| `data-kiln-combobox` | 03 | 有 | — |
| `data-kiln-copy` | 08 | 有 | — |
| `data-kiln-disclosure-group` | 06 | 有 | — |
| `data-kiln-drawer` | 02 | 有 | — |
| `data-kiln-drawer-close` | 02 | 有 | — |
| `data-kiln-drawer-open` | 02 | 有 | — |
| `data-kiln-dropdown` | 04 | 有 | — |
| `data-kiln-dropdown-menu` | 04 | 有 | — |
| `data-kiln-dropdown-trigger` | 04 | 有 | — |
| `data-kiln-dropzone` | 08 | 有 | — |
| `data-kiln-dropzone-files` | 08 | 有 | — |
| `data-kiln-initial-focus` | 02 | — | — |
| `data-kiln-lightbox` | 09 | 有 | — |
| `data-kiln-lightbox-caption` | 09 | 有 | — |
| `data-kiln-lightbox-group` | 09 | 有 | — |
| `data-kiln-lightbox-ignore` | 09 | 有 | — |
| `data-kiln-listbox` | 03 | 有 | — |
| `data-kiln-media-clear` | 09 | 有 | — |
| `data-kiln-media-id` | 09 | 有 | — |
| `data-kiln-media-pick` | 09 | 有 | — |
| `data-kiln-media-picker` | 09 | 有 | — |
| `data-kiln-media-url` | 09 | 有 | — |
| `data-kiln-meter-count` | 09 | 有 | — |
| `data-kiln-meter-for` | 09 | 有 | — |
| `data-kiln-meter-status` | 09 | 有 | — |
| `data-kiln-modal` | 02 | 有 | — |
| `data-kiln-modal-close` | 02 | 有 | — |
| `data-kiln-modal-open` | 02 | 有 | — |
| `data-kiln-notice-dismiss` | 08 | 有 | — |
| `data-kiln-panel` | 05 | 有 | — |
| `data-kiln-popover` | 04 | 有 | — |
| `data-kiln-popover-close` | 04 | 有 | — |
| `data-kiln-popover-panel` | 04 | 有 | — |
| `data-kiln-popover-trigger` | 04 | 有 | — |
| `data-kiln-portal` | 00 | — | — |
| `data-kiln-progress` | 08 | 有 | — |
| `data-kiln-repeater` | 09 | 有 | — |
| `data-kiln-repeater-add` | 09 | 有 | — |
| `data-kiln-repeater-count` | 09 | 有 | — |
| `data-kiln-repeater-remove` | 09 | 有 | — |
| `data-kiln-repeater-template` | 09 | 有 | — |
| `data-kiln-row-check` | 08 | 有 | — |
| `data-kiln-save-bar` | 09 | 有 | — |
| `data-kiln-scrollable` | 02 | — | — |
| `data-kiln-secret-toggle` | 08 | 有 | — |
| `data-kiln-segmented` | 08 | 有 | — |
| `data-kiln-select-all` | 08 | 有 | — |
| `data-kiln-serp` | 09 | 有 | — |
| `data-kiln-sort-client` | 08 | 有 | — |
| `data-kiln-static` | 02 | 有 | — |
| `data-kiln-tab` | 05 | 有 | — |
| `data-kiln-table-select` | 08 | 有 | — |
| `data-kiln-tabs` | 05 | 有 | — |
| `data-kiln-tabs-hash` | 05 | 有 | — |
| `data-kiln-tag-input` | 09 | 有 | — |
| `data-kiln-tag-remove` | 08 | 有 | — |
| `data-kiln-tag-value` | 09 | 有 | — |
| `data-kiln-toast-on-load` | 01 | 有 | — |
| `data-kiln-tooltip` | 07 | 有 | — |
| `data-kiln-unsaved-guard` | 08 / 09 | 有 | — |

## 00-tokens.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-admin` | 00 / 01 / 02 / 05 / 06 / 11b / 12 | 00 / 02 | 有 | 演示脚本、kiln-example、dashboard、detail-drawer、list-page、settings-page | 有 | 有 |
| `kiln-portal` | 00 / 01 / 10 / 12 | 00 / 01 / 07 | 有 | 演示脚本 | 有 | 有 |

## 01-base.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-icon` | 01 / 03 / 05 / 06 / 10 | 00 / 03 / 09 | 有 | overview、shell、stepper、tabs、button等 26 处 | 有 | 有 |
| `kiln-icon--lg` | 01 | 09 | 有 | timeline、media-color、演示脚本 | — | 有 |
| `kiln-icon--sm` | 01 | 09 | 有 | overview、shell、stepper、dropdown、input等 17 处 | — | 有 |
| `kiln-modal-open` | 01 / 12 | 02 | 有 | — | 有 | 有 |
| `kiln-mono` | 01 | — | 有 | list-page | — | 有 |
| `kiln-num` | 01 | — | 有 | input、card、table、progress、repeater等 9 处 | — | 有 |
| `kiln-quiet-link` | 01 | — | — | — | — | 有 |
| `kiln-sr-only` | 01 | — | — | — | — | 有 |
| `kiln-text-danger` | 01 | — | — | — | — | 有 |
| `kiln-text-muted` | 01 / 10 | — | 有 | tabs、card、stat、浮层 | — | 有 |
| `kiln-text-subtle` | 01 | — | 有 | — | — | 有 |
| `kiln-text-success` | 01 | — | — | dashboard | — | 有 |
| `kiln-text-warning` | 01 | — | — | — | — | 有 |
| `kiln-truncate` | 01 | — | 有 | — | — | 有 |

## 02-layout.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-admin--embedded` | 02 / 12 | — | 有 | — | 有 | 有 |
| `kiln-app-header` | 02 | 09 | 有 | shell | — | 有 |
| `kiln-app-header--bleed` | 02 | — | 有 | — | — | 有 |
| `kiln-app-header--narrow` | 02 | — | — | — | — | 有 |
| `kiln-app-header--wide` | 02 | — | — | — | — | 有 |
| `kiln-app-header__actions` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__copy` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__desc` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__eyebrow` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__inner` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__link` | 02 | — | 有 | shell、演示脚本 | — | 有 |
| `kiln-app-header__nav` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__row` | 02 | — | 有 | shell | — | 有 |
| `kiln-app-header__title` | 02 | — | 有 | shell | — | 有 |
| `kiln-breadcrumb` | 02 | — | 有 | shell、detail-drawer、list-page、settings-page | — | 有 |
| `kiln-cluster` | 02 | — | 有 | overview、tokens、shell、dropdown、card等 13 处 | — | 有 |
| `kiln-cluster--between` | 02 | — | 有 | tokens、dropdown、timeline、modal、media-color、settings-page | — | 有 |
| `kiln-cluster--end` | 02 | — | — | — | — | 有 |
| `kiln-divider` | 02 | — | — | — | — | 有 |
| `kiln-form-row` | 02 | — | 有 | input、浮层 | — | — |
| `kiln-form-row--2-1` | 02 | — | — | input | — | — |
| `kiln-form-row--3` | 02 | — | — | input | — | — |
| `kiln-form-row--inline-action` | 02 | — | — | input | — | — |
| `kiln-grid` | 02 | — | 有 | tokens、disclosure、input、secret-copy、listbox等 15 处 | — | 有 |
| `kiln-grid--3` | 02 | — | 有 | stat、progress、drawer | — | 有 |
| `kiln-grid--4` | 02 | — | 有 | — | — | 有 |
| `kiln-kicker` | 02 | — | — | — | — | 有 |
| `kiln-page-actions` | 02 | — | 有 | shell、dashboard、detail-drawer、list-page、settings-page | — | 有 |
| `kiln-page-header` | 02 | 09 | 有 | shell、kiln-example、dashboard、detail-drawer、list-page、settings-page | — | 有 |
| `kiln-page-header__copy` | 02 | — | 有 | shell、dashboard、detail-drawer、list-page、settings-page | — | 有 |
| `kiln-section-nav` | 02 / 09 | — | 有 | shell | 有 | 有 |
| `kiln-shell` | 02 / 12 | 09 | 有 | kiln-example、dashboard、detail-drawer、list-page、settings-page | 有 | 有 |
| `kiln-shell--dashboard` | 02 / 12 | — | 有 | dashboard | — | 有 |
| `kiln-shell--narrow` | 02 / 12 | — | 有 | kiln-example | — | 有 |
| `kiln-shell--wide` | 02 / 12 | — | 有 | — | — | 有 |
| `kiln-split` | 02 / 11b | — | 有 | 浮层、dashboard、detail-drawer | — | 有 |
| `kiln-split--sidebar-left` | 02 | — | — | — | — | 有 |
| `kiln-stack` | 02 / 04 / 07 | — | 有 | overview、tokens、shell、input、secret-copy等 22 处 | 有 | 有 |
| `kiln-stack--lg` | 02 / 04 | — | — | shell、detail-drawer、list-page、settings-page | 有 | 有 |
| `kiln-stack--sm` | 02 | — | — | overview、tokens、shell、card、progress等 10 处 | — | 有 |
| `kiln-stepper` | 02 | — | 有 | stepper、浮层 | 有 | 有 |
| `kiln-stepper--interactive` | 02 | — | 有 | 浮层 | — | — |
| `kiln-stepper__badge` | 02 | — | 有 | stepper、浮层、演示脚本 | — | 有 |
| `kiln-stepper__btn` | 02 | — | — | 浮层 | — | — |
| `kiln-stepper__label` | 02 | — | 有 | stepper、浮层 | — | 有 |
| `kiln-stepper__step` | 02 | — | 有 | stepper、浮层、演示脚本 | — | 有 |
| `kiln-sticky` | 02 / 11b | — | 有 | 浮层 | — | — |
| `kiln-subtitle` | 02 | — | 有 | shell、dashboard、detail-drawer、list-page、settings-page | — | 有 |
| `kiln-title` | 02 / 12 | — | 有 | shell、kiln-example、dashboard、detail-drawer、list-page、settings-page | — | 有 |

## 03-buttons.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-btn` | 03 / 05 / 10 / 12 | 02 | 有 | overview、shell、stepper、button、dropdown等 28 处 | 有 | 有 |
| `kiln-btn--block` | 03 | — | 有 | — | — | 有 |
| `kiln-btn--danger` | 03 | — | 有 | button、table、notice、modal、list-page、settings-page | — | 有 |
| `kiln-btn--danger-ghost` | 03 | — | 有 | button、table | — | — |
| `kiln-btn--danger-solid` | 03 / 12 | 02 | 有 | button | — | 有 |
| `kiln-btn--ghost` | 03 / 10 / 11b | 02 | 有 | shell、button、dropdown、table、progress等 15 处 | — | 有 |
| `kiln-btn--icon` | 03 / 12 | — | 有 | button、dropdown、popover、repeater、浮层、list-page | — | 有 |
| `kiln-btn--lg` | 03 / 12 | — | 有 | button | — | 有 |
| `kiln-btn--link` | 03 / 12 | — | 有 | button、dashboard | — | 有 |
| `kiln-btn--primary` | 03 / 12 | 02 | 有 | overview、shell、stepper、button、dropdown等 18 处 | 有 | 有 |
| `kiln-btn--secondary` | 03 | 02 | 有 | overview、shell、stepper、button、dropdown等 25 处 | — | 有 |
| `kiln-btn--sm` | 03 / 12 | — | 有 | shell、stepper、button、choice、card等 20 处 | — | 有 |
| `kiln-btn-group` | 03 | — | 有 | stepper、button、choice、table、popover、list-page | — | 有 |
| `kiln-btn-group--attached` | 03 / 12 | — | 有 | button | — | 有 |
| `kiln-btn-group--end` | 03 | — | 有 | choice、popover | — | 有 |

## 04-cards.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-card` | 04 | — | 有 | overview、tokens、icons、shell、stepper等 33 处 | 有 | 有 |
| `kiln-card--overflow-visible` | 04 | — | — | — | — | 有 |
| `kiln-card--subtle` | 04 | — | 有 | card | — | 有 |
| `kiln-card-list` | 04 | — | 有 | dashboard | — | 有 |
| `kiln-card-list__body` | 04 | — | 有 | dashboard | — | 有 |
| `kiln-card-list__row` | 04 | — | 有 | dashboard | — | 有 |
| `kiln-card__actions` | 04 | — | — | progress、drawer、media-color | — | 有 |
| `kiln-card__actions--nowrap` | 04 | — | — | drawer、media-color | — | — |
| `kiln-card__body` | 04 / 07 / 08 | — | 有 | overview、tokens、icons、stepper、tabs等 29 处 | 有 | 有 |
| `kiln-card__body--flush` | 04 / 07 / 08 | — | — | — | 有 | 有 |
| `kiln-card__desc` | 04 | — | 有 | overview、input、card、table、progress等 11 处 | — | 有 |
| `kiln-card__foot` | 04 / 07 | — | 有 | stepper、segmented、card、progress、kiln-example | — | 有 |
| `kiln-card__head` | 04 | — | 有 | overview、tokens、tabs、button、input等 22 处 | — | 有 |
| `kiln-card__tab` | 04 / 11b | 09 | 有 | shell、table、list-page | — | — |
| `kiln-card__tab-count` | 04 | — | 有 | table、list-page | — | — |
| `kiln-card__tabs` | 04 | — | 有 | table、list-page | 有 | — |
| `kiln-card__tabs-list` | 04 | — | 有 | table、list-page | — | — |
| `kiln-card__tabs-meta` | 04 | — | — | table、list-page | — | — |
| `kiln-card__title` | 04 / 12 | — | 有 | overview、tokens、tabs、button、input等 22 处 | — | 有 |
| `kiln-drawer__body` | 04 / 07 / 10 | 02 | 有 | 浮层、detail-drawer、list-page | 有 | 有 |
| `kiln-drawer__body--flush` | 04 / 07 / 10 | — | 有 | 浮层 | — | 有 |
| `kiln-kv` | 04 | — | — | card、timeline、浮层、detail-drawer、settings-page | — | 有 |
| `kiln-kv--stacked` | 04 | — | — | card、detail-drawer | — | 有 |
| `kiln-kv__row` | 04 | — | — | card、timeline、浮层、detail-drawer、settings-page | — | 有 |
| `kiln-meta-list` | 04 | — | 有 | — | — | 有 |
| `kiln-modal__body` | 04 / 07 / 10 | 02 | 有 | 浮层、list-page | — | 有 |
| `kiln-modal__body--flush` | 04 / 07 / 10 | — | 有 | 浮层 | — | 有 |
| `kiln-progress__track` | 04 / 08 | — | 有 | progress、detail-drawer | — | 有 |
| `kiln-section` | 04 | — | 有 | 浮层、list-page | 有 | — |
| `kiln-section__head` | 04 | — | 有 | — | — | — |
| `kiln-section__title` | 04 | — | 有 | 浮层、list-page | — | — |
| `kiln-stat` | 04 | — | 有 | stat、dashboard、list-page | — | 有 |
| `kiln-stat-grid` | 04 | — | 有 | stat、dashboard、list-page | — | 有 |
| `kiln-stat-grid--grouped` | 04 | — | 有 | dashboard | — | 有 |
| `kiln-stat__delta` | 04 | — | 有 | stat、list-page | — | 有 |
| `kiln-stat__foot` | 04 | — | 有 | stat、list-page | — | 有 |
| `kiln-stat__head` | 04 | — | 有 | stat、list-page | — | 有 |
| `kiln-stat__icon` | 04 | — | — | — | — | 有 |
| `kiln-stat__label` | 04 | — | 有 | stat、dashboard、list-page | — | 有 |
| `kiln-stat__mark` | 04 | — | 有 | dashboard | — | 有 |
| `kiln-stat__value` | 04 | — | 有 | stat、dashboard、list-page | — | 有 |
| `kiln-summary-grid` | 04 | — | 有 | 浮层、list-page | 有 | — |
| `kiln-summary-grid--1col` | 04 | — | — | — | — | — |
| `kiln-summary-grid--3col` | 04 | — | — | 浮层 | — | — |
| `kiln-summary-grid--plain` | 04 | — | — | 浮层 | — | — |
| `kiln-summary-grid__item` | 04 | — | 有 | 浮层、list-page | — | — |
| `kiln-summary-grid__item--span` | 04 | — | — | list-page | — | — |

## 05-forms.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-btn--save-guard` | 05 | — | 有 | choice | — | 有 |
| `kiln-checkbox` | 05 / 12 | — | 有 | choice、table、progress、popover、浮层等 8 处 | 有 | 有 |
| `kiln-choice` | 05 | — | 有 | shell、choice、progress、popover、浮层、detail-drawer | — | 有 |
| `kiln-choice-card` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-choice-cards` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-choice__desc` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-choice__text` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-copyable` | 05 | — | 有 | overview、secret-copy、settings-page | — | 有 |
| `kiln-copyable__btn` | 05 | — | 有 | overview、secret-copy、settings-page | — | 有 |
| `kiln-copyable__value` | 05 | — | 有 | overview、secret-copy、settings-page | — | 有 |
| `kiln-dropzone` | 05 | — | 有 | dropzone | — | 有 |
| `kiln-dropzone__files` | 05 | — | 有 | dropzone | 有 | 有 |
| `kiln-dropzone__icon` | 05 | — | 有 | dropzone | — | 有 |
| `kiln-dropzone__meta` | 05 | — | 有 | dropzone | — | 有 |
| `kiln-dropzone__title` | 05 | — | 有 | dropzone | — | 有 |
| `kiln-error` | 05 | 02 | 有 | input、listbox | — | 有 |
| `kiln-field` | 05 | 02 | 有 | disclosure、input、secret-copy、listbox、combobox等 14 处 | — | 有 |
| `kiln-field-group` | 05 | — | 有 | 浮层、detail-drawer、list-page、settings-page | — | 有 |
| `kiln-hint` | 05 / 10 | — | 有 | overview、tokens、shell、input、listbox等 15 处 | — | 有 |
| `kiln-input` | 05 / 12 | 02 | 有 | disclosure、input、secret-copy、repeater、seo-savebar等 9 处 | 有 | 有 |
| `kiln-input--inline` | 05 / 07 | — | 有 | input | — | — |
| `kiln-input--mono` | 05 | — | 有 | disclosure、input、secret-copy、repeater、seo-savebar等 8 处 | — | 有 |
| `kiln-input--no-spin` | 05 | — | — | — | — | 有 |
| `kiln-input--sm` | 05 / 12 | — | 有 | input、浮层、list-page | — | 有 |
| `kiln-input-group` | 05 / 12 | — | 有 | disclosure、input、seo-savebar、浮层、settings-page | — | 有 |
| `kiln-input-group--inline` | 05 | — | 有 | — | — | — |
| `kiln-input-group--inline-prefix` | 05 / 12 | — | 有 | input、浮层 | — | — |
| `kiln-input-group__addon` | 05 | — | 有 | disclosure、input、seo-savebar、浮层、settings-page | — | 有 |
| `kiln-input-inline-action` | 05 / 12 | — | 有 | input | — | — |
| `kiln-input-inline-action__btn` | 05 | — | 有 | input | — | — |
| `kiln-label` | 05 | 02 / 03 | 有 | disclosure、input、secret-copy、listbox、combobox等 14 处 | — | 有 |
| `kiln-label__required` | 05 | — | 有 | input、list-page、settings-page | — | 有 |
| `kiln-radio` | 05 / 12 | — | 有 | choice、settings-page | — | 有 |
| `kiln-search` | 05 / 07 / 12 | 08 | 有 | input、浮层、list-page | 有 | 有 |
| `kiln-search__clear` | 05 | 08 | 有 | input、浮层、list-page | — | 有 |
| `kiln-search__icon` | 05 | — | 有 | input、浮层、list-page | — | 有 |
| `kiln-secret` | 05 / 12 | 08 | 有 | secret-copy、settings-page | — | 有 |
| `kiln-secret__toggle` | 05 | — | 有 | secret-copy、settings-page | — | 有 |
| `kiln-segmented` | 05 | — | 有 | tokens、segmented、toast、seo-savebar、演示脚本 | — | 有 |
| `kiln-segmented__item` | 05 | 08 | 有 | tokens、segmented、toast、seo-savebar | — | 有 |
| `kiln-segmented__thumb` | 05 | 08 | — | — | — | 有 |
| `kiln-select` | 05 / 07 / 11b / 12 | — | 有 | listbox、repeater、浮层、kiln-example、detail-drawer、list-page、settings-page | 有 | 有 |
| `kiln-select--sm` | 05 / 06 / 12 | 03 | 有 | listbox | — | 有 |
| `kiln-setting-row` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-setting-row__copy` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-setting-row__title` | 05 | — | 有 | choice、settings-page | — | 有 |
| `kiln-switch` | 05 / 12 | — | 有 | shell、choice、settings-page | — | 有 |
| `kiln-textarea` | 05 / 12 | — | 有 | disclosure、input、seo-savebar、浮层、detail-drawer | — | 有 |
| `kiln-textarea--mono` | 05 | — | — | — | — | 有 |

## 06-listbox.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-combobox` | 06 | 03 | 有 | 演示脚本 | — | 有 |
| `kiln-combobox__chip` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__chip-remove` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__empty` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__list` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__menu` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__placeholder` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__search` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__search-wrap` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__trigger` | 06 | 03 | — | — | — | 有 |
| `kiln-combobox__values` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox` | 06 / 07 | 03 | 有 | — | — | 有 |
| `kiln-listbox--sm` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__check` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__chevron` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__group` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__group-label` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__menu` | 06 | 02 / 03 | — | — | — | 有 |
| `kiln-listbox__option` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__trigger` | 06 | 03 | — | — | — | 有 |
| `kiln-listbox__value` | 06 | 03 | — | — | — | 有 |

## 07-table.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-badge` | 07 / 08 / 09 | — | 有 | overview、shell、tabs、card、table等 12 处 | 有 | 有 |
| `kiln-bulk-bar` | 07 | — | 有 | table、list-page | — | 有 |
| `kiln-bulk-bar__count` | 07 | — | 有 | table、list-page | — | 有 |
| `kiln-filter-bar` | 07 | — | 有 | 浮层、list-page | — | 有 |
| `kiln-filter-bar__controls` | 07 | — | 有 | 浮层、list-page | — | 有 |
| `kiln-filter-bar__meta` | 07 | — | 有 | — | — | 有 |
| `kiln-pagination` | 07 | — | 有 | table、list-page | — | 有 |
| `kiln-pagination__page` | 07 | — | 有 | table、list-page | — | 有 |
| `kiln-quiet-group` | 07 | — | 有 | table | — | — |
| `kiln-quiet-group--flush` | 07 | — | 有 | — | — | — |
| `kiln-quiet-input` | 07 | — | 有 | table | — | — |
| `kiln-quiet-prefix` | 07 | — | 有 | table | — | — |
| `kiln-table` | 07 / 08 | — | 有 | table、progress、浮层、dashboard、detail-drawer、list-page | — | 有 |
| `kiln-table--clickable` | 07 | — | 有 | table | 有 | — |
| `kiln-table--fixed` | 07 | — | — | progress | — | 有 |
| `kiln-table-foot` | 07 | — | 有 | table、list-page | — | 有 |
| `kiln-table-scroll-hint` | 07 | 08 | 有 | table、list-page | — | 有 |
| `kiln-table-wrap` | 07 | 08 | 有 | table、progress、浮层、演示脚本、dashboard、detail-drawer、list-page | 有 | 有 |
| `kiln-table-wrap--bleed` | 07 | — | 有 | 浮层 | — | — |
| `kiln-table-wrap--framed` | 07 | — | 有 | 浮层、detail-drawer | — | 有 |
| `kiln-table__cell-main` | 07 | — | 有 | table | 有 | — |
| `kiln-table__cell-sub` | 07 | — | 有 | table、浮层、演示脚本、list-page | — | 有 |
| `kiln-table__row-actions` | 07 | — | 有 | table | — | — |
| `kiln-table__sort` | 07 | 08 | 有 | table、list-page | 有 | 有 |
| `kiln-table__sort-icon` | 07 | — | 有 | table、list-page | — | 有 |

## 08-data-display.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-avatar` | 08 | — | 有 | badge、detail-drawer | — | 有 |
| `kiln-avatar--lg` | 08 | — | — | badge | — | 有 |
| `kiln-avatar--sm` | 08 | — | 有 | badge、detail-drawer | — | 有 |
| `kiln-avatar--square` | 08 | — | — | badge | — | 有 |
| `kiln-badge--danger` | 08 | — | — | shell、table、badge、modal | — | 有 |
| `kiln-badge--info` | 08 | — | — | shell、tabs、card、table、badge、media-color、detail-drawer | — | 有 |
| `kiln-badge--sm` | 08 | — | — | — | — | 有 |
| `kiln-badge--success` | 08 | — | 有 | shell、card、table、badge、progress、settings-page | — | 有 |
| `kiln-badge--warning` | 08 | — | — | table、badge | — | 有 |
| `kiln-batch` | 08 | — | 有 | progress | — | 有 |
| `kiln-batch__actions` | 08 | — | 有 | progress | — | 有 |
| `kiln-batch__dot` | 08 | — | 有 | progress | — | 有 |
| `kiln-batch__head` | 08 | — | 有 | progress | — | 有 |
| `kiln-batch__meta` | 08 | — | — | progress | — | 有 |
| `kiln-batch__metric` | 08 | — | — | progress | — | 有 |
| `kiln-batch__metric--danger` | 08 | — | — | progress | — | 有 |
| `kiln-batch__metric--success` | 08 | — | — | progress | — | 有 |
| `kiln-batch__metric--warning` | 08 | — | — | progress | — | 有 |
| `kiln-batch__metrics` | 08 | — | 有 | progress | — | 有 |
| `kiln-batch__title` | 08 | — | 有 | progress | — | 有 |
| `kiln-batch__title-wrap` | 08 | — | — | progress | — | 有 |
| `kiln-code-block` | 08 | — | — | 浮层、detail-drawer | — | 有 |
| `kiln-code-block__head` | 08 | — | — | 浮层、detail-drawer | — | 有 |
| `kiln-diff` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-diff__body` | 08 | — | — | diff-log | — | 有 |
| `kiln-diff__del` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-diff__head` | 08 | — | — | diff-log | — | 有 |
| `kiln-diff__ins` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-diff__pane` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-diff__pane--added` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-diff__pane--removed` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-empty` | 08 | — | 有 | timeline、浮层、dashboard、list-page | 有 | 有 |
| `kiln-empty__actions` | 08 | — | 有 | timeline | — | 有 |
| `kiln-empty__desc` | 08 | — | 有 | timeline、list-page | — | 有 |
| `kiln-empty__icon` | 08 | — | 有 | timeline、dashboard、list-page | — | 有 |
| `kiln-empty__title` | 08 | — | 有 | timeline、浮层、dashboard、list-page | — | 有 |
| `kiln-loading-dots` | 08 | — | 有 | progress | — | 有 |
| `kiln-loading-inline` | 08 | — | 有 | progress | — | 有 |
| `kiln-loading-overlay` | 08 | — | 有 | progress、演示脚本 | — | 有 |
| `kiln-loading-region` | 08 | — | 有 | progress、演示脚本 | — | 有 |
| `kiln-log` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-log__body` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-log__head` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-log__level` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-log__msg` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-log__row` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-log__row--error` | 08 | — | — | diff-log | — | 有 |
| `kiln-log__row--success` | 08 | — | — | diff-log | — | 有 |
| `kiln-log__row--warning` | 08 | — | — | diff-log | — | 有 |
| `kiln-log__time` | 08 | — | 有 | diff-log | — | 有 |
| `kiln-progress` | 08 | — | 有 | progress、detail-drawer | 有 | 有 |
| `kiln-progress--danger` | 08 | — | — | progress | — | 有 |
| `kiln-progress--indeterminate` | 08 | — | 有 | progress | — | 有 |
| `kiln-progress--success` | 08 | — | 有 | progress、演示脚本、detail-drawer | — | 有 |
| `kiln-progress--warning` | 08 | — | — | progress | — | 有 |
| `kiln-progress__bar` | 08 | — | 有 | progress、detail-drawer | 有 | 有 |
| `kiln-progress__head` | 08 | — | 有 | progress、detail-drawer | — | 有 |
| `kiln-skeleton` | 08 | — | 有 | progress | — | 有 |
| `kiln-skeleton--block` | 08 | — | 有 | progress | — | 有 |
| `kiln-skeleton--circle` | 08 | — | — | progress | — | 有 |
| `kiln-skeleton--pill` | 08 | — | — | progress | — | — |
| `kiln-skeleton--text` | 08 | — | — | progress | — | 有 |
| `kiln-skeleton--title` | 08 | — | — | progress | — | 有 |
| `kiln-spinner` | 08 | — | 有 | progress | — | 有 |
| `kiln-spinner--lg` | 08 | — | — | progress | — | 有 |
| `kiln-spinner--sm` | 08 | — | 有 | progress | — | 有 |
| `kiln-status` | 08 | — | 有 | shell、card、table、badge、progress等 12 处 | — | 有 |
| `kiln-status--danger` | 08 | — | — | badge、浮层 | — | 有 |
| `kiln-status--info` | 08 | — | — | table、badge | — | 有 |
| `kiln-status--neutral` | 08 | — | — | badge、list-page | — | 有 |
| `kiln-status--success` | 08 | — | 有 | shell、card、table、badge、progress等 11 处 | — | 有 |
| `kiln-status--warning` | 08 | — | 有 | table、badge、list-page | — | 有 |
| `kiln-tag` | 08 | 08 / 09 | 有 | dropzone、badge、演示脚本 | — | 有 |
| `kiln-tag--primary` | 08 | 08 / 09 | 有 | dropzone、badge、演示脚本 | — | 有 |
| `kiln-tag__remove` | 08 | 09 | 有 | badge、演示脚本 | — | 有 |
| `kiln-timeline` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__content` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__desc` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__dot` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__head` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__item` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__time` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |
| `kiln-timeline__title` | 08 | — | 有 | timeline、detail-drawer、list-page | — | 有 |

## 09-navigation.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-disclosure` | 09 | 06 | 有 | disclosure | — | 有 |
| `kiln-disclosure-group` | 09 | — | 有 | disclosure | — | 有 |
| `kiln-disclosure__body` | 09 | 06 | 有 | disclosure | — | 有 |
| `kiln-section-nav__link` | 09 | — | 有 | shell、演示脚本 | — | 有 |
| `kiln-tabs` | 09 | — | 有 | tabs、settings-page | 有 | — |
| `kiln-tabs--pills` | 09 | — | 有 | tabs、settings-page | — | 有 |
| `kiln-tabs--vertical` | 09 | 05 | 有 | tabs、settings-page | 有 | 有 |
| `kiln-tabs__ink` | 09 | 05 | — | — | — | 有 |
| `kiln-tabs__list` | 09 | 05 | 有 | tabs、settings-page | — | 有 |
| `kiln-tabs__panel` | 09 | — | 有 | tabs、settings-page | — | 有 |
| `kiln-tabs__panels` | 09 | — | 有 | tabs、settings-page | — | 有 |
| `kiln-tabs__tab` | 09 | — | 有 | tabs、settings-page | — | 有 |

## 10-overlays.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-confirm` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__actions` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__body` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__close` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__content` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__copy` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__description` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__details` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__icon` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__paragraph` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__title` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__title-row` | 10 | 02 | — | — | — | 有 |
| `kiln-confirm__verification` | 10 | 02 | — | — | — | 有 |
| `kiln-drawer` | 10 | — | 有 | 浮层、detail-drawer、list-page | — | 有 |
| `kiln-drawer--left` | 10 | — | 有 | 浮层、detail-drawer | — | 有 |
| `kiln-drawer--lg` | 10 | — | — | 浮层、detail-drawer | — | 有 |
| `kiln-drawer--md` | 10 | — | — | 浮层 | — | — |
| `kiln-drawer--sm` | 10 | — | — | 浮层、detail-drawer | — | 有 |
| `kiln-drawer__banner` | 10 | — | 有 | 浮层 | — | — |
| `kiln-drawer__banner--danger` | 10 | — | — | — | — | — |
| `kiln-drawer__banner--info` | 10 | — | — | — | — | — |
| `kiln-drawer__banner--warning` | 10 | — | — | 浮层 | — | — |
| `kiln-drawer__close` | 10 | — | 有 | 浮层、detail-drawer、list-page | — | 有 |
| `kiln-drawer__desc` | 10 | — | 有 | 浮层、detail-drawer、list-page | — | 有 |
| `kiln-drawer__foot` | 10 | — | 有 | 浮层、detail-drawer、list-page | — | 有 |
| `kiln-drawer__foot--glass` | 10 | — | 有 | 浮层 | — | — |
| `kiln-drawer__foot-start` | 10 | — | — | — | — | 有 |
| `kiln-drawer__head` | 10 | — | 有 | 浮层、detail-drawer、list-page | — | 有 |
| `kiln-drawer__head--glass` | 10 | — | 有 | 浮层 | — | — |
| `kiln-drawer__panel` | 10 | 02 | 有 | 浮层、detail-drawer、list-page | 有 | 有 |
| `kiln-drawer__stage` | 10 | 02 | 有 | drawer、浮层 | — | — |
| `kiln-drawer__surface` | 10 | — | 有 | 浮层 | — | — |
| `kiln-drawer__title` | 10 / 12 | — | 有 | 浮层、detail-drawer、list-page | — | 有 |
| `kiln-drawer__workbench` | 10 | — | 有 | 浮层 | — | — |
| `kiln-dropdown` | 10 | — | 有 | dropdown、list-page | — | 有 |
| `kiln-dropdown__item` | 10 | 04 | 有 | dropdown、list-page | — | 有 |
| `kiln-dropdown__item--danger` | 10 | — | 有 | dropdown、list-page | — | 有 |
| `kiln-dropdown__label` | 10 | — | 有 | dropdown | — | 有 |
| `kiln-dropdown__menu` | 10 | 00 / 02 / 04 | 有 | dropdown、list-page | — | 有 |
| `kiln-dropdown__sep` | 10 | — | 有 | dropdown、list-page | — | 有 |
| `kiln-lightbox` | 10 | 09 | 有 | 演示脚本 | — | — |
| `kiln-lightbox__bar` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__caption` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__close` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__counter` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__img` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__nav` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__nav--next` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__nav--prev` | 10 | 09 | — | — | — | — |
| `kiln-lightbox__stage` | 10 | 09 | — | — | — | — |
| `kiln-modal` | 10 | 02 | 有 | 浮层、list-page | — | 有 |
| `kiln-modal--lg` | 10 | — | 有 | 浮层 | — | 有 |
| `kiln-modal--sm` | 10 | 02 | 有 | 浮层 | — | 有 |
| `kiln-modal__close` | 10 | 02 | 有 | 浮层、list-page | — | 有 |
| `kiln-modal__desc` | 10 | — | 有 | 浮层、list-page | — | 有 |
| `kiln-modal__dialog` | 10 / 11b | 02 | 有 | 浮层、list-page | — | 有 |
| `kiln-modal__dialog--sm` | 10 | — | 有 | — | — | 有 |
| `kiln-modal__dialog--wide` | 10 | — | 有 | — | — | 有 |
| `kiln-modal__foot` | 10 | 02 | 有 | 浮层、list-page | — | 有 |
| `kiln-modal__foot-start` | 10 | — | — | 浮层 | — | 有 |
| `kiln-modal__head` | 10 | — | 有 | 浮层、list-page | — | 有 |
| `kiln-modal__title` | 10 / 12 | 02 | 有 | 浮层、list-page | — | 有 |
| `kiln-phone` | 10 / 11b | — | 有 | 浮层 | — | — |
| `kiln-phone-wrap__bar` | 10 / 11b | — | 有 | 浮层 | — | — |
| `kiln-phone-wrap__title` | 10 / 11b | — | 有 | 浮层 | — | — |
| `kiln-popover` | 10 | — | 有 | popover | — | 有 |
| `kiln-popover__desc` | 10 | — | 有 | popover | — | 有 |
| `kiln-popover__panel` | 10 | 00 / 02 / 04 | 有 | popover | — | 有 |
| `kiln-popover__title` | 10 | — | 有 | popover | — | 有 |
| `kiln-prompt__field` | 10 | 02 | — | — | — | 有 |
| `kiln-prompt__form` | 10 | 02 | — | — | — | 有 |
| `kiln-tooltip` | 10 | 07 | 有 | — | — | 有 |

## 11-feedback.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-notice` | 11 / 12 | 08 / 09 | 有 | notice、settings-page | — | 有 |
| `kiln-notice--danger` | 11 | — | — | notice | — | 有 |
| `kiln-notice--info` | 11 | — | — | notice、settings-page | — | 有 |
| `kiln-notice--soft` | 11 | — | 有 | notice、settings-page | — | 有 |
| `kiln-notice--success` | 11 | — | — | notice | — | 有 |
| `kiln-notice--warning` | 11 | — | 有 | notice | — | 有 |
| `kiln-notice__actions` | 11 | — | 有 | notice | — | 有 |
| `kiln-notice__content` | 11 | — | 有 | notice、settings-page | — | 有 |
| `kiln-notice__desc` | 11 | — | 有 | notice、settings-page | — | 有 |
| `kiln-notice__dismiss` | 11 | — | 有 | notice | — | 有 |
| `kiln-notice__icon` | 11 | — | 有 | notice、settings-page | — | 有 |
| `kiln-notice__title` | 11 | — | 有 | notice、settings-page | — | 有 |
| `kiln-toast` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast--error` | 11 | — | — | toast | — | 有 |
| `kiln-toast--info` | 11 | — | — | — | — | 有 |
| `kiln-toast--loading` | 11 | — | — | toast | — | 有 |
| `kiln-toast--success` | 11 | — | — | toast | — | 有 |
| `kiln-toast--warning` | 11 | — | — | toast | — | 有 |
| `kiln-toast-region` | 11 | 01 | — | — | 有 | 有 |
| `kiln-toast__action` | 11 | 01 | — | — | — | — |
| `kiln-toast__close` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast__content` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast__icon` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast__message` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast__progress` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast__spinner` | 11 | 01 | — | toast | — | 有 |
| `kiln-toast__title` | 11 | 01 | — | toast | — | 有 |

## 11b-wp-patterns.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-canvas-tabs` | 11b | — | 有 | shell | — | — |
| `kiln-color` | 11b | — | 有 | media-color | 有 | 有 |
| `kiln-color-dot` | 11b | — | 有 | table、media-color、浮层 | — | — |
| `kiln-color__control` | 11b | — | 有 | media-color | — | 有 |
| `kiln-color__hex` | 11b | 09 | 有 | media-color | — | 有 |
| `kiln-color__preset` | 11b | — | 有 | media-color | — | 有 |
| `kiln-color__presets` | 11b | — | 有 | media-color | — | 有 |
| `kiln-color__swatch` | 11b | 09 | 有 | media-color | — | 有 |
| `kiln-crop-square` | 11b | — | 有 | media-color | — | — |
| `kiln-dirty-dot` | 11b | — | 有 | shell、演示脚本 | — | — |
| `kiln-drag-handle` | 11b | — | 有 | media-color | — | — |
| `kiln-editor-bar` | 11b | — | 有 | shell | — | — |
| `kiln-editor-bar__actions` | 11b | — | — | shell | — | — |
| `kiln-editor-bar__back` | 11b | — | — | shell | — | — |
| `kiln-editor-bar__crumb` | 11b | — | — | shell | — | — |
| `kiln-editor-bar__left` | 11b | — | — | shell | — | — |
| `kiln-editor-bar__parent` | 11b | — | — | shell | — | — |
| `kiln-editor-bar__sep` | 11b | — | — | shell | — | — |
| `kiln-editor-bar__title` | 11b / 12 | — | — | shell | — | — |
| `kiln-gallery-add` | 11b | — | 有 | media-color、演示脚本 | — | — |
| `kiln-gallery-empty` | 11b | — | 有 | media-color | — | — |
| `kiln-gallery-grid` | 11b | — | 有 | media-color | — | — |
| `kiln-gallery-grid--hero` | 11b | — | 有 | media-color | — | — |
| `kiln-gallery-tile` | 11b | — | 有 | media-color、演示脚本 | — | — |
| `kiln-gallery-tile__action` | 11b | — | 有 | media-color、演示脚本 | — | — |
| `kiln-gallery-tile__badge` | 11b | — | 有 | media-color、演示脚本 | — | — |
| `kiln-gallery-tile__del` | 11b | — | 有 | media-color、演示脚本 | — | — |
| `kiln-inline-thumb` | 11b | — | 有 | table、media-color | — | — |
| `kiln-inline-thumb--sm` | 11b | — | 有 | media-color | — | — |
| `kiln-media-picker` | 11b | — | 有 | media-color | 有 | 有 |
| `kiln-media-picker--square` | 11b | — | 有 | media-color | — | 有 |
| `kiln-media-picker__actions` | 11b | — | 有 | media-color | — | 有 |
| `kiln-media-picker__hint` | 11b | 09 | 有 | media-color | — | 有 |
| `kiln-media-picker__meta` | 11b | — | 有 | media-color | — | 有 |
| `kiln-media-picker__name` | 11b | 09 | 有 | media-color | — | 有 |
| `kiln-media-picker__thumb` | 11b | 09 | 有 | media-color | — | 有 |
| `kiln-meter` | 11b | — | 有 | seo-savebar | 有 | 有 |
| `kiln-meter__fill` | 11b | 09 | 有 | seo-savebar | — | 有 |
| `kiln-meter__meta` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-meter__status` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-meter__track` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-modal--preview` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone--slim` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone-gallery` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone-gallery__empty` | 11b | — | — | — | — | — |
| `kiln-phone-gallery__img` | 11b | — | — | 浮层 | — | — |
| `kiln-phone-gallery__stage` | 11b | — | — | 浮层 | — | — |
| `kiln-phone-gallery__tag` | 11b | — | — | 浮层、演示脚本 | — | — |
| `kiln-phone-gallery__thumb` | 11b | — | — | 浮层 | — | — |
| `kiln-phone-gallery__thumbs` | 11b | — | — | 浮层 | — | — |
| `kiln-phone-wrap` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone__bezel` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone__chrome` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone__dock` | 11b | — | 有 | 浮层 | — | — |
| `kiln-phone__dock-cta` | 11b | — | — | 浮层 | — | — |
| `kiln-phone__dock-label` | 11b | — | — | 浮层 | — | — |
| `kiln-phone__dock-meta` | 11b | — | — | 浮层 | — | — |
| `kiln-phone__dock-price` | 11b | — | — | 浮层 | — | — |
| `kiln-phone__home` | 11b | — | — | — | — | — |
| `kiln-phone__indicators` | 11b | — | — | — | — | — |
| `kiln-phone__island` | 11b | — | — | — | — | — |
| `kiln-phone__screen` | 11b | 02 | 有 | 浮层 | — | — |
| `kiln-phone__status` | 11b | — | — | — | — | — |
| `kiln-phone__url` | 11b | — | 有 | 浮层 | — | — |
| `kiln-repeater` | 11b | — | 有 | repeater | 有 | 有 |
| `kiln-repeater--2col` | 11b | — | 有 | repeater | — | 有 |
| `kiln-repeater--3col` | 11b | — | 有 | repeater | — | 有 |
| `kiln-repeater__foot` | 11b | — | 有 | repeater | — | 有 |
| `kiln-repeater__head` | 11b | — | 有 | repeater | — | 有 |
| `kiln-repeater__list` | 11b | 09 | 有 | repeater | — | 有 |
| `kiln-repeater__row` | 11b | 09 | 有 | repeater | — | 有 |
| `kiln-save-bar` | 11b | — | 有 | seo-savebar、settings-page | 有 | 有 |
| `kiln-save-bar--light` | 11b | — | 有 | seo-savebar | — | — |
| `kiln-save-bar__actions` | 11b | — | 有 | seo-savebar、settings-page | — | 有 |
| `kiln-save-bar__dot` | 11b | — | 有 | seo-savebar、settings-page | — | 有 |
| `kiln-save-bar__info` | 11b | — | 有 | seo-savebar、settings-page | — | 有 |
| `kiln-serp` | 11b | — | 有 | seo-savebar | 有 | 有 |
| `kiln-serp--card` | 11b | — | 有 | seo-savebar | — | — |
| `kiln-serp__content` | 11b | — | 有 | seo-savebar | — | — |
| `kiln-serp__desc` | 11b | 09 | 有 | seo-savebar | — | 有 |
| `kiln-serp__favicon` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-serp__site` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-serp__site-copy` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-serp__site-name` | 11b | — | 有 | seo-savebar | — | 有 |
| `kiln-serp__thumb` | 11b | — | 有 | seo-savebar | — | — |
| `kiln-serp__title` | 11b | 09 | 有 | seo-savebar | — | 有 |
| `kiln-serp__url` | 11b | 09 | 有 | seo-savebar | — | 有 |
| `kiln-sortable-item` | 11b | — | 有 | media-color | — | — |
| `kiln-tag-input` | 11b | — | 有 | tag-input、演示脚本 | 有 | 有 |
| `kiln-tag-input__entry` | 11b | 09 | 有 | tag-input | — | 有 |
| `kiln-tag-input__list` | 11b | 09 | 有 | tag-input | — | 有 |

## 12-wp-compat.css 首次定义的类名

| 类名 | CSS | JS | 手册 | 示例位置 | 测试 | 旧副本 |
|---|---|---|---|---|---|---|
| `kiln-admin--fullbleed` | 12 | — | — | — | — | — |
| `kiln-admin--metabox` | 12 | — | — | — | — | — |
| `kiln-admin-page` | 12 | — | — | — | — | — |
| `kiln-metabox-result` | 12 | — | — | — | — | — |
