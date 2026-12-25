<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { KilnUI as KilnUIType } from '../../types/kiln-ui';

interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  category: 'apparel' | 'accessories' | 'home';
  price: string;
  stock: number;
  visible: boolean;
}

const rootRef = ref<HTMLElement | null>(null);
const tagInputRef = ref<HTMLElement | null>(null);
const query = ref('');
const categoryFilter = ref<'all' | ProductRecord['category']>('all');
const featuredTags = ref('Featured,New Arrival');

const products = ref<ProductRecord[]>([
  { id: 'p-1', sku: 'KLN-101', name: 'Merino Crewneck', category: 'apparel', price: '$78.00', stock: 42, visible: true },
  { id: 'p-2', sku: 'KLN-204', name: 'Canvas Tote Bag', category: 'accessories', price: '$34.00', stock: 19, visible: true },
  { id: 'p-3', sku: 'KLN-318', name: 'Ceramic Pour-Over', category: 'home', price: '$52.00', stock: 6, visible: false },
]);

const spriteUrl = '/icons/kiln-ui.svg';

function getKiln(): KilnUIType | undefined {
  return typeof window !== 'undefined' ? window.KilnUI : undefined;
}

const filteredProducts = computed(() => {
  const q = query.value.trim().toLowerCase();
  return products.value.filter((item) => {
    if (categoryFilter.value !== 'all' && item.category !== categoryFilter.value) return false;
    if (!q) return true;
    return item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
  });
});

function handleTagsChange(event: Event) {
  const detail = (event as CustomEvent<{ values?: string[] }>).detail;
  if (Array.isArray(detail?.values)) {
    featuredTags.value = detail.values.join(',');
  }
}

function resetFilters() {
  query.value = '';
  categoryFilter.value = 'all';
}

function notifyToggle(product: ProductRecord) {
  getKiln()?.toast.show({
    type: 'info',
    title: product.visible ? 'Product published' : 'Product hidden',
    message: `${product.name} visibility updated.`,
    root: rootRef.value,
  });
}

function notifyAction(title: string) {
  getKiln()?.toast.show({
    type: 'info',
    title,
    message: `${filteredProducts.value.length} products in current view.`,
    root: rootRef.value,
  });
}

onMounted(() => {
  if (!rootRef.value) return;
  getKiln()?.init(rootRef.value);
  tagInputRef.value?.addEventListener('kiln:tags-change', handleTagsChange);
});

onBeforeUnmount(() => {
  tagInputRef.value?.removeEventListener('kiln:tags-change', handleTagsChange);
  if (!rootRef.value) return;
  getKiln()?.destroy(rootRef.value);
});
</script>

<template>
  <div ref="rootRef" class="kiln-admin vue-products">
    <div class="kiln-shell">
      <div class="kiln-stack">
        <header class="kiln-page-header">
          <div class="kiln-page-header__copy">
            <h1 class="kiln-title">Products</h1>
            <p class="kiln-subtitle">Manage catalog visibility, inventory levels, and merchandising tags.</p>
          </div>
          <div class="kiln-page-actions">
            <button type="button" class="kiln-btn kiln-btn--secondary" @click="notifyAction('Export queued')">
              <svg class="kiln-icon kiln-icon--sm" aria-hidden="true">
                <use :href="`${spriteUrl}#download`"></use>
              </svg>
              <span>Export</span>
            </button>
            <button type="button" class="kiln-btn kiln-btn--primary" @click="notifyAction('Create product opened')">
              <svg class="kiln-icon kiln-icon--sm" aria-hidden="true">
                <use :href="`${spriteUrl}#plus`"></use>
              </svg>
              <span>Add product</span>
            </button>
          </div>
        </header>

        <section class="kiln-card" data-kiln-table="adaptive">
          <div class="kiln-filter-bar">
            <div class="kiln-filter-bar__controls">
              <div class="kiln-search">
                <svg class="kiln-icon kiln-icon--sm kiln-search__icon" aria-hidden="true">
                  <use :href="`${spriteUrl}#search`"></use>
                </svg>
                <input
                  v-model="query"
                  class="kiln-input kiln-input--sm"
                  type="search"
                  placeholder="Search SKU or name…"
                  aria-label="Search products"
                >
                <button
                  v-if="query"
                  type="button"
                  class="kiln-search__clear"
                  aria-label="Clear search"
                  @click="query = ''"
                >
                  <svg class="kiln-icon kiln-icon--sm" aria-hidden="true">
                    <use :href="`${spriteUrl}#x`"></use>
                  </svg>
                </button>
              </div>

              <select
                v-model="categoryFilter"
                class="kiln-select kiln-select--sm"
                data-kiln-listbox
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                <option value="apparel">Apparel</option>
                <option value="accessories">Accessories</option>
                <option value="home">Home</option>
              </select>
            </div>
            <div class="kiln-filter-bar__meta kiln-text-muted kiln-num">
              {{ filteredProducts.length }} of {{ products.length }} products
            </div>
          </div>

          <div v-if="filteredProducts.length > 0" class="kiln-table-wrap">
            <table class="kiln-table" data-density="standard" aria-label="Product catalog">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col" data-priority="3">Category</th>
                  <th scope="col" class="is-numeric" data-priority="2">Price</th>
                  <th scope="col" class="is-numeric" data-priority="3">Stock</th>
                  <th scope="col">Status</th>
                  <th scope="col" class="is-actions">Visible</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in filteredProducts" :key="item.id">
                  <td class="kiln-table__primary">
                    <span class="kiln-table__cell-main">{{ item.name }}</span>
                    <span class="kiln-table__cell-sub kiln-mono">{{ item.sku }}</span>
                    <span class="kiln-table__summary">{{ item.category }} · {{ item.stock }} in stock</span>
                  </td>
                  <td data-priority="3">{{ item.category }}</td>
                  <td class="is-numeric kiln-table__value kiln-num" data-priority="2">{{ item.price }}</td>
                  <td class="is-numeric kiln-num" data-priority="3">{{ item.stock }}</td>
                  <td class="kiln-table__status">
                    <span v-if="item.stock > 10" class="kiln-badge kiln-badge--success">In stock</span>
                    <span v-else class="kiln-badge kiln-badge--warning">Low stock</span>
                  </td>
                  <td class="is-actions">
                    <input
                      v-model="item.visible"
                      type="checkbox"
                      class="kiln-switch"
                      role="switch"
                      :aria-label="`Toggle visibility for ${item.name}`"
                      @change="notifyToggle(item)"
                    >
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-else class="kiln-empty">
            <p class="kiln-empty__title">No matching products</p>
            <p class="kiln-empty__desc">Clear the search term or choose another category.</p>
            <div class="kiln-empty__actions">
              <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" @click="resetFilters">
                Reset filters
              </button>
            </div>
          </div>
        </section>

        <section class="kiln-card">
          <header class="kiln-card__head">
            <div>
              <h2 class="kiln-card__title">Merchandising tags</h2>
              <p class="kiln-card__desc">Tag products to surface them in storefront collections.</p>
            </div>
          </header>
          <div class="kiln-card__body">
            <div class="kiln-field">
              <label class="kiln-label" for="catalog-tags-entry">Featured tags</label>
              <div ref="tagInputRef" class="kiln-tag-input" data-kiln-tag-input>
                <div class="kiln-tag-input__list"></div>
                <input
                  id="catalog-tags-entry"
                  type="text"
                  class="kiln-tag-input__entry"
                  placeholder="Type a tag and press Enter or comma…"
                >
                <input type="hidden" name="featured_tags" data-kiln-tag-value :value="featuredTags">
              </div>
              <span class="kiln-hint">Press Enter or comma to add; click remove to undo within 3 seconds.</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kiln-admin.vue-products {
  --kiln-primary: var(--kiln-info);
  --kiln-host-top: 0px;
}
</style>
