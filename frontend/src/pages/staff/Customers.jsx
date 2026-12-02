import { useMemo, useState } from 'react';
import { Icon as PictureIcon } from '../../components/shared/PortalIcon.jsx';

const ACTIVE_STATUSES = ['Pending Approval', 'Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding', 'Ready for Pickup'];
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active orders' },
  { key: 'reward', label: 'Reward ready' },
  { key: 'new', label: 'New' },
];

function formatDate(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('en', { month: 'short', day: 'numeric' })
    : '—';
}

function orderMatchesCustomer(order, customer) {
  return order.customerId
    ? order.customerId === customer.id
    : Boolean((customer.phone && order.phone === customer.phone) || order.customer === customer.name);
}

function customerStatus(customer) {
  if (!customer.orders.length) return { label: 'New', key: 'new' };
  if (customer.orders.some(order => order.status === 'Ready for Pickup')) return { label: 'Ready nearby', key: 'ready' };
  if (customer.activeOrders > 0) return { label: 'Active', key: 'active' };
  return { label: 'Returning', key: 'returning' };
}

export default function Customers({
  customers = [],
  orders = [],
  rewardClaims = [],
  onClaimReward,
  customersLoading = false,
  customersError = '',
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const directory = useMemo(() => customers.map(customer => {
    const history = orders
      .filter(order => orderMatchesCustomer(order, customer))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const activeOrders = history.filter(order => ACTIVE_STATUSES.includes(order.status)).length;
    const isClaimed = rewardClaims.some(claim => claim.customerId === customer.id);
    return {
      ...customer,
      orders: history,
      activeOrders,
      isClaimed,
      rewardReady: history.length >= 10 && !isClaimed,
      lastOrderAt: history[0]?.createdAt || null,
    };
  }), [customers, orders, rewardClaims]);

  const activeCustomerCount = directory.filter(customer => customer.activeOrders > 0).length;
  const rewardReadyCount = directory.filter(customer => customer.rewardReady).length;
  const selectedCustomer = directory.find(customer => customer.id === selected);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return directory.filter(customer => {
      const matchesSearch = `${customer.name} ${customer.phone || ''} ${customer.email || ''}`.toLowerCase().includes(term);
      const matchesFilter = filter === 'all'
        || (filter === 'active' && customer.activeOrders > 0)
        || (filter === 'reward' && customer.rewardReady)
        || (filter === 'new' && customer.orders.length === 0);
      return matchesSearch && matchesFilter;
    });
  }, [directory, filter, query]);

  return (
    <section className="st-page st-customers-page">
      <div className="st-customer-overview" aria-label="Customer summary">
        <article className="st-card st-customer-overview-card"><strong>{directory.length}</strong><span>Customers</span></article>
        <article className="st-card st-customer-overview-card"><strong>{activeCustomerCount}</strong><span>With active orders</span></article>
        <article className="st-card st-customer-overview-card"><strong>{rewardReadyCount}</strong><span>Rewards ready to claim</span></article>
      </div>

      <div className="st-customer-toolbar">
        <label className="st-search"><span className="st-sr-only">Search customers</span>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or phone" />
        </label>
        <div className="st-customer-filters" role="group" aria-label="Filter customers">
          {FILTERS.map(item => (
            <button type="button" key={item.key} className={filter === item.key ? 'is-selected' : ''} aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>
              {item.label}{item.key === 'reward' && rewardReadyCount > 0 && <span>{rewardReadyCount}</span>}
            </button>
          ))}
        </div>
      </div>

      {customersError && <p className="st-inline-error" role="alert">{customersError}</p>}

      {customersLoading && !directory.length ? (
        <div className="st-card st-empty-message">Loading customer accounts...</div>
      ) : filtered.length ? (
        <div className="st-table-wrap st-customer-table-wrap">
          <table className="st-table st-customer-table" aria-label="Customer list">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th className="st-th-num">
                  <span className="st-customer-table-heading-desktop">Orders</span>
                  <span className="st-customer-table-heading-mobile">#</span>
                </th>
                <th className="st-th-num">Active</th>
                <th className="st-customer-table-last-order">
                  <span className="st-customer-table-heading-desktop">Last order</span>
                  <span className="st-customer-table-heading-mobile">Date</span>
                </th>
                <th>
                  <span className="st-customer-table-heading-desktop">Loyalty</span>
                  <span className="st-customer-table-heading-mobile">Pts</span>
                </th>
                <th className="st-th-act">
                  <span className="st-customer-table-heading-desktop">Actions</span>
                  <span className="st-customer-table-heading-mobile">View</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(customer => {
                const status = customerStatus(customer);
                const progress = Math.min(customer.orders.length, 10);
                return (
                  <tr key={customer.id}>
                    <td>
                      <div className="st-customer-table-identity">
                        <span className="st-customer-avatar">{customer.name?.trim().charAt(0).toUpperCase() || '?'}</span>
                        <div>
                          <strong title={customer.name}>{customer.name}</strong>
                          <span className="st-customer-table-contact-mobile" title={customer.phone || customer.email || ''}>
                            {customer.phone || customer.email || '—'}
                          </span>
                          <span className={`st-customer-badge st-customer-badge--${status.key}`}>{status.label}</span>
                        </div>
                      </div>
                    </td>
                    <td className="st-customer-table-contact" title={customer.phone || customer.email || ''}>
                      {customer.phone || customer.email || '—'}
                    </td>
                    <td className="st-td-num">
                      {customer.orders.length}
                      <small className="st-customer-table-mobile-meta">
                        {formatDate(customer.lastOrderAt)}
                      </small>
                      <small className="st-customer-table-mobile-meta">
                        {customer.activeOrders} active · {progress}/10 pts
                      </small>
                    </td>
                    <td className="st-td-num st-customer-table-active">{customer.activeOrders}</td>
                    <td className="st-customer-table-last-order">{formatDate(customer.lastOrderAt)}</td>
                    <td>
                      <div className="st-customer-table-loyalty">
                        <span>{progress}/10</span>
                        <div className="st-customer-progress" role="progressbar" aria-label={`${customer.name} loyalty progress`} aria-valuemin="0" aria-valuemax="10" aria-valuenow={progress}>
                          <i style={{ width: `${progress * 10}%` }} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="st-customer-table-actions">
                        <button
                          type="button"
                          className="st-button"
                          aria-label={`View orders for ${customer.name}`}
                          onClick={() => setSelected(customer.id)}
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : directory.length ? (
        <div className="st-card st-empty-message">No registered customers match this search or filter.</div>
      ) : customersError ? null : (
        <div className="st-card st-empty-message">
          No customer accounts have registered yet.
        </div>
      )}

      {selectedCustomer && (
        <div className="st-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && setSelected(null)}>
          <section className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="st-customer-title">
            <header className="st-dialog-heading">
              <div><p className="st-eyebrow">CUSTOMER DETAILS</p><h2 id="st-customer-title">{selectedCustomer.name}</h2><p className="st-muted">{selectedCustomer.phone || 'No phone'} · {selectedCustomer.email || 'No email'}</p></div>
              <button type="button" className="st-icon-button" onClick={() => setSelected(null)} aria-label="Close customer details"><PictureIcon name="x" size={18} /></button>
            </header>
            <h3>Order history</h3>
            <div className="st-customer-orders">
              {selectedCustomer.orders.length ? selectedCustomer.orders.map(order => (
                <div className="st-customer-order" key={order.id}>
                  <span><b>#{order.id}</b><small>{order.service} · {formatDate(order.createdAt)}</small></span>
                  <span className={`st-status st-status--${order.status.toLowerCase().replaceAll(' ', '-')}`}>{order.status}</span>
                </div>
              )) : <p className="st-empty-message">No orders are linked to this customer yet.</p>}
            </div>
            <button
              type="button"
              className="st-button st-button--primary"
              disabled={!selectedCustomer.rewardReady}
              onClick={() => onClaimReward(selectedCustomer.id)}
            >
              {selectedCustomer.isClaimed ? 'Reward claimed' : selectedCustomer.rewardReady ? 'Mark reward as claimed' : 'Reward not ready'}
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
