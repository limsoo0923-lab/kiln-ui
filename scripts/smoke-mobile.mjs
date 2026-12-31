#!/usr/bin/env node
/**
 * Zero-dependency real Chromium mobile adaptation E2E smoke test via native CDP.
 * Verifies 320px, 360px, 390px, and 768px (plus WP 782px) across:
 *   - index.html
 *   - docs.html (representative component sections)
 *   - All 12 docs/templates/*.html (Modern Admin + WordPress Shell spot checks)
 *   - Virtual /__smoke__/mobile-kitchen-sink.html (all widgets & interactive overlays)
 *   - Virtual /__smoke__/mobile-wp-compat.html (WordPress mobile 782px/600px/320px compat)
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const strictMode = process.argv.includes('--strict');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

const DATA_IMG = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22320%22 height=%22180%22%3E%3Crect width=%22320%22 height=%22180%22 fill=%22%233b5bdb%22/%3E%3C/svg%3E';

const VIRTUAL_PAGES = {
  '/__smoke__/mobile-kitchen-sink.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Kiln UI Mobile Kitchen Sink</title>
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
</head>
<body class="kiln-standalone">
  <div class="kiln-admin" id="ks-root">
    <div class="kiln-app" data-kiln-app id="ks-app">
      <div class="kiln-app__dock">
        <aside class="kiln-app__sidebar">
          <div class="kiln-app__brand">
            <span class="kiln-app__mark">K</span>
            <span class="kiln-app__name">Kiln Mobile Console</span>
            <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-app__close" data-kiln-app-close aria-label="Close navigation">
              <svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#x"></use></svg>
            </button>
          </div>
          <nav class="kiln-app__nav" aria-label="Primary">
            <a class="kiln-app__item" href="#overview" aria-current="page"><svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#layout-dashboard"></use></svg><span>Overview</span></a>
            <a class="kiln-app__item" href="#catalog"><svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#package"></use></svg><span>Catalog &amp; Inventory</span></a>
            <a class="kiln-app__item" href="#settings"><svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#settings"></use></svg><span>Settings</span></a>
          </nav>
        </aside>
      </div>

      <div class="kiln-app__workspace">
        <header class="kiln-app__bar">
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-app__menu" id="ks-app-menu" data-kiln-app-open aria-label="Open menu">
            <svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#menu"></use></svg>
          </button>
          <ol class="kiln-breadcrumb">
            <li><a href="#home">Looma Living Storefront Admin</a></li>
            <li aria-current="page">Ultra Long Mobile Verification Screen Title 2026</li>
          </ol>
          <div class="kiln-app__account">
            <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" id="ks-cmd-trigger" data-kiln-command-open="ks-cmd">Search</button>
          </div>
        </header>

        <main class="kiln-shell kiln-stack kiln-stack--lg">
          <!-- Header & Breadcrumb -->
          <section>
            <div class="kiln-breadcrumb--entity">
              <a class="kiln-breadcrumb__back" href="#back" aria-label="Back"><svg class="kiln-icon kiln-icon--sm"><use href="/dist/icons/kiln-ui.svg#arrow-left"></use></svg></a>
              <ol class="kiln-breadcrumb">
                <li><a href="#orders">Orders Management Console</a></li>
                <li aria-current="page"><span class="kiln-breadcrumb__title">Order #ORD-2026-998877665544</span></li>
              </ol>
            </div>
            <header class="kiln-page-header">
              <div class="kiln-page-header__copy">
                <h1 class="kiln-title">Mobile Adaptation Kitchen Sink</h1>
                <p class="kiln-subtitle">Long endpoint https://api.example.com/v2/webhooks/orders/fulfillment-notifications/verylongtoken1234567890</p>
              </div>
              <div class="kiln-page-actions">
                <div class="kiln-btn-group kiln-btn-group--attached">
                  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm is-active">Daily</button>
                  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Weekly</button>
                  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Monthly</button>
                  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Quarterly</button>
                  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Annual</button>
                </div>
                <button type="button" class="kiln-btn kiln-btn--primary" id="ks-open-modal" data-kiln-modal-open="ks-modal">Open Modal</button>
              </div>
            </header>
          </section>

          <!-- Notice -->
          <div class="kiln-notice kiln-notice--warning" id="ks-notice">
            <svg class="kiln-icon kiln-notice__icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#triangle-alert"></use></svg>
            <div class="kiln-notice__content">
              <p class="kiln-notice__title">Webhook endpoint requires TLS 1.3 verification</p>
              <p class="kiln-notice__desc">Update <code>https://hooks.loomaliving.example/v2/events/signed-callback-endpoint</code> before Jan 15.</p>
            </div>
            <div class="kiln-notice__actions">
              <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Verify Now</button>
            </div>
            <button type="button" class="kiln-notice__dismiss" aria-label="Dismiss"><svg class="kiln-icon kiln-icon--sm"><use href="/dist/icons/kiln-ui.svg#x"></use></svg></button>
          </div>

          <!-- Stat Grid with long footer links -->
          <section class="kiln-stat-grid" id="ks-stat-grid">
            <div class="kiln-stat">
              <div class="kiln-stat__head"><span class="kiln-stat__label">Gross Revenue</span></div>
              <div class="kiln-stat__value kiln-num">$128,450.00</div>
              <div class="kiln-stat__foot"><a href="#ledger">View complete revenue breakdown →</a></div>
            </div>
            <div class="kiln-stat">
              <div class="kiln-stat__head"><span class="kiln-stat__label">Pending Refunds</span></div>
              <div class="kiln-stat__value kiln-num">14</div>
              <div class="kiln-stat__foot"><a href="#refunds">Test code in manual order →</a></div>
            </div>
            <div class="kiln-stat">
              <div class="kiln-stat__head"><span class="kiln-stat__label">Conversion</span></div>
              <div class="kiln-stat__value kiln-num">4.82%</div>
              <div class="kiln-stat__foot"><span class="kiln-stat__delta is-up">+1.2%</span><span>vs last 30d</span></div>
            </div>
            <div class="kiln-stat">
              <div class="kiln-stat__head"><span class="kiln-stat__label">Active SKUs</span></div>
              <div class="kiln-stat__value kiln-num">1,284</div>
              <div class="kiln-stat__foot"><span class="kiln-hint">Across 6 warehouses</span></div>
            </div>
          </section>

          <!-- Vertical Pills Tabs -->
          <div class="kiln-tabs kiln-tabs--vertical kiln-tabs--pills" data-kiln-tabs id="ks-vtabs">
            <div class="kiln-tabs__list" role="tablist" aria-label="Settings sections">
              <button type="button" class="kiln-tabs__tab is-active" role="tab" aria-selected="true" data-kiln-tab="general">General Store</button>
              <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="payments">Payments &amp; Tax</button>
              <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="shipping">Shipping Rules</button>
              <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="webhooks">Webhooks &amp; API</button>
            </div>
            <div class="kiln-tabs__panels">
              <div class="kiln-tabs__panel kiln-stack" role="tabpanel" data-kiln-panel="general">
                <section class="kiln-card">
                  <header class="kiln-card__head">
                    <div>
                      <h2 class="kiln-card__title">Forms, OTP, Segmented, Setting Rows &amp; Inputs</h2>
                      <p class="kiln-card__desc">Stress test every form primitive at 320px.</p>
                    </div>
                    <div class="kiln-card__actions kiln-card__actions--nowrap">
                      <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" id="ks-open-drawer" data-kiln-drawer-open="ks-drawer">Open Drawer</button>
                      <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" id="ks-open-full-modal" data-kiln-modal-open="ks-modal-full">Full Modal</button>
                    </div>
                  </header>
                  <form class="kiln-card__body kiln-field-group" id="ks-dirty-form" data-kiln-unsaved-guard>
                    <div class="kiln-form-row">
                      <label class="kiln-field">
                        <span class="kiln-label">Store Name</span>
                        <input class="kiln-input" id="ks-store-name" name="storeName" value="Looma Living">
                      </label>
                      <label class="kiln-field">
                        <span class="kiln-label">Region (Listbox)</span>
                        <select class="kiln-select" id="ks-listbox" data-kiln-listbox>
                          <option value="us">United States (USD)</option>
                          <option value="eu">European Union — VAT Registered Storefront (EUR)</option>
                          <option value="jp">Japan (JPY)</option>
                        </select>
                      </label>
                    </div>

                    <div class="kiln-form-row kiln-form-row--inline-action">
                      <label class="kiln-field">
                        <span class="kiln-label">Webhook Endpoint</span>
                        <input class="kiln-input" type="url" value="https://api.example.com/webhooks/orders">
                      </label>
                      <button type="button" class="kiln-btn kiln-btn--secondary">Send Test Event</button>
                    </div>

                    <label class="kiln-field">
                      <span class="kiln-label">Custom Domain Group</span>
                      <div class="kiln-input-group" id="ks-input-group">
                        <span class="kiln-input-group__addon">https://shop.example.com/</span>
                        <input class="kiln-input" value="summer-sale-2026" aria-label="Slug">
                        <button type="button" class="kiln-btn kiln-btn--secondary">Check Slug</button>
                      </div>
                    </label>

                    <div class="kiln-field">
                      <span class="kiln-label">6-Digit OTP with Separator</span>
                      <div class="kiln-otp" data-kiln-otp id="ks-otp">
                        <input type="hidden" data-kiln-otp-value value="">
                        <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 1">
                        <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 2">
                        <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 3">
                        <span class="kiln-otp__sep" aria-hidden="true"></span>
                        <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 4">
                        <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 5">
                        <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 6">
                      </div>
                    </div>

                    <div class="kiln-field">
                      <span class="kiln-label">Segmented Control (5 items)</span>
                      <div class="kiln-segmented" data-kiln-segmented id="ks-segmented" role="group" aria-label="Range">
                        <button type="button" class="kiln-segmented__item is-active" aria-pressed="true" data-value="7d">7 Days</button>
                        <button type="button" class="kiln-segmented__item" aria-pressed="false" data-value="30d">30 Days</button>
                        <button type="button" class="kiln-segmented__item" aria-pressed="false" data-value="90d">90 Days</button>
                        <button type="button" class="kiln-segmented__item" aria-pressed="false" data-value="ytd">Year to Date</button>
                        <button type="button" class="kiln-segmented__item" aria-pressed="false" data-value="custom">Custom Range</button>
                      </div>
                    </div>

                    <label class="kiln-field">
                      <span class="kiln-label">Searchable Combobox</span>
                      <select class="kiln-select" id="ks-combobox" data-kiln-combobox multiple>
                        <option value="express" selected>Express International Shipping</option>
                        <option value="standard">Standard Ground</option>
                        <option value="pickup">In-Store Pickup</option>
                      </select>
                    </label>

                    <div class="kiln-field">
                      <span class="kiln-label">Secret &amp; Copyable</span>
                      <div class="kiln-secret has-toggle" data-kiln-secret>
                        <input class="kiln-input kiln-input--mono" type="password" value="kiln_demo_secret_token_9876543210abcdef" aria-label="API Secret">
                        <button type="button" class="kiln-secret__toggle" data-kiln-secret-toggle aria-label="Show secret">
                          <svg class="kiln-icon kiln-icon--sm"><use href="/dist/icons/kiln-ui.svg#eye"></use></svg>
                        </button>
                      </div>
                      <div class="kiln-copyable">
                        <code class="kiln-copyable__value">https://hooks.loomaliving.example/v2/events/endpoint_9876543210abcdef123456</code>
                        <button type="button" class="kiln-copyable__btn" data-kiln-copy="endpoint" aria-label="Copy"><svg class="kiln-icon kiln-icon--sm"><use href="/dist/icons/kiln-ui.svg#copy"></use></svg></button>
                      </div>
                    </div>

                    <div class="kiln-setting-row" id="ks-setting-row-btn">
                      <div class="kiln-setting-row__copy">
                        <span class="kiln-setting-row__title">Storefront availability</span>
                        <span class="kiln-hint">Switch to maintenance mode during migrations.</span>
                      </div>
                      <a class="kiln-btn kiln-btn--secondary kiln-btn--sm" href="#maint">Manage maintenance</a>
                    </div>

                    <div class="kiln-setting-row" id="ks-setting-row-switch">
                      <div class="kiln-setting-row__copy">
                        <span class="kiln-setting-row__title">Automatic fulfillment notifications</span>
                        <span class="kiln-hint">Send SMS and email when tracking updates.</span>
                      </div>
                      <input type="checkbox" class="kiln-switch" checked aria-label="Automatic fulfillment">
                    </div>

                    <!-- Media Picker Cover (has-media) -->
                    <div class="kiln-media-picker kiln-media-picker--cover has-media" id="ks-media-cover">
                      <div class="kiln-media-picker__thumb"><img src="${DATA_IMG}" alt="Cover"></div>
                      <div class="kiln-media-picker__meta">
                        <span class="kiln-media-picker__name">autumn-collection-hero-banner-2026.jpg</span>
                        <span class="kiln-media-picker__hint">1920 × 1080 · 412 KB</span>
                      </div>
                      <div class="kiln-media-picker__actions">
                        <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Replace</button>
                        <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm">Remove</button>
                      </div>
                    </div>

                    <!-- Gallery Hero Grid -->
                    <div class="kiln-gallery-grid kiln-gallery-grid--hero" id="ks-gallery-hero">
                      <div class="kiln-gallery-tile"><img src="${DATA_IMG}" alt="1"><span class="kiln-gallery-tile__badge">Cover</span><button type="button" class="kiln-gallery-tile__del" aria-label="Delete">×</button></div>
                      <div class="kiln-gallery-tile"><img src="${DATA_IMG}" alt="2"><button type="button" class="kiln-gallery-tile__del" aria-label="Delete">×</button><button type="button" class="kiln-gallery-tile__action">Set main</button></div>
                      <div class="kiln-gallery-tile"><img src="${DATA_IMG}" alt="3"><button type="button" class="kiln-gallery-tile__del" aria-label="Delete">×</button><button type="button" class="kiln-gallery-tile__action">Set main</button></div>
                      <div class="kiln-gallery-tile"><img src="${DATA_IMG}" alt="4"><button type="button" class="kiln-gallery-tile__del" aria-label="Delete">×</button><button type="button" class="kiln-gallery-tile__action">Set main</button></div>
                    </div>

                    <!-- Base Repeater (no 2col/3col modifier) -->
                    <div class="kiln-repeater" data-kiln-repeater id="ks-repeater">
                      <div class="kiln-repeater__list" data-kiln-repeater-list>
                        <div class="kiln-repeater__row">
                          <input class="kiln-input" value="North America" aria-label="Zone">
                          <input class="kiln-input" value="$12.00 flat rate" aria-label="Rate">
                          <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-btn--sm" aria-label="Remove"><svg class="kiln-icon kiln-icon--sm"><use href="/dist/icons/kiln-ui.svg#trash-2"></use></svg></button>
                        </div>
                      </div>
                      <template data-kiln-repeater-template>
                        <div class="kiln-repeater__row">
                          <input class="kiln-input" aria-label="Zone">
                          <input class="kiln-input" aria-label="Rate">
                          <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-btn--sm" aria-label="Remove"><svg class="kiln-icon kiln-icon--sm"><use href="/dist/icons/kiln-ui.svg#trash-2"></use></svg></button>
                        </div>
                      </template>
                    </div>

                    <div class="kiln-save-bar" data-kiln-save-bar id="ks-save-bar" hidden>
                      <span class="kiln-save-bar__info"><span class="kiln-save-bar__dot"></span><span>You have unsaved changes</span></span>
                      <div class="kiln-save-bar__actions">
                        <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-save-discard>Discard</button>
                        <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--sm">Save Changes</button>
                      </div>
                    </div>
                  </form>
                </section>
              </div>
              <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="payments" hidden><p>Payments</p></div>
              <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="shipping" hidden><p>Shipping</p></div>
              <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="webhooks" hidden><p>Webhooks</p></div>
            </div>
          </div>

          <!-- Stepper (5-step horizontal -> stacks on mobile) -->
          <section class="kiln-card">
            <div class="kiln-card__body kiln-stack">
              <ol class="kiln-stepper" id="ks-stepper">
                <li class="kiln-stepper__step is-done"><span class="kiln-stepper__badge">1</span><div class="kiln-stepper__body"><span class="kiln-stepper__label">Order Placed</span></div></li>
                <li class="kiln-stepper__step is-done"><span class="kiln-stepper__badge">2</span><div class="kiln-stepper__body"><span class="kiln-stepper__label">Payment Verified</span></div></li>
                <li class="kiln-stepper__step is-active"><span class="kiln-stepper__badge">3</span><div class="kiln-stepper__body"><span class="kiln-stepper__label">Warehouse Packing</span></div></li>
                <li class="kiln-stepper__step"><span class="kiln-stepper__badge">4</span><div class="kiln-stepper__body"><span class="kiln-stepper__label">Carrier Dispatched</span></div></li>
                <li class="kiln-stepper__step"><span class="kiln-stepper__badge">5</span><div class="kiln-stepper__body"><span class="kiln-stepper__label">Delivered</span></div></li>
              </ol>

              <!-- Right-edge floating triggers -->
              <div class="kiln-cluster kiln-cluster--between">
                <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" id="ks-lightbox-btn">Open Lightbox</button>
                <div class="kiln-cluster">
                  <div class="kiln-dropdown" data-kiln-dropdown>
                    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" id="ks-dd-btn" data-kiln-dropdown-trigger aria-expanded="false">Menu</button>
                    <div class="kiln-dropdown__menu" id="ks-dd-menu" data-kiln-dropdown-menu hidden>
                      <button type="button" class="kiln-dropdown__item">Duplicate entire product catalog entry</button>
                      <button type="button" class="kiln-dropdown__item kiln-dropdown__item--danger">Archive selected record</button>
                    </div>
                  </div>
                  <div class="kiln-popover" data-kiln-popover>
                    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" id="ks-pop-btn" data-kiln-popover-trigger>Info</button>
                    <div class="kiln-popover__panel" id="ks-pop-panel" data-kiln-popover-panel hidden>
                      <p class="kiln-popover__title">Right-edge Popover</p>
                      <p class="kiln-popover__desc">Verifies clamping inside narrow 320px and 360px screens with long text https://example.com/verylongpathsegment123456.</p>
                    </div>
                  </div>
                  <button type="button" class="kiln-btn kiln-btn--danger kiln-btn--sm" id="ks-popconfirm-btn" data-kiln-popconfirm="Delete this record permanently?" data-kiln-popconfirm-danger>Delete</button>
                </div>
              </div>
            </div>
          </section>

          <!-- Compare Table (sticky first column) -->
          <section class="kiln-card" data-kiln-table="compare" id="ks-compare-card">
            <div class="kiln-table-wrap">
              <table class="kiln-table" aria-label="VIP comparison">
                <thead>
                  <tr>
                    <th scope="col">Benefit Dimension &amp; Policy</th>
                    <th scope="col">Member</th>
                    <th scope="col">Silver VIP</th>
                    <th scope="col">Gold VIP</th>
                    <th scope="col">Black VIP</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Cumulative Annual Spend Threshold</th>
                    <td>$0</td>
                    <td>$500</td>
                    <td>$2,000</td>
                    <td>$10,000</td>
                  </tr>
                  <tr>
                    <th scope="row">Priority Express Fulfillment</th>
                    <td>Standard</td>
                    <td>48h</td>
                    <td>24h</td>
                    <td>Same-day</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Adaptive Table + Long Pagination -->
          <section class="kiln-card" data-kiln-table="adaptive">
            <div class="kiln-table-wrap">
              <table class="kiln-table" aria-label="Orders">
                <thead>
                  <tr>
                    <th scope="col" class="is-check"><input type="checkbox" class="kiln-checkbox" aria-label="Select all"><span class="kiln-table__select-label">Select all</span></th>
                    <th scope="col">SKU &amp; Item</th>
                    <th scope="col">Status</th>
                    <th scope="col" class="is-numeric">Amount</th>
                    <th scope="col" class="is-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="is-check"><input type="checkbox" class="kiln-checkbox" aria-label="Row 1"></td>
                    <td class="kiln-table__primary"><span class="kiln-table__cell-main">SKU-LOOMA-CERAMIC-2026-SUPERLONGIDENTIFIER999</span><span class="kiln-table__cell-sub">Hand-glazed ceramic pitcher</span></td>
                    <td class="kiln-table__status"><span class="kiln-badge kiln-badge--success">In Stock</span></td>
                    <td class="is-numeric kiln-table__value">$148.00</td>
                    <td class="is-actions"><div class="kiln-table__row-actions"><button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm">Edit</button><button type="button" class="kiln-btn kiln-btn--danger-ghost kiln-btn--sm">Remove</button></div></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="kiln-table-foot">
              <span>Showing 1–20 of 400</span>
              <nav class="kiln-pagination" id="ks-pagination" aria-label="Pagination">
                <button type="button" class="kiln-pagination__page" disabled>Prev</button>
                <button type="button" class="kiln-pagination__page is-active" aria-current="page">1</button>
                <button type="button" class="kiln-pagination__page">2</button>
                <button type="button" class="kiln-pagination__page">3</button>
                <button type="button" class="kiln-pagination__page">4</button>
                <button type="button" class="kiln-pagination__page">5</button>
                <span class="kiln-pagination__ellipsis">…</span>
                <button type="button" class="kiln-pagination__page">20</button>
                <button type="button" class="kiln-pagination__page">Next</button>
              </nav>
            </div>
          </section>

          <!-- Diff, Log, Code, SERP, Phone -->
          <div class="kiln-diff" id="ks-diff">
            <div class="kiln-diff__pane kiln-diff__pane--removed"><div class="kiln-diff__head"><span>Before</span></div><div class="kiln-diff__body">shipping_rate = 15.00</div></div>
            <div class="kiln-diff__pane kiln-diff__pane--added"><div class="kiln-diff__head"><span>After</span></div><div class="kiln-diff__body">shipping_rate = 12.00</div></div>
          </div>

          <div class="kiln-log" id="ks-log">
            <div class="kiln-log__head"><span>Sync Worker Log</span><span>Live</span></div>
            <div class="kiln-log__body">
              <div class="kiln-log__row kiln-log__row--warning">
                <span class="kiln-log__time">2026-12-31 14:22:08</span>
                <span class="kiln-log__level">WARN</span>
                <span class="kiln-log__msg">Retrying webhook delivery to https://hooks.loomaliving.example/orders/987654321</span>
              </div>
            </div>
          </div>

          <div class="kiln-serp kiln-serp--card">
            <div class="kiln-serp__thumb"><img src="${DATA_IMG}" alt="SERP"></div>
            <div class="kiln-serp__content">
              <span class="kiln-serp__url">https://loomaliving.example/products/ceramic-pitcher</span>
              <h3 class="kiln-serp__title">Hand-Glazed Ceramic Pitcher — Looma Living</h3>
              <p class="kiln-serp__desc">Wheel-thrown stoneware pitcher with matte mineral glaze.</p>
            </div>
          </div>

          <div class="kiln-entry kiln-entry--split" style="min-height: 0;" id="ks-entry-split">
            <div class="kiln-entry__window">
              <div class="kiln-entry__main">
                <div class="kiln-entry__body">
                  <h2 class="kiln-title">Sign in</h2>
                  <p class="kiln-subtitle">Access Looma Living console.</p>
                </div>
                <footer class="kiln-entry__foot" id="ks-entry-foot"><span>Need help?</span><a href="#support">Contact IT</a></footer>
              </div>
              <div class="kiln-entry__aside"><div class="kiln-entry__art"></div></div>
            </div>
          </div>
        </main>
      </div>
    </div>

    <!-- Overlays -->
    <div class="kiln-modal" id="ks-modal" data-kiln-modal aria-hidden="true" inert>
      <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="ks-modal-title">
        <header class="kiln-modal__head">
          <div><h2 class="kiln-modal__title" id="ks-modal-title">Edit Product Configuration With VeryLongUnbrokenTokenIdentifier_2026</h2></div>
          <button type="button" class="kiln-modal__close" data-kiln-modal-close aria-label="Close"><svg class="kiln-icon"><use href="/dist/icons/kiln-ui.svg#x"></use></svg></button>
        </header>
        <div class="kiln-modal__body"><p>Modal content inside mobile dialog.</p></div>
        <footer class="kiln-modal__foot">
          <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close>Cancel</button>
          <button type="button" class="kiln-btn kiln-btn--primary" data-kiln-modal-close>Save Changes</button>
        </footer>
      </div>
    </div>

    <div class="kiln-modal kiln-modal--full" id="ks-modal-full" data-kiln-modal aria-hidden="true" inert>
      <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-label="Fullscreen Modal">
        <header class="kiln-modal__head">
          <h2 class="kiln-modal__title">Fullscreen Editor</h2>
          <button type="button" class="kiln-modal__close" data-kiln-modal-close aria-label="Close"><svg class="kiln-icon"><use href="/dist/icons/kiln-ui.svg#x"></use></svg></button>
        </header>
        <div class="kiln-modal__body"><p>Full viewport dialog.</p></div>
        <footer class="kiln-modal__foot"><button type="button" class="kiln-btn kiln-btn--primary" data-kiln-modal-close>Done</button></footer>
      </div>
    </div>

    <div class="kiln-drawer" id="ks-drawer" data-kiln-drawer aria-hidden="true" inert>
      <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-label="Order Drawer">
        <header class="kiln-drawer__head">
          <div><h2 class="kiln-drawer__title">Order #ORD-2026-9988</h2><p class="kiln-drawer__desc">Fulfillment summary</p></div>
          <button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="Close"><svg class="kiln-icon"><use href="/dist/icons/kiln-ui.svg#x"></use></svg></button>
        </header>
        <div class="kiln-drawer__body">
          <section class="kiln-section"><p>Section 1</p></section>
          <section class="kiln-section"><p>Section 2</p></section>
        </div>
        <footer class="kiln-drawer__foot">
          <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>Close</button>
          <button type="button" class="kiln-btn kiln-btn--primary" data-kiln-drawer-close>Ship Parcel</button>
        </footer>
      </div>
    </div>

    <div class="kiln-command" id="ks-cmd" data-kiln-command="default" aria-hidden="true" hidden>
      <div class="kiln-command__panel">
        <div class="kiln-command__head">
          <input class="kiln-command__input" type="search" data-kiln-command-input placeholder="Jump to page or action…" aria-label="Command search">
          <kbd>ESC</kbd>
        </div>
        <div class="kiln-command__list">
          <button type="button" class="kiln-command__item" data-value="orders"><span>Orders &amp; Fulfillment</span><span class="kiln-command__item-meta">Page</span></button>
          <button type="button" class="kiln-command__item" data-value="settings"><span>Store Settings</span><span class="kiln-command__item-meta">Page</span></button>
        </div>
        <div class="kiln-command__foot"><span>Use arrows to navigate</span><kbd>↵</kbd></div>
      </div>
    </div>
  </div>
  <script src="/dist/js/kiln-ui.min.js"></script>
  <script>
    KilnUI.configure({ spriteUrl: '/dist/icons/kiln-ui.svg' });
    document.getElementById('ks-lightbox-btn').addEventListener('click', () => {
      KilnUI.lightbox.open([
        { src: ${JSON.stringify(DATA_IMG)}, caption: 'Hero product studio shot with very long descriptive filename 2026' },
        { src: ${JSON.stringify(DATA_IMG)}, caption: 'Detail texture view' },
      ], 0);
    });
  </script>
</body>
</html>`,

  '/__smoke__/mobile-wp-compat.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Kiln UI WP Mobile Compat</title>
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
  <link rel="stylesheet" href="/dist/css/kiln-ui-wp.min.css">
  <style>
    /* Simulate real WordPress core admin mobile chrome */
    body.wp-admin { margin: 0; padding-top: 32px; background: #f0f0f1; }
    #wpadminbar { position: fixed; top: 0; left: 0; right: 0; height: 32px; background: #1d2327; color: #fff; z-index: 99999; }
    #wpcontent { padding-left: 20px; }
    .wrap { margin: 10px 20px 0 2px; }
    @media (max-width: 782px) {
      body.wp-admin { padding-top: 46px; }
      #wpadminbar { height: 46px; }
      #wpcontent { padding-left: 10px; }
      .wrap { margin: 10px 12px 0 2px; }
    }
    @media (max-width: 600px) {
      body.wp-admin { padding-top: 0; }
      #wpadminbar { position: absolute; height: 46px; }
      #wpcontent { padding-top: 46px; }
    }
  </style>
  <script src="/dist/js/kiln-ui-wp.min.js"></script>
</head>
<body class="wp-admin wp-core-ui">
  <div id="wpadminbar">WP Admin Bar</div>
  <div id="wpwrap">
    <div id="wpcontent">
      <div id="wpbody">
        <div id="wpbody-content">
          <div class="wrap kiln-admin" id="wp-kiln-root">
            <div class="kiln-shell kiln-stack">
              <header class="kiln-page-header">
                <div class="kiln-page-header__copy">
                  <h1 class="kiln-title">WP Mobile Settings</h1>
                </div>
                <div class="kiln-page-actions">
                  <button type="button" class="kiln-btn kiln-btn--primary" id="wp-primary-btn">Save Settings</button>
                </div>
              </header>
              <section class="kiln-card">
                <div class="kiln-card__body kiln-field-group">
                  <label class="kiln-field">
                    <span class="kiln-label">Site Title</span>
                    <input class="kiln-input" id="wp-input" value="Looma WP Store">
                  </label>
                  <label class="kiln-field">
                    <span class="kiln-label">Currency</span>
                    <select class="kiln-select" id="wp-select">
                      <option value="usd">USD ($)</option>
                      <option value="eur">EUR (€)</option>
                    </select>
                  </label>
                  <div class="kiln-field">
                    <span class="kiln-label">2FA Verification</span>
                    <div class="kiln-otp" data-kiln-otp id="wp-otp">
                      <input type="hidden" data-kiln-otp-value value="">
                      <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 1">
                      <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 2">
                      <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 3">
                      <span class="kiln-otp__sep" aria-hidden="true"></span>
                      <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 4">
                      <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 5">
                      <input class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 6">
                    </div>
                  </div>
                </div>
              </section>
              <section class="kiln-card">
                <div class="kiln-card__body">
                  <div class="kiln-admin kiln-admin--embedded kiln-admin--metabox" id="wp-metabox">
                    <p>Embedded WP Metabox content with <code>very_long_meta_key_identifier_for_narrow_sidebar_testing_2026</code></p>
                  </div>
                </div>
              </section>
              <div style="height: 900px;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <script src="/dist/js/kiln-ui.min.js"></script>
  <script>KilnUI.configure({ spriteUrl: '/dist/icons/kiln-ui.svg' });</script>
</body>
</html>`,
};

function findChromeBinary() {
  const envBin = process.env.CHROME_BIN;
  if (envBin && fs.existsSync(envBin)) return envBin;
  for (const bin of [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ]) {
    if (fs.existsSync(bin)) return bin;
  }
  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) {
    const res = spawnSync('which', [name], { encoding: 'utf8' });
    if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);
      if (Object.hasOwn(VIRTUAL_PAGES, pathname)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(VIRTUAL_PAGES[pathname]);
        return;
      }
      const relPath = pathname === '/' ? '/index.html' : pathname;
      const safePath = path.normalize(path.join(rootDir, relPath));
      if (!safePath.startsWith(rootDir)) { res.writeHead(403); res.end('Forbidden'); return; }
      let target = safePath;
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) { res.writeHead(404); res.end('Not Found'); return; }
      res.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(target).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function launchChrome(chromeBin, userDataDir) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--remote-debugging-port=0',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-background-networking',
      ...(process.env.CI || process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ];
    const proc = spawn(chromeBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) { settled = true; proc.kill('SIGKILL'); reject(new Error(`Chrome startup timeout\n${stderr}`)); }
    }, 15000);
    proc.on('error', (err) => { if (!settled) { settled = true; clearTimeout(timer); reject(err); } });
    proc.on('exit', (code, sig) => { if (!settled) { settled = true; clearTimeout(timer); reject(new Error(`Chrome exit ${code}/${sig}\n${stderr}`)); } });
    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', (chunk) => {
      stderr += chunk;
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m && !settled) { settled = true; clearTimeout(timer); resolve({ proc, port: new URL(m[1]).port }); }
    });
  });
}

async function getPageWsUrl(debugPort) {
  for (let i = 0; i < 30; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('Could not obtain Chrome page WebSocket URL');
}

class CdpClient {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.nextId = 1; this.pending = new Map(); this.listeners = new Map(); }
  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve(), { once: true });
      ws.addEventListener('error', (e) => reject(e?.error || new Error('CDP WS error')), { once: true });
      ws.addEventListener('message', (event) => {
        const msg = JSON.parse(String(event.data));
        if (msg.id && this.pending.has(msg.id)) {
          const entry = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          msg.error ? entry.reject(new Error(msg.error.message)) : entry.resolve(msg.result);
        } else if (msg.method && this.listeners.has(msg.method)) {
          for (const fn of [...this.listeners.get(msg.method)]) fn(msg.params);
        }
      });
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
    return () => this.listeners.get(method)?.delete(fn);
  }
  send(method, params = {}, timeoutMs = 15000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result?.value;
  }
  close() { try { this.ws?.close(); } catch {} }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function waitForLoad(cdp, url) {
  let done;
  const loaded = new Promise((r) => { done = r; });
  const off = cdp.on('Page.loadEventFired', done);
  await cdp.send('Page.navigate', { url });
  await Promise.race([loaded, new Promise((_, rej) => setTimeout(() => rej(new Error(`Load timeout: ${url}`)), 15000))]);
  off();
  await cdp.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

async function setViewport(cdp, width, height, mobile = true) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await cdp.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

async function waitFrames(cdp, ms = 60) {
  await cdp.eval(`new Promise(r => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), ${ms}))`);
}

async function run() {
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    const msg = '[smoke-mobile] No local Chrome/Chromium binary found (set CHROME_BIN to override).';
    if (strictMode) { console.error(msg); process.exit(1); }
    console.log(`${msg} Skipping.`);
    return;
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-mobile-smoke-'));
  let server = null;
  let chromeProc = null;
  let cdp = null;
  let totalChecks = 0;

  try {
    const srv = await startStaticServer();
    server = srv.server;
    const { baseUrl } = srv;

    const launched = await launchChrome(chromeBin, userDataDir);
    chromeProc = launched.proc;
    cdp = new CdpClient(await getPageWsUrl(launched.port));
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    let pageErrors = [];
    let failedReqs = [];
    const resetCollectors = () => { pageErrors = []; failedReqs = []; };
    cdp.on('Runtime.exceptionThrown', (p) => pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Exception'));
    cdp.on('Network.responseReceived', (p) => {
      const u = p.response?.url || '';
      const s = p.response?.status || 0;
      if (s >= 400 && u.startsWith(baseUrl) && !u.endsWith('/favicon.ico')) failedReqs.push(`${s} ${u}`);
    });

    const MOBILE_WIDTHS = [
      { w: 320, h: 640, mobile: true },
      { w: 360, h: 740, mobile: true },
      { w: 390, h: 844, mobile: true },
      { w: 768, h: 1024, mobile: false },
    ];

    // 1. index.html across 320 / 360 / 390 / 768
    for (const vp of MOBILE_WIDTHS) {
      resetCollectors();
      await setViewport(cdp, vp.w, vp.h, vp.mobile);
      await waitForLoad(cdp, `${baseUrl}/index.html`);
      const m = await cdp.eval(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`);
      assert(pageErrors.length === 0, `index.html @ ${vp.w}px errors: ${pageErrors.join(' | ')}`);
      assert(failedReqs.length === 0, `index.html @ ${vp.w}px failed reqs: ${failedReqs.join(' | ')}`);
      assert(m.sw <= m.cw + 1, `index.html @ ${vp.w}px overflow: ${m.sw} > ${m.cw}`);
      totalChecks += 1;
    }
    console.log('  PASS /index.html (320 / 360 / 390 / 768px)');

    // 2. docs.html across key responsive sections at 320 / 360 / 390 / 768
    const docSections = ['overview', 'layout', 'shell', 'page-header', 'workbench', 'tabs', 'stepper', 'pagination', 'input', 'date-range', 'otp', 'segmented', 'media', 'repeater', 'stat', 'table', 'tree', 'diff-log', 'notice', 'modal', 'drawer', 'command'];
    resetCollectors();
    await setViewport(cdp, 320, 640, true);
    await waitForLoad(cdp, `${baseUrl}/docs.html`);
    for (const vp of MOBILE_WIDTHS) {
      await setViewport(cdp, vp.w, vp.h, vp.mobile);
      for (const slug of docSections) {
        await cdp.eval(`location.hash = '#' + ${JSON.stringify(slug)}`);
        await waitFrames(cdp, 30);
        const m = await cdp.eval(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`);
        assert(m.sw <= m.cw + 1, `docs.html#${slug} @ ${vp.w}px overflow: ${m.sw} > ${m.cw}`);
        totalChecks += 1;
      }
    }
    assert(pageErrors.length === 0, `docs.html mobile JS errors: ${pageErrors.join(' | ')}`);
    assert(failedReqs.length === 0, `docs.html mobile failed reqs: ${failedReqs.join(' | ')}`);
    console.log(`  PASS /docs.html (${docSections.length} sections × 4 viewports = ${docSections.length * 4} checks)`);

    // 3. All 12 docs/templates/*.html across 320 / 360 / 390 / 768 (+ WP shell check on 4 templates)
    const templates = fs.readdirSync(path.join(rootDir, 'docs/templates')).filter((f) => f.endsWith('.html')).sort();
    const wpCheckTemplates = new Set(['dashboard.html', 'settings-page.html', 'compare.html', 'products.html']);
    for (const tpl of templates) {
      for (const vp of MOBILE_WIDTHS) {
        resetCollectors();
        await setViewport(cdp, vp.w, vp.h, vp.mobile);
        await waitForLoad(cdp, `${baseUrl}/docs/templates/${tpl}`);
        await waitFrames(cdp, 40);
        const m = await cdp.eval(`(() => {
          const sw = document.documentElement.scrollWidth;
          const cw = document.documentElement.clientWidth;
          // Ensure no stat card or setting-row overflows horizontally on mobile
          const badStats = [...document.querySelectorAll('.kiln-stat')].filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2).length;
          return { sw, cw, badStats };
        })()`);
        assert(pageErrors.length === 0, `${tpl} @ ${vp.w}px JS errors: ${pageErrors.join(' | ')}`);
        assert(failedReqs.length === 0, `${tpl} @ ${vp.w}px failed reqs: ${failedReqs.join(' | ')}`);
        assert(m.sw <= m.cw + 1, `${tpl} @ ${vp.w}px overflow: ${m.sw} > ${m.cw}`);
        assert(m.badStats === 0, `${tpl} @ ${vp.w}px had ${m.badStats} overflowing .kiln-stat card(s)`);
        totalChecks += 1;

        if (wpCheckTemplates.has(tpl) && vp.w === 360) {
          const wpRes = await cdp.eval(`(() => {
            document.querySelector('button[data-host-mode="wp"]')?.click();
            return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
          })()`);
          assert(wpRes.sw <= wpRes.cw + 1, `${tpl} WP shell @ 360px overflow: ${wpRes.sw} > ${wpRes.cw}`);
          await cdp.eval(`document.querySelector('button[data-host-mode="modern"]')?.click()`);
          totalChecks += 1;
        }
      }
      console.log(`  PASS /docs/templates/${tpl} (320 / 360 / 390 / 768px${wpCheckTemplates.has(tpl) ? ' + WP 360px' : ''})`);
    }

    // 4. Comprehensive Mobile Kitchen Sink at 320px, 360px, 390px, 768px
    for (const vp of MOBILE_WIDTHS) {
      resetCollectors();
      await setViewport(cdp, vp.w, vp.h, vp.mobile);
      await waitForLoad(cdp, `${baseUrl}/__smoke__/mobile-kitchen-sink.html`);
      await waitFrames(cdp, 60);

      const layout = await cdp.eval(`(() => {
        const vw = document.documentElement.clientWidth;
        const sw = document.documentElement.scrollWidth;
        const vtabList = document.querySelector('#ks-vtabs > .kiln-tabs__list');
        const vtabDir = getComputedStyle(vtabList).flexDirection;
        const otp = document.getElementById('ks-otp');
        const otpCells = [...otp.querySelectorAll('.kiln-otp__cell')];
        const otpRight = Math.max(...otpCells.map((c) => c.getBoundingClientRect().right));
        const otpBoxRight = otp.parentElement.getBoundingClientRect().right;
        const seg = document.getElementById('ks-segmented');
        const segRect = seg.getBoundingClientRect();
        const segParentRect = seg.parentElement.getBoundingClientRect();
        const compareFirst = document.querySelector('#ks-compare-card .kiln-table thead th:first-child');
        const compareFirstW = Math.round(compareFirst.getBoundingClientRect().width);
        const diffCols = getComputedStyle(document.getElementById('ks-diff')).gridTemplateColumns.trim().split(/\\s+/).length;
        const stepperDir = getComputedStyle(document.getElementById('ks-stepper')).flexDirection;
        const galleryCols = getComputedStyle(document.getElementById('ks-gallery-hero')).gridTemplateColumns.trim().split(/\\s+/).length;
        const repeaterCols = getComputedStyle(document.querySelector('#ks-repeater .kiln-repeater__row')).gridTemplateColumns.trim().split(/\\s+/).length;
        const settingCopyW = Math.round(document.querySelector('#ks-setting-row-btn .kiln-setting-row__copy').getBoundingClientRect().width);
        const entryWin = document.querySelector('#ks-entry-split .kiln-entry__window');
        const entryFoot = document.getElementById('ks-entry-foot');
        const entryClipped = entryFoot.getBoundingClientRect().right > entryWin.getBoundingClientRect().right + 2;
        const pag = document.getElementById('ks-pagination');
        const pagFits = pag.getBoundingClientRect().right <= pag.parentElement.getBoundingClientRect().right + 2;
        const statOverflow = [...document.querySelectorAll('#ks-stat-grid .kiln-stat')].some((el) => el.scrollWidth > el.clientWidth + 2);
        const logMsgW = Math.round(document.querySelector('#ks-log .kiln-log__msg').getBoundingClientRect().width);
        return {
          vw, sw, vtabDir, otpRight: Math.round(otpRight), otpBoxRight: Math.round(otpBoxRight),
          segOverflow: segRect.right > segParentRect.right + 2,
          compareFirstW, diffCols, stepperDir, galleryCols, repeaterCols,
          settingCopyW, entryClipped, pagFits, statOverflow, logMsgW,
        };
      })()`);

      assert(pageErrors.length === 0, `kitchen-sink @ ${vp.w}px JS errors: ${pageErrors.join(' | ')}`);
      assert(failedReqs.length === 0, `kitchen-sink @ ${vp.w}px failed reqs: ${failedReqs.join(' | ')}`);
      assert(layout.sw <= layout.vw + 1, `kitchen-sink @ ${vp.w}px doc overflow: ${layout.sw} > ${layout.vw}`);
      assert(layout.vtabDir === 'row', `kitchen-sink @ ${vp.w}px vertical tabs must collapse to row, got ${layout.vtabDir}`);
      assert(layout.otpRight <= layout.otpBoxRight + 2, `kitchen-sink @ ${vp.w}px OTP overflow: ${layout.otpRight} > ${layout.otpBoxRight}`);
      assert(!layout.segOverflow, `kitchen-sink @ ${vp.w}px segmented control overflowed parent`);
      assert(!layout.entryClipped, `kitchen-sink @ ${vp.w}px entry--split footer clipped`);
      assert(layout.pagFits, `kitchen-sink @ ${vp.w}px pagination overflowed footer`);
      assert(!layout.statOverflow, `kitchen-sink @ ${vp.w}px stat card overflowed`);

      if (vp.w <= 600) {
        assert(layout.compareFirstW <= Math.max(145, Math.ceil(vp.w * 0.48)), `kitchen-sink @ ${vp.w}px compare sticky col too wide: ${layout.compareFirstW}px`);
        assert(layout.diffCols === 1, `kitchen-sink @ ${vp.w}px diff must stack to 1 col, got ${layout.diffCols}`);
        assert(layout.stepperDir === 'column', `kitchen-sink @ ${vp.w}px stepper must stack vertically, got ${layout.stepperDir}`);
        assert(layout.galleryCols === 2, `kitchen-sink @ ${vp.w}px gallery--hero must be 2-col, got ${layout.galleryCols}`);
        assert(layout.repeaterCols === 1, `kitchen-sink @ ${vp.w}px base repeater must be 1-col, got ${layout.repeaterCols}`);
        assert(layout.settingCopyW >= 160, `kitchen-sink @ ${vp.w}px setting-row copy crushed to ${layout.settingCopyW}px`);
      }
      if (vp.w <= 480) {
        assert(layout.logMsgW >= vp.w - 90, `kitchen-sink @ ${vp.w}px log message crushed to ${layout.logMsgW}px`);
      }

      // Interactive overlay geometry checks on phone sizes (320px & 360px)
      if (vp.w === 320 || vp.w === 360) {
        const overlays = await cdp.eval(`(async () => {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const inBounds = (el) => {
            const r = el.getBoundingClientRect();
            return { ok: r.left >= -1 && r.right <= vw + 1 && r.top >= -1 && r.bottom <= vh + 1 && r.width > 0 && r.height > 0, l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
          };
          const wait = (ms = 40) => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), ms));

          // 1. Standard Modal
          KilnUI.modal.open('ks-modal');
          await wait(280);
          const modalRes = inBounds(document.querySelector('#ks-modal .kiln-modal__dialog'));
          KilnUI.modal.close();
          await wait(220);

          // 2. Fullscreen Modal
          KilnUI.modal.open('ks-modal-full');
          await wait(280);
          const fullModalRes = inBounds(document.querySelector('#ks-modal-full .kiln-modal__dialog'));
          KilnUI.modal.close();
          await wait(220);

          // 3. Drawer (must fill 100% width on <= 600px)
          KilnUI.drawer.open('ks-drawer');
          await wait(360);
          const drawerPanel = document.querySelector('#ks-drawer .kiln-drawer__panel');
          const drawerRes = inBounds(drawerPanel);
          const drawerFullW = Math.abs(drawerRes.w - vw) <= 1;
          KilnUI.drawer.close();
          await wait(240);

          // 4. Right-edge Dropdown
          const ddBtn = document.getElementById('ks-dd-btn');
          ddBtn.scrollIntoView({ block: 'center' });
          ddBtn.click();
          await wait(220);
          const ddMenu = document.querySelector('.kiln-portal #ks-dd-menu') || document.getElementById('ks-dd-menu');
          const ddRes = inBounds(ddMenu);
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(180);

          // 5. Right-edge Popover
          const popBtn = document.getElementById('ks-pop-btn');
          popBtn.click();
          await wait(220);
          const popPanel = document.querySelector('.kiln-portal #ks-pop-panel') || document.getElementById('ks-pop-panel');
          const popRes = inBounds(popPanel);
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(180);

          // 6. Popconfirm bottom sheet
          const pcBtn = document.getElementById('ks-popconfirm-btn');
          pcBtn.click();
          await wait(300);
          const pcEl = document.querySelector('.kiln-portal .kiln-popconfirm');
          const pcSheet = pcEl?.dataset.placement === 'sheet';
          const pcRes = pcEl ? inBounds(pcEl) : { ok: false };
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(220);

          // 7. Combobox search input font-size (must be 16px to prevent iOS auto-zoom) & menu bounds
          const cbTrigger = document.querySelector('#ks-combobox')?.closest('.kiln-combobox')?.querySelector('.kiln-combobox__trigger');
          cbTrigger.scrollIntoView({ block: 'center' });
          cbTrigger.click();
          await wait(220);
          const cbMenu = document.querySelector('.kiln-portal .kiln-combobox__menu.is-open') || document.querySelector('.kiln-portal .kiln-combobox__menu:not([hidden])');
          const cbRes = cbMenu ? inBounds(cbMenu) : { ok: false };
          const cbSearchFs = cbMenu ? parseFloat(getComputedStyle(cbMenu.querySelector('.kiln-combobox__search')).fontSize) : 0;
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(180);

          // 8. Command Palette
          KilnUI.command.open('ks-cmd');
          await wait(240);
          const cmdPanel = document.querySelector('.kiln-portal #ks-cmd .kiln-command__panel') || document.querySelector('#ks-cmd .kiln-command__panel');
          const cmdRes = inBounds(cmdPanel);
          const cmdFootHidden = getComputedStyle(document.querySelector('#ks-cmd .kiln-command__foot')).display === 'none';
          KilnUI.command.close();
          await wait(200);

          // 9. Lightbox
          document.getElementById('ks-lightbox-btn').click();
          await wait(220);
          const lbClose = document.querySelector('.kiln-portal .kiln-lightbox__close');
          const lbCloseR = lbClose.getBoundingClientRect();
          const lbBar = document.querySelector('.kiln-portal .kiln-lightbox__bar');
          const lbOk = lbCloseR.width >= 44 && lbCloseR.height >= 44 && inBounds(lbBar).ok;
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(200);

          // 10. Save-bar + Toast non-overlap check
          const storeInp = document.getElementById('ks-store-name');
          storeInp.value = 'Looma Updated';
          storeInp.dispatchEvent(new Event('input', { bubbles: true }));
          await wait(120);
          KilnUI.toast.show('Changes queued for sync', { type: 'info' });
          await wait(300);
          const sbR = document.getElementById('ks-save-bar').getBoundingClientRect();
          const toastR = document.querySelector('.kiln-portal .kiln-toast').getBoundingClientRect();
          const noClash = toastR.bottom <= sbR.top + 2;
          KilnUI.forms.markClean(document.getElementById('ks-dirty-form'));

          return { modalRes, fullModalRes, drawerRes, drawerFullW, ddRes, popRes, pcSheet, pcRes, cbRes, cbSearchFs, cmdRes, cmdFootHidden, lbOk, noClash, toastBottom: Math.round(toastR.bottom), sbTop: Math.round(sbR.top) };
        })()`);

        assert(overlays.modalRes.ok, `kitchen-sink @ ${vp.w}px modal out of bounds: ${JSON.stringify(overlays.modalRes)}`);
        assert(overlays.fullModalRes.ok, `kitchen-sink @ ${vp.w}px full modal out of bounds: ${JSON.stringify(overlays.fullModalRes)}`);
        assert(overlays.drawerRes.ok && overlays.drawerFullW, `kitchen-sink @ ${vp.w}px drawer not full-width/in-bounds: ${JSON.stringify(overlays.drawerRes)}`);
        assert(overlays.ddRes.ok, `kitchen-sink @ ${vp.w}px dropdown out of bounds: ${JSON.stringify(overlays.ddRes)}`);
        assert(overlays.popRes.ok, `kitchen-sink @ ${vp.w}px popover out of bounds: ${JSON.stringify(overlays.popRes)}`);
        assert(overlays.pcSheet && overlays.pcRes.ok, `kitchen-sink @ ${vp.w}px popconfirm sheet failed: ${JSON.stringify(overlays.pcRes)}`);
        assert(overlays.cbRes.ok && overlays.cbSearchFs >= 16, `kitchen-sink @ ${vp.w}px combobox menu/fontSize failed: ${JSON.stringify(overlays)}`);
        assert(overlays.cmdRes.ok && overlays.cmdFootHidden, `kitchen-sink @ ${vp.w}px command palette failed: ${JSON.stringify(overlays.cmdRes)}`);
        assert(overlays.lbOk, `kitchen-sink @ ${vp.w}px lightbox controls/bar failed`);
        assert(overlays.noClash, `kitchen-sink @ ${vp.w}px toast overlapped save-bar (toast.bottom=${overlays.toastBottom} > saveBar.top=${overlays.sbTop})`);
        totalChecks += 10;
      }

      totalChecks += 1;
      console.log(`  PASS /__smoke__/mobile-kitchen-sink.html @ ${vp.w}px (sw=${layout.sw}/${layout.vw}, compareFirst=${layout.compareFirstW}px, vtab=${layout.vtabDir}${vp.w <= 360 ? ', 10 overlays ok' : ''})`);
    }

    // 5. WordPress Mobile Compat at 782px, 600px, 360px, 320px
    for (const vp of [
      { w: 782, h: 900, mobile: true },
      { w: 600, h: 800, mobile: true },
      { w: 360, h: 740, mobile: true },
      { w: 320, h: 640, mobile: true },
    ]) {
      resetCollectors();
      await setViewport(cdp, vp.w, vp.h, vp.mobile);
      await waitForLoad(cdp, `${baseUrl}/__smoke__/mobile-wp-compat.html`);
      await waitFrames(cdp, 60);
      const wp = await cdp.eval(`(async () => {
        const vw = document.documentElement.clientWidth;
        const sw = document.documentElement.scrollWidth;
        const inputFs = parseFloat(getComputedStyle(document.getElementById('wp-input')).fontSize);
        const selectFs = parseFloat(getComputedStyle(document.getElementById('wp-select')).fontSize);
        const otp = document.getElementById('wp-otp');
        const otpCells = [...otp.querySelectorAll('.kiln-otp__cell')];
        const otpRight = Math.max(...otpCells.map((c) => c.getBoundingClientRect().right));
        const otpBoxRight = otp.parentElement.getBoundingClientRect().right;
        const topAt0 = getComputedStyle(document.body).getPropertyValue('--kiln-wp-top').trim();
        window.scrollTo(0, 200);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const topAt200 = getComputedStyle(document.body).getPropertyValue('--kiln-wp-top').trim();
        window.scrollTo(0, 0);
        return { vw, sw, inputFs, selectFs, otpRight: Math.round(otpRight), otpBoxRight: Math.round(otpBoxRight), topAt0, topAt200 };
      })()`);
      assert(pageErrors.length === 0, `wp-compat @ ${vp.w}px JS errors: ${pageErrors.join(' | ')}`);
      assert(wp.sw <= wp.vw + 1, `wp-compat @ ${vp.w}px overflow: ${wp.sw} > ${wp.vw}`);
      assert(wp.inputFs >= 16 && wp.selectFs >= 16, `wp-compat @ ${vp.w}px expected >=16px font (input=${wp.inputFs}, select=${wp.selectFs})`);
      assert(wp.otpRight <= wp.otpBoxRight + 2, `wp-compat @ ${vp.w}px WP OTP overflow: ${wp.otpRight} > ${wp.otpBoxRight}`);
      assert(wp.topAt0 === '46px', `wp-compat @ ${vp.w}px expected --kiln-wp-top 46px at top, got "${wp.topAt0}"`);
      if (vp.w <= 600) {
        assert(wp.topAt200 === '0px', `wp-compat @ ${vp.w}px expected --kiln-wp-top 0px after scroll past non-fixed bar, got "${wp.topAt200}"`);
      } else {
        assert(wp.topAt200 === '46px', `wp-compat @ ${vp.w}px expected --kiln-wp-top 46px while fixed at 782px, got "${wp.topAt200}"`);
      }
      totalChecks += 1;
      console.log(`  PASS /__smoke__/mobile-wp-compat.html @ ${vp.w}px (sw=${wp.sw}/${wp.vw}, fs=${wp.inputFs}/${wp.selectFs}px, wpTop=${wp.topAt0}->${wp.topAt200})`);
    }

    console.log(`[smoke-mobile] All ${totalChecks} Chromium mobile checks passed.`);
  } finally {
    cdp?.close();
    if (chromeProc && chromeProc.exitCode === null) {
      chromeProc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 250));
      if (chromeProc.exitCode === null) chromeProc.kill('SIGKILL');
    }
    if (server) await new Promise((r) => server.close(r));
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(`[smoke-mobile] FAIL: ${err.message}`);
  process.exit(1);
});
