import { useEffect, useMemo, useRef, useState } from 'react';
import type { KilnConfirmOptions, KilnUI as KilnUIType } from '../../types/kiln-ui';

export type OrderStatus = 'pending' | 'shipping' | 'delivered';

export interface OrderRecord {
  id: string;
  customer: string;
  email: string;
  status: OrderStatus;
  progressPct: number;
  itemsCount: number;
  total: string;
  updatedAt: string;
}

const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'ORD-24081',
    customer: 'Maya Lin',
    email: 'maya.lin@example.com',
    status: 'pending',
    progressPct: 25,
    itemsCount: 3,
    total: '$184.00',
    updatedAt: 'Today 10:15',
  },
  {
    id: 'ORD-24080',
    customer: 'Daniel Park',
    email: 'd.park@example.com',
    status: 'shipping',
    progressPct: 68,
    itemsCount: 2,
    total: '$92.50',
    updatedAt: 'Today 09:42',
  },
  {
    id: 'ORD-24079',
    customer: 'Hannah Brooks',
    email: 'hannah@example.com',
    status: 'delivered',
    progressPct: 100,
    itemsCount: 1,
    total: '$54.00',
    updatedAt: 'Yesterday',
  },
];

const STATUS_META: Record<OrderStatus, { label: string; badgeClass: string; progressClass: string }> = {
  pending: {
    label: 'Pending',
    badgeClass: 'kiln-badge kiln-badge--warning',
    progressClass: 'kiln-progress kiln-progress--warning',
  },
  shipping: {
    label: 'In transit',
    badgeClass: 'kiln-badge kiln-badge--info',
    progressClass: 'kiln-progress',
  },
  delivered: {
    label: 'Delivered',
    badgeClass: 'kiln-badge kiln-badge--success',
    progressClass: 'kiln-progress kiln-progress--success',
  },
};

const SPRITE_URL = '/icons/kiln-ui.svg';

function getKiln(): KilnUIType | undefined {
  return typeof window !== 'undefined' ? window.KilnUI : undefined;
}

export function ReactOrdersPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(INITIAL_ORDERS[0].id);

  // Pair KilnUI.init / KilnUI.destroy with component lifecycle for idempotent setup and portal cleanup.
  useEffect(() => {
    const el = rootRef.current;
    const kiln = getKiln();
    if (!el || !kiln) return;
    kiln.init(el);
    return () => {
      kiln.destroy(el);
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.customer.toLowerCase().includes(q) ||
        order.email.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, query]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === 'pending').length,
      shipping: orders.filter((o) => o.status === 'shipping').length,
      delivered: orders.filter((o) => o.status === 'delivered').length,
    }),
    [orders],
  );

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? orders[0] ?? null,
    [orders, selectedId],
  );

  function openDetail(orderId: string, trigger: HTMLElement | null) {
    setSelectedId(orderId);
    getKiln()?.drawer.open('order-detail-drawer', trigger);
  }

  function advanceOrder(orderId: string) {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        if (order.status === 'pending') return { ...order, status: 'shipping', progressPct: 68, updatedAt: 'Just now' };
        if (order.status === 'shipping') return { ...order, status: 'delivered', progressPct: 100, updatedAt: 'Just now' };
        return order;
      }),
    );
    getKiln()?.toast.show({
      type: 'success',
      title: 'Fulfillment updated',
      message: `${orderId} status saved.`,
      root: rootRef.current,
    });
  }

  async function cancelOrder(order: OrderRecord, trigger: HTMLElement | null) {
    const kiln = getKiln();
    if (!kiln) return;
    const options: KilnConfirmOptions = {
      title: `Cancel ${order.id}?`,
      description: 'This removes the order from the active fulfillment queue.',
      body: `Customer ${order.customer} (${order.total}) will be marked for refund review.`,
      confirmLabel: 'Cancel order',
      cancelLabel: 'Keep order',
      danger: true,
      root: rootRef.current,
    };
    const confirmed = await kiln.confirm(options, trigger);
    if (!confirmed) return;

    setOrders((prev) => prev.filter((item) => item.id !== order.id));
    if (selectedId === order.id) {
      kiln.drawer.close();
      setSelectedId(null);
    }
    kiln.toast.show({
      type: 'success',
      title: 'Order canceled',
      message: `${order.id} removed from queue.`,
      root: rootRef.current,
    });
  }

  function exportCsv() {
    getKiln()?.toast.show({
      type: 'info',
      title: 'Export queued',
      message: `Preparing CSV for ${filteredOrders.length} orders.`,
      root: rootRef.current,
    });
  }

  return (
    <div ref={rootRef} className="kiln-admin">
      <div className="kiln-shell">
        <div className="kiln-stack">
          <header className="kiln-page-header">
            <div className="kiln-page-header__copy">
              <h1 className="kiln-title">Orders</h1>
              <p className="kiln-subtitle">Review fulfillment progress and manage customer shipments.</p>
            </div>
            <div className="kiln-page-actions">
              <button type="button" className="kiln-btn kiln-btn--secondary" onClick={() => setOrders(INITIAL_ORDERS)}>
                <svg className="kiln-icon kiln-icon--sm" aria-hidden="true">
                  <use href={`${SPRITE_URL}#refresh-cw`} />
                </svg>
                <span>Reset demo</span>
              </button>
              <button type="button" className="kiln-btn kiln-btn--primary" onClick={exportCsv}>
                <svg className="kiln-icon kiln-icon--sm" aria-hidden="true">
                  <use href={`${SPRITE_URL}#download`} />
                </svg>
                <span>Export CSV</span>
              </button>
            </div>
          </header>

          <section className="kiln-card" data-kiln-table="adaptive">
            <div className="kiln-card__tabs" data-kiln-card-tabs role="group" aria-label="Order status filter">
              <div className="kiln-card__tabs-list">
                <button
                  type="button"
                  className={statusFilter === 'all' ? 'kiln-card__tab is-active' : 'kiln-card__tab'}
                  data-value="all"
                  aria-pressed={statusFilter === 'all'}
                  onClick={() => setStatusFilter('all')}
                >
                  All <span className="kiln-card__tab-count">{counts.all}</span>
                </button>
                <button
                  type="button"
                  className={statusFilter === 'pending' ? 'kiln-card__tab is-active' : 'kiln-card__tab'}
                  data-value="pending"
                  aria-pressed={statusFilter === 'pending'}
                  onClick={() => setStatusFilter('pending')}
                >
                  Pending <span className="kiln-card__tab-count">{counts.pending}</span>
                </button>
                <button
                  type="button"
                  className={statusFilter === 'shipping' ? 'kiln-card__tab is-active' : 'kiln-card__tab'}
                  data-value="shipping"
                  aria-pressed={statusFilter === 'shipping'}
                  onClick={() => setStatusFilter('shipping')}
                >
                  In transit <span className="kiln-card__tab-count">{counts.shipping}</span>
                </button>
                <button
                  type="button"
                  className={statusFilter === 'delivered' ? 'kiln-card__tab is-active' : 'kiln-card__tab'}
                  data-value="delivered"
                  aria-pressed={statusFilter === 'delivered'}
                  onClick={() => setStatusFilter('delivered')}
                >
                  Delivered <span className="kiln-card__tab-count">{counts.delivered}</span>
                </button>
              </div>
              <div className="kiln-card__tabs-meta kiln-num">{filteredOrders.length} shown</div>
            </div>

            <div className="kiln-filter-bar">
              <div className="kiln-filter-bar__controls">
                <div className="kiln-search">
                  <svg className="kiln-icon kiln-icon--sm kiln-search__icon" aria-hidden="true">
                    <use href={`${SPRITE_URL}#search`} />
                  </svg>
                  <input
                    type="search"
                    className="kiln-input kiln-input--sm"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search order ID or customer…"
                    aria-label="Search orders"
                  />
                  {query ? (
                    <button
                      type="button"
                      className="kiln-search__clear"
                      aria-label="Clear search"
                      onClick={() => setQuery('')}
                    >
                      <svg className="kiln-icon kiln-icon--sm" aria-hidden="true">
                        <use href={`${SPRITE_URL}#x`} />
                      </svg>
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="kiln-filter-bar__meta kiln-text-muted kiln-num">
                {filteredOrders.length} of {orders.length} orders
              </div>
            </div>

            {filteredOrders.length > 0 ? (
              <div className="kiln-table-wrap">
                <table className="kiln-table" data-density="standard" aria-label="Orders list">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Status</th>
                      <th scope="col" data-priority="3">Fulfillment</th>
                      <th scope="col" className="is-numeric" data-priority="2">Total</th>
                      <th scope="col" className="is-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const meta = STATUS_META[order.status];
                      return (
                        <tr key={order.id}>
                          <td className="kiln-table__primary">
                            <span className="kiln-table__cell-main kiln-mono">{order.id}</span>
                            <span className="kiln-table__cell-sub">{order.customer}</span>
                            <span className="kiln-table__summary">{order.itemsCount} items · {order.updatedAt}</span>
                          </td>
                          <td className="kiln-table__status">
                            <span className={meta.badgeClass}>{meta.label}</span>
                          </td>
                          <td data-priority="3">
                            <div className={meta.progressClass}>
                              <div className="kiln-progress__head">
                                <span className="kiln-text-muted">{order.updatedAt}</span>
                                <strong className="kiln-num">{order.progressPct}%</strong>
                              </div>
                              <div
                                className="kiln-progress__track"
                                role="progressbar"
                                aria-label={`Fulfillment progress for ${order.id}`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={order.progressPct}
                              >
                                <div className="kiln-progress__bar" style={{ width: `${order.progressPct}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="is-numeric kiln-table__value kiln-num" data-priority="2">{order.total}</td>
                          <td className="is-actions">
                            <div className="kiln-cluster kiln-cluster--end kiln-cluster--nowrap">
                              <button
                                type="button"
                                className="kiln-btn kiln-btn--secondary kiln-btn--sm"
                                data-kiln-drawer-open="order-detail-drawer"
                                onClick={(event) => openDetail(order.id, event.currentTarget)}
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                className="kiln-btn kiln-btn--danger-ghost kiln-btn--icon kiln-btn--sm"
                                aria-label={`Cancel order ${order.id}`}
                                onClick={(event) => void cancelOrder(order, event.currentTarget)}
                              >
                                <svg className="kiln-icon kiln-icon--sm" aria-hidden="true">
                                  <use href={`${SPRITE_URL}#trash-2`} />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="kiln-empty">
                <p className="kiln-empty__title">No matching orders</p>
                <p className="kiln-empty__desc">Adjust the status filter or search query to view orders.</p>
                <div className="kiln-empty__actions">
                  <button
                    type="button"
                    className="kiln-btn kiln-btn--secondary kiln-btn--sm"
                    onClick={() => {
                      setStatusFilter('all');
                      setQuery('');
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Keep drawers in the stable outer layer outside frequently re-rendered lists. */}
      <div className="kiln-drawer kiln-drawer--md" id="order-detail-drawer" data-kiln-drawer aria-hidden="true" inert>
        <div className="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="order-detail-drawer-title">
          <header className="kiln-drawer__head">
            <div>
              <h2 className="kiln-drawer__title" id="order-detail-drawer-title">
                {activeOrder ? `Order ${activeOrder.id}` : 'Order details'}
              </h2>
              <p className="kiln-drawer__desc">
                {activeOrder ? activeOrder.customer : 'Select an order from the table.'}
              </p>
            </div>
            <button type="button" className="kiln-drawer__close" data-kiln-drawer-close aria-label="Close order details">
              <svg className="kiln-icon" aria-hidden="true">
                <use href={`${SPRITE_URL}#x`} />
              </svg>
            </button>
          </header>

          <div className="kiln-drawer__body">
            {activeOrder ? (
              <section className="kiln-section">
                <div className="kiln-section__head">
                  <h3 className="kiln-section__title">Summary</h3>
                </div>
                <dl className="kiln-summary-grid">
                  <div className="kiln-summary-grid__item">
                    <dt>Status</dt>
                    <dd>
                      <span className={STATUS_META[activeOrder.status].badgeClass}>
                        {STATUS_META[activeOrder.status].label}
                      </span>
                    </dd>
                  </div>
                  <div className="kiln-summary-grid__item">
                    <dt>Total</dt>
                    <dd className="kiln-num">{activeOrder.total}</dd>
                  </div>
                  <div className="kiln-summary-grid__item">
                    <dt>Items</dt>
                    <dd className="kiln-num">{activeOrder.itemsCount}</dd>
                  </div>
                  <div className="kiln-summary-grid__item">
                    <dt>Updated</dt>
                    <dd>{activeOrder.updatedAt}</dd>
                  </div>
                  <div className="kiln-summary-grid__item kiln-summary-grid__item--span">
                    <dt>Customer email</dt>
                    <dd className="kiln-truncate">{activeOrder.email}</dd>
                  </div>
                </dl>
              </section>
            ) : (
              <p className="kiln-text-muted">No order selected.</p>
            )}
          </div>

          <footer className="kiln-drawer__foot">
            <button type="button" className="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>
              Close
            </button>
            {activeOrder ? (
              <button
                type="button"
                className="kiln-btn kiln-btn--danger-ghost"
                onClick={(event) => void cancelOrder(activeOrder, event.currentTarget)}
              >
                Cancel order
              </button>
            ) : null}
            {activeOrder && activeOrder.status !== 'delivered' ? (
              <button
                type="button"
                className="kiln-btn kiln-btn--primary"
                onClick={() => advanceOrder(activeOrder.id)}
              >
                {activeOrder.status === 'pending' ? 'Mark in transit' : 'Mark delivered'}
              </button>
            ) : null}
          </footer>
        </div>
      </div>
    </div>
  );
}

export default ReactOrdersPage;
