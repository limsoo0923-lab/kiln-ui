<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { KilnUI as KilnUIType } from '../../types/kiln-ui';

  interface StoreSettings {
    storeName: string;
    supportEmail: string;
    currency: 'USD' | 'EUR' | 'GBP';
    description: string;
    guestCheckout: boolean;
    orderAlerts: boolean;
    webhookUrl: string;
  }

  let rootEl: HTMLElement | null = null;
  let formEl: HTMLFormElement | null = null;
  let saving = false;

  let settings: StoreSettings = {
    storeName: 'Northwind Studio',
    supportEmail: 'support@example.com',
    currency: 'USD',
    description: 'Curated home goods and everyday carry essentials.',
    guestCheckout: true,
    orderAlerts: true,
    webhookUrl: 'https://api.example.com/v1/webhooks/orders',
  };

  function getKiln(): KilnUIType | undefined {
    return typeof window !== 'undefined' ? window.KilnUI : undefined;
  }

  onMount(() => {
    if (!rootEl) return;
    getKiln()?.init(rootEl);
  });

  onDestroy(() => {
    if (!rootEl) return;
    getKiln()?.destroy(rootEl);
  });

  async function handleSave() {
    const kiln = getKiln();
    if (!formEl || saving) return;
    saving = true;
    try {
      // Replace with your API call; keep form dirty on failure so edits are retained.
      await Promise.resolve();
      kiln?.forms.markClean(formEl);
      kiln?.toast.show({
        type: 'success',
        title: 'Settings saved',
        message: 'Store preferences are now up to date.',
        root: rootEl,
      });
    } catch {
      kiln?.toast.show({
        type: 'error',
        title: 'Save failed',
        message: 'Your edits are still here. Please try again.',
        root: rootEl,
      });
    } finally {
      saving = false;
    }
  }
</script>

<div bind:this={rootEl} class="kiln-admin svelte-settings">
  <div class="kiln-shell kiln-shell--narrow">
    <div class="kiln-stack">
      <header class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Store Settings</h1>
          <p class="kiln-subtitle">Configure storefront identity, checkout defaults, and webhook delivery.</p>
        </div>
      </header>

      <form bind:this={formEl} class="kiln-stack" data-kiln-unsaved-guard on:submit|preventDefault={handleSave}>
        <section class="kiln-card">
          <header class="kiln-card__head">
            <div>
              <h2 class="kiln-card__title">General profile</h2>
              <p class="kiln-card__desc">Shown on customer receipts and order emails.</p>
            </div>
          </header>
          <div class="kiln-card__body kiln-stack">
            <div class="kiln-form-row">
              <div class="kiln-field">
                <label class="kiln-label" for="store-name">
                  Store name <span class="kiln-label__required">*</span>
                </label>
                <input
                  id="store-name"
                  class="kiln-input"
                  type="text"
                  name="store_name"
                  bind:value={settings.storeName}
                  required
                />
              </div>

              <div class="kiln-field">
                <label class="kiln-label" for="support-email">
                  Support email <span class="kiln-label__required">*</span>
                </label>
                <input
                  id="support-email"
                  class="kiln-input"
                  type="email"
                  name="support_email"
                  bind:value={settings.supportEmail}
                  required
                />
              </div>
            </div>

            <div class="kiln-field">
              <label class="kiln-label" for="store-currency">Default currency</label>
              <select
                id="store-currency"
                class="kiln-select"
                name="currency"
                data-kiln-listbox
                bind:value={settings.currency}
              >
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GBP">GBP — British Pound</option>
              </select>
            </div>

            <div class="kiln-field">
              <label class="kiln-label" for="store-description">Store description</label>
              <textarea
                id="store-description"
                class="kiln-textarea"
                name="description"
                rows="3"
                bind:value={settings.description}
              ></textarea>
              <span class="kiln-hint">Displayed in order summaries and public storefront metadata.</span>
            </div>
          </div>
        </section>

        <section class="kiln-card">
          <header class="kiln-card__head">
            <div>
              <h2 class="kiln-card__title">Checkout &amp; notifications</h2>
              <p class="kiln-card__desc">Control guest ordering and outbound event hooks.</p>
            </div>
          </header>
          <div class="kiln-card__body kiln-stack">
            <div class="kiln-setting-row">
              <div class="kiln-setting-row__copy">
                <label class="kiln-setting-row__title" for="guest-checkout">Allow guest checkout</label>
                <span class="kiln-hint">Customers can place orders without creating an account.</span>
              </div>
              <input
                id="guest-checkout"
                class="kiln-switch"
                type="checkbox"
                role="switch"
                name="guest_checkout"
                bind:checked={settings.guestCheckout}
              />
            </div>

            <div class="kiln-setting-row">
              <div class="kiln-setting-row__copy">
                <label class="kiln-setting-row__title" for="order-alerts">Email order alerts</label>
                <span class="kiln-hint">Send an instant digest when a new order is paid.</span>
              </div>
              <input
                id="order-alerts"
                class="kiln-switch"
                type="checkbox"
                role="switch"
                name="order_alerts"
                bind:checked={settings.orderAlerts}
              />
            </div>

            <div class="kiln-field">
              <label class="kiln-label" for="webhook-url">Order webhook URL</label>
              <input
                id="webhook-url"
                class="kiln-input kiln-input--mono"
                type="url"
                name="webhook_url"
                placeholder="https://api.example.com/webhooks/orders"
                bind:value={settings.webhookUrl}
              />
              <span class="kiln-hint">Signed POST requests fire on order created and fulfillment events.</span>
            </div>
          </div>
        </section>

        <div class="kiln-save-bar" data-kiln-save-bar hidden>
          <div class="kiln-save-bar__info">
            <span class="kiln-save-bar__dot" aria-hidden="true"></span>
            <span>You have unsaved changes</span>
          </div>
          <div class="kiln-save-bar__actions">
            <button type="reset" class="kiln-btn kiln-btn--ghost kiln-btn--sm">Reset</button>
            <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--sm" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</div>

<style>
  .kiln-admin.svelte-settings {
    --kiln-host-top: 0px;
  }
</style>
