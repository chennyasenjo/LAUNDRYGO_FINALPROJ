import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { PageHeading, StatusPill } from './StaffUi';
import StaffAreaHeader from './StaffAreaHeader';
import Icon from './Icon';

export default function Customers({
  customers = [], orders = [], query, setQuery,
  openWalkIn, onClaimReward, rewards = {},
  onNotifications, onProfile, unreadCount = 0,
}) {
  const [selected, setSelected] = useState(null);

  const visible = useMemo(() =>
    customers.filter(c =>
      `${c.name} ${c.phone} ${c.email || ''}`.toLowerCase().includes((query || '').toLowerCase())
    ), [customers, query]);

  return (
    <div className="customers-page staff-customers-improved">
      <StaffAreaHeader
        title="Customers"
        subtitle="Contact and order history"
        onNotifications={onNotifications}
        onProfile={onProfile}
        unreadCount={unreadCount}
      />
      <div className="customers-desktop-heading">
        <PageHeading
          eyebrow="CUSTOMER LOOKUP"
          title="Customers"
          subtitle="View contact details and order history."
        />
      </div>

      <div className="staff-search-bar">
        <label className="customers-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            aria-label="Search customers by name, email, or phone"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search name, email or contact number"
          />
        </label>
      </div>

      <div className="customer-cards staff-card-grid">
        {visible.map(customer => {
          const progress = Math.min(customer.orderCount, 10);
          const claimed  = Boolean(rewards[customer.id]);
          return (
            <article className="customer-card" key={customer.id}>
              <div className="customer-card-top">
                <span className="customer-card-avatar">
                  <Icon name="user" size={16} />
                </span>
                <div className="customer-card-identity">
                  <b>{customer.name}</b>
                  <small><Icon name="phone" size={11} /> {customer.phone || customer.email || '—'}</small>
                </div>
                <span className="customer-active-pill">
                  <Icon name="package" size={11} /> {customer.activeOrders}
                </span>
              </div>

              <div className="customer-card-metrics">
                <div>
                  <Icon name="orders" size={14} />
                  <div>
                    <b>{customer.orderCount}</b>
                    <small>Total Orders</small>
                  </div>
                </div>
                <i />
                <div>
                  <Icon name="clock" size={14} />
                  <div>
                    <b>{customer.activeOrders}</b>
                    <small>Active Orders</small>
                  </div>
                </div>
              </div>

              <div className="customer-reward-progress">
                <div><span>Reward progress</span><b>{progress}/10</b></div>
                <span className="customer-reward-track">
                  <i style={{ width: `${progress * 10}%` }} />
                </span>
              </div>

              <div className="customer-card-buttons">
                <button className="customer-view-button" onClick={() => setSelected(customer)}>
                  VIEW CUSTOMER
                </button>
                <button className="customer-new-order" onClick={() => openWalkIn(customer)}>
                  <Icon name="plus" size={13} /> NEW ORDER
                </button>
                <button
                  className={`customer-claim-button ${claimed ? 'claimed' : ''}`}
                  disabled={claimed || progress < 10}
                  onClick={() => onClaimReward(customer.id)}
                >
                  {claimed ? 'REWARD CLAIMED' : 'CLAIM REWARD'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length === 0 && (
        <div className="customer-empty">
          {customers.length
            ? `No customers match "${query}".`
            : 'No registered customers yet. Walk-in orders will appear after customers register.'}
        </div>
      )}

      {selected && (
        createPortal(
          <CustomerDetails
            customer={selected}
            orders={orders.filter(o => o.phone === selected.phone || o.customer === selected.name)}
            claimed={Boolean(rewards[selected.id])}
            onClaim={() => onClaimReward(selected.id)}
            onNewOrder={() => { const c = selected; setSelected(null); openWalkIn(c); }}
            onClose={() => setSelected(null)}
          />,
          document.body
        )
      )}
    </div>
  );
}

function CustomerDetails({ customer, orders, claimed, onClaim, onNewOrder, onClose }) {
  return (
    <div
      className="customer-detail-backdrop"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section className="customer-detail-panel" role="dialog" aria-modal="true" aria-labelledby="customer-detail-title">
        <header className="customer-detail-header">
          <div>
            <span className="customer-card-avatar"><Icon name="user" size={18} /></span>
            <h2 id="customer-detail-title">{customer.name}</h2>
            <p>{customer.phone || customer.email || '—'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close customer details"><Icon name="close" size={17} /></button>
        </header>

        <div className="customer-detail-stats">
          <div><b>{customer.orderCount}</b><small>Total orders</small></div>
          <div><b>{customer.activeOrders}</b><small>Active bookings</small></div>
        </div>

        <h3>Order history</h3>
        <div className="customer-order-list">
          {orders.length
            ? orders.map(order => (
                <div key={order.id}>
                  <span>
                    <b>{order.id}</b>
                    <small>
                      {order.service} &bull;{' '}
                      {new Date(order.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </small>
                  </span>
                  <StatusPill status={order.status} />
                </div>
              ))
            : <p>No orders yet.</p>}
        </div>

        <button className="customer-view-button" onClick={onNewOrder}>
          <Icon name="plus" size={14} /> NEW ORDER FOR THIS CUSTOMER
        </button>
        <button
          className={`customer-view-button reward-claim-button ${claimed ? 'claimed' : ''}`}
          disabled={claimed || customer.orderCount < 10}
          onClick={onClaim}
        >
          {claimed
            ? <><Icon name="check" size={14} /> REWARD CLAIMED</>
            : 'MARK REWARD AS CLAIMED'}
        </button>
      </section>
    </div>
  );
}
