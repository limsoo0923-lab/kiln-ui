// TypeScript definitions for Kiln UI (https://github.com/limsoo0923-lab/kiln-ui)

export type KilnLocale = 'zh' | 'en';
export type KilnToastType = 'info' | 'success' | 'warning' | 'error' | 'loading';
export type KilnToastPosition = 'top' | 'bottom-right';
export type KilnAiStageTheme = 'light' | 'dark';
export type KilnAiStagePalette = 'aurora' | 'brand';
export type KilnAiStreamCursor = 'dot' | 'bar' | false;

export interface KilnBrandConfig {
  logo?: string;
  name?: string;
  card?: boolean;
}

export interface KilnConfigureOptions {
  root?: Element | null;
  spriteUrl?: string;
  toastPosition?: KilnToastPosition;
  brand?: KilnBrandConfig | string | null | false;
  locale?: KilnLocale;
  i18n?: Partial<Record<string, string>>;
}

export interface KilnToastAction {
  label: string;
  dismiss?: boolean;
  onClick?: (item: { id: string }) => void;
}

export interface KilnToastOptions {
  id?: string;
  type?: KilnToastType;
  title?: string;
  message?: string;
  /** Duration in ms. Loading toasts always stay at 0 (no auto-dismiss). */
  duration?: number;
  action?: KilnToastAction;
  root?: Element | null;
}

export interface KilnToastUpdateOptions {
  type?: KilnToastType;
  title?: string;
  message?: string;
  duration?: number;
  action?: KilnToastAction;
}

export interface KilnToastApi {
  show(opts: KilnToastOptions): Record<string, unknown> | null;
  show(title: string, opts?: Omit<KilnToastOptions, 'title'>): object | null;
  update(id: string, opts: KilnToastUpdateOptions): Record<string, unknown> | null;
  update(id: string, title: string, opts?: Omit<KilnToastOptions, 'title'>): object | null;
  dismiss(id?: string): void;
  clear(): void;
}

export interface KilnModalApi {
  open(idOrElement: string | Element, trigger?: HTMLElement | null): void;
  close(): void;
  /** Runs busy check, cancelable close event, and unsaved-form guard. */
  requestClose(trigger?: HTMLElement | null): void;
  getActive(): Element | null;
}

export interface KilnPopconfirmOptions {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  placement?: 'top' | 'bottom';
}

export interface KilnConfirmOptions {
  title?: string;
  description?: string;
  body?: string;
  icon?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  warning?: boolean;
  details?: string[];
  verification?: { label: string; code: string };
  root?: Element | null;
}

export interface KilnPromptOptions {
  title?: string;
  description?: string;
  icon?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  inputType?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  validate?: (value: string) => boolean | string;
  root?: Element | null;
}

export interface KilnCopyOptions {
  successMessage?: string;
  errorMessage?: string;
  toast?: boolean;
  root?: Element | null;
}

export interface KilnAiFieldApi {
  setLoading(field: Element | string, loading: boolean, statusText?: string): void;
  applyResult(field: Element | string, nextValue: string): void;
  undo(field: Element | string): void;
}

export interface KilnFormsApi {
  markClean(form: HTMLFormElement): void;
  isDirty(form: HTMLFormElement): boolean;
}

export interface KilnLightboxItem {
  src: string;
  caption?: string;
}

export interface KilnLightboxApi {
  open(
    items: string | KilnLightboxItem | Array<string | KilnLightboxItem>,
    startIndex?: number,
  ): void;
  close(): void;
}

export interface KilnCommandApi {
  open(target?: string | Element | null, trigger?: HTMLElement | null): boolean;
  close(restoreFocus?: boolean): boolean;
  toggle(target?: string | Element | null, trigger?: HTMLElement | null): boolean;
}

export interface KilnLoadingOptions {
  text?: string;
  hint?: string;
  logo?: string | false;
  alt?: string;
  name?: string;
  card?: boolean;
  bar?: boolean;
  backdrop?: boolean;
  container?: Element | null;
  root?: Element | null;
}

export interface KilnLoadingUpdateOptions {
  text?: string;
  hint?: string;
  logo?: string | false;
  alt?: string;
  name?: string;
  card?: boolean;
  bar?: boolean;
  backdrop?: boolean;
  root?: Element | null;
}

export interface KilnLoadingApi {
  show(opts?: string | KilnLoadingOptions): HTMLElement;
  update(opts?: string | KilnLoadingUpdateOptions): boolean;
  hide(immediate?: boolean): void;
  isVisible(): boolean;
}

export interface KilnAiStageOptions {
  title?: string;
  step?: string;
  steps?: string[];
  theme?: KilnAiStageTheme;
  palette?: KilnAiStagePalette;
  elapsed?: boolean;
  stopLabel?: string;
  onStop?: () => void;
  forceFallback?: boolean;
  root?: Element | null;
}

export interface KilnAiStageInstance {
  readonly element: HTMLElement;
  readonly isFallback: boolean;
  setTitle(text: string): void;
  setStep(text: string): void;
  reveal(onMidSwap?: () => void): void;
  stop(): void;
  destroy(): void;
}

export interface KilnAiStageApi {
  mount(container: Element, opts?: KilnAiStageOptions): KilnAiStageInstance | null;
}

export interface KilnAiStreamOptions {
  speed?: number;
  cursor?: KilnAiStreamCursor;
  thinking?: string;
  onComplete?: () => void;
}

export interface KilnAiStreamInstance {
  readonly element: Element;
  thinking(text?: string): this;
  push(chunk: string): this;
  end(): this;
  flush(): this;
  clear(): void;
  destroy(): void;
  isStreaming(): boolean;
}

export interface KilnWatermarkOptions {
  text?: string;
  sub?: string;
  opacity?: number;
  gap?: number;
  rotate?: number;
  color?: string;
}

export interface KilnWatermarkInstance {
  update(next?: Partial<KilnWatermarkOptions>): void;
  destroy(): void;
}

export interface KilnWatermarkApi {
  mount(target: Element | string, options?: KilnWatermarkOptions): KilnWatermarkInstance;
}

export interface KilnCountUpOptions {
  from?: number;
  duration?: number;
}

export interface KilnCountUpHandle {
  finish(): void;
  cancel(): void;
}

export type KilnModalCloseReason = 'api' | 'button' | 'backdrop' | 'escape';
export type KilnSortDirection = 'ascending' | 'descending';

export interface KilnModalBeforeCloseDetail {
  reason: KilnModalCloseReason;
  trigger: HTMLElement | null;
}

export interface KilnTabChangeDetail {
  tab: string;
}

export interface KilnDirtyChangeDetail {
  dirty: boolean;
}

export interface KilnSortDetail {
  key: string;
  direction: KilnSortDirection;
}

export interface KilnSelectionChangeDetail {
  count: number;
  values: string[];
}

export interface KilnChangeDetail {
  value: string;
}

export interface KilnTagsChangeDetail {
  values: string[];
}

export interface KilnRepeaterChangeDetail {
  count: number;
}

export interface KilnMediaPayload {
  id: string | number;
  url: string;
  filename?: string;
  meta?: string;
}

export interface KilnMediaChangeDetail {
  id: string | number;
  url: string;
  filename: string;
}

export interface KilnMediaPickDetail {
  apply(payload: KilnMediaPayload): void;
}

export interface KilnGalleryChangeDetail {
  count: number;
  tiles: HTMLElement[];
}

export interface KilnColorChangeDetail {
  value: string;
}

export interface KilnDateRangeChangeDetail {
  start: string;
  end: string;
  days: number;
}

export interface KilnDateChangeDetail {
  value: string;
  date: string;
  time: string;
}

export interface KilnCommandSelectDetail {
  item: HTMLElement;
  value: string;
}

export interface KilnPopconfirmEventDetail {
  trigger: HTMLElement;
}

export interface KilnOtpChangeDetail {
  value: string;
  complete: boolean;
}

export interface KilnOtpCompleteDetail {
  value: string;
  complete: true;
}

export interface KilnTreeChangeDetail {
  checkedValues: string[];
  leafValues: string[];
  target: HTMLElement;
}

export interface KilnTreeToggleDetail {
  item: HTMLElement;
  value: string;
  expanded: boolean;
}

export interface KilnTreeSelectDetail {
  item: HTMLElement;
  value: string;
}

export interface KilnAiTriggerDetail {
  action: string;
  field: Element;
  input: HTMLInputElement | HTMLTextAreaElement | null;
  trigger: HTMLElement;
  value: string;
}

export interface KilnCustomEventMap {
  'kiln:modal-open': CustomEvent<void>;
  'kiln:modal-close': CustomEvent<void>;
  'kiln:modal-before-close': CustomEvent<KilnModalBeforeCloseDetail>;
  'kiln:modal-discard': CustomEvent<void>;
  'kiln:tab-change': CustomEvent<KilnTabChangeDetail>;
  'kiln:dirty-change': CustomEvent<KilnDirtyChangeDetail>;
  'kiln:notice-dismiss': CustomEvent<void>;
  'kiln:tag-remove': CustomEvent<void>;
  'kiln:sort': CustomEvent<KilnSortDetail>;
  'kiln:selection-change': CustomEvent<KilnSelectionChangeDetail>;
  'kiln:change': CustomEvent<KilnChangeDetail>;
  'kiln:ai-trigger': CustomEvent<KilnAiTriggerDetail>;
  'kiln:tags-change': CustomEvent<KilnTagsChangeDetail>;
  'kiln:repeater-change': CustomEvent<KilnRepeaterChangeDetail>;
  'kiln:media-change': CustomEvent<KilnMediaChangeDetail>;
  'kiln:media-pick': CustomEvent<KilnMediaPickDetail>;
  'kiln:gallery-change': CustomEvent<KilnGalleryChangeDetail>;
  'kiln:color-change': CustomEvent<KilnColorChangeDetail>;
  'kiln:date-range-change': CustomEvent<KilnDateRangeChangeDetail>;
  'kiln:date-change': CustomEvent<KilnDateChangeDetail>;
  'kiln:command-select': CustomEvent<KilnCommandSelectDetail>;
  'kiln:popconfirm-confirm': CustomEvent<KilnPopconfirmEventDetail>;
  'kiln:popconfirm-cancel': CustomEvent<KilnPopconfirmEventDetail>;
  'kiln:otp-change': CustomEvent<KilnOtpChangeDetail>;
  'kiln:otp-complete': CustomEvent<KilnOtpCompleteDetail>;
  'kiln:tree-change': CustomEvent<KilnTreeChangeDetail>;
  'kiln:tree-toggle': CustomEvent<KilnTreeToggleDetail>;
  'kiln:tree-select': CustomEvent<KilnTreeSelectDetail>;
}

export interface KilnUI {
  readonly __kilnLoaded: true;
  readonly version: string;
  readonly buildId: string;

  /** Configure spriteUrl, toastPosition, brand, locale ('zh' | 'en'), and i18n overrides globally or per .kiln-admin root. */
  configure(options: KilnConfigureOptions): KilnUI;

  /** Return the merged i18n dictionary globally or for a specific .kiln-admin root. */
  getI18n(root?: Element | null): Record<string, string>;

  /** Idempotently initialize all interactive components inside root (sweeps detached portal nodes). */
  init(root?: Document | Element): void;

  /** Clean up portal overlays and observers belonging to root (or detached nodes). */
  destroy(root?: Element | null): void;

  /** Sync --kiln-primary* tokens from the current .kiln-admin root into .kiln-portal immediately. */
  syncTheme(sourceEl?: Element | null): void;

  toast: KilnToastApi;
  modal: KilnModalApi;
  drawer: KilnModalApi;

  popconfirm(trigger: Element, opts?: string | KilnPopconfirmOptions): Promise<boolean>;
  confirm(opts?: KilnConfirmOptions, trigger?: HTMLElement | null): Promise<boolean>;
  prompt(opts?: KilnPromptOptions, trigger?: HTMLElement | null): Promise<string | null>;
  copy(text: string, opts?: KilnCopyOptions): Promise<boolean>;

  aiField: KilnAiFieldApi;
  forms: KilnFormsApi;
  lightbox: KilnLightboxApi;
  command: KilnCommandApi;
  loading: KilnLoadingApi;
  aiStage: KilnAiStageApi;

  /** Lightweight AI streaming prose renderer (smooth SSE buffering + safe formatting + auto-hiding caret). */
  aiStream(container: Element, opts?: KilnAiStreamOptions): KilnAiStreamInstance | null;

  watermark: KilnWatermarkApi;

  /** Opt-in numeric count-up transition (preserves prefix, commas, decimals, suffix; respects reduced motion). */
  countUp(
    target: Element | string,
    nextText?: string | number,
    options?: KilnCountUpOptions,
  ): KilnCountUpHandle | null;
}

declare global {
  interface Window {
    KilnUI: KilnUI;
  }
  interface DocumentEventMap extends KilnCustomEventMap {}
  interface HTMLElementEventMap extends KilnCustomEventMap {}
  const KilnUI: KilnUI;
}

export declare const version: KilnUI['version'];
export declare const buildId: KilnUI['buildId'];
export declare const configure: KilnUI['configure'];
export declare const getI18n: KilnUI['getI18n'];
export declare const init: KilnUI['init'];
export declare const destroy: KilnUI['destroy'];
export declare const syncTheme: KilnUI['syncTheme'];
export declare const toast: KilnUI['toast'];
export declare const modal: KilnUI['modal'];
export declare const drawer: KilnUI['drawer'];
export declare const command: KilnUI['command'];
export declare const loading: KilnUI['loading'];
export declare const aiStage: KilnUI['aiStage'];
export declare const aiStream: KilnUI['aiStream'];
export declare const watermark: KilnUI['watermark'];
export declare const countUp: KilnUI['countUp'];
export declare const popconfirm: KilnUI['popconfirm'];
export declare const confirm: KilnUI['confirm'];
export declare const prompt: KilnUI['prompt'];
export declare const lightbox: KilnUI['lightbox'];
export declare const copy: KilnUI['copy'];
export declare const aiField: KilnUI['aiField'];
export declare const forms: KilnUI['forms'];

declare const _default: KilnUI;
export default _default;
