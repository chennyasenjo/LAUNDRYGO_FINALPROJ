import { useMemo, useState } from 'react';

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

function CustomerActions({ customer, onViewOrders, onClaimReward }) {
  return (
    <div className="st-customer-actions">
      <button type="button" className="st-button" onClick={onViewOrders}>View orders</button>
      <button
        type="button"
        className={`st-button ${customer.rewardReady ? 'st-button--primary' : ''}`}
        disabled={!customer.rewardReady}
        onClick={() => onClaimReward(customer.id)}
      >
        {customer.isClaimed ? 'Reward claimed' : customer.rewardReady ? 'Mark reward claimed' : 'Reward not ready'}
      </button>
    </div>
  );
}

export default function Customers({ customers = [], orders = [], rewardClaims = [], onClaimReward }) {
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
      <header className="st-page-heading">
        <div>
          <p className="st-eyebrow">CUSTOMER DIRECTORY</p>
          <h1>Customers</h1>
          <p className="st-muted">View contact details and order history. Customer information is view only.</p>
        </div>
      </header>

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

      {filtered.length ? (
        <div className="st-customer-grid">
          {filtered.map(customer => {
            const status = customerStatus(customer);
            const progress = Math.min(customer.orders.length, 10);
            return (
              <article className="st-card st-customer-card" key={customer.id}>
                <header className="st-customer-card-header">
                  <span className="st-customer-avatar">{customer.name?.trim().charAt(0).toUpperCase() || '?'}</span>
                  <div className="st-customer-name">
                    <h2>{customer.name}</h2>
                    <p>{customer.phone || customer.email || 'No contact recorded'}</p>
                  </div>
                  <span className={`st-customer-badge st-customer-badge--${status.key}`}>{status.label}</span>
                </header>

                <div className="st-customer-card-body">
                  <div className="st-customer-stats">
                    <span><b>{customer.orders.length}</b><small>Orders</small></span>
                    <span><b>{customer.activeOrders}</b><small>Active</small></span>
                    <span><b>{formatDate(customer.lastOrderAt)}</b><small>Last order</small></span>
                  </div>

                  <div className="st-customer-loyalty">
                    <div><span>Loyalty progress</span><b>{progress}/10</b></div>
                    <div className="st-customer-progress" role="progressbar" aria-label={`${customer.name} loyalty progress`} aria-valuemin="0" aria-valuemax="10" aria-valuenow={progress}>
                      <i style={{ width: `${progress * 10}%` }} />
                    </div>
                  </div>

                  <CustomerActions
                    customer={customer}
                    onViewOrders={() => setSelected(customer.id)}
                    onClaimReward={onClaimReward}
                  />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="st-card st-empty-message">
          {directory.length ? 'No registered customers match this search or filter.' : 'No customer accounts have registered yet.'}
        </div>
      )}

      {selectedCustomer && (
        <div className="st-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && setSelected(null)}>
          <section className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="st-customer-title">
            <header className="st-dialog-heading">
              <div><p className="st-eyebrow">CUSTOMER DETAILS</p><h2 id="st-customer-title">{selectedCustomer.name}</h2><p className="st-muted">{selectedCustomer.phone || 'No phone'} · {selectedCustomer.email || 'No email'}</p></div>
              <button type="button" className="st-icon-button" onClick={() => setSelected(null)} aria-label="Close customer details">×</button>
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
