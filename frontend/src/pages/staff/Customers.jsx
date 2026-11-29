
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { PageHeading, StatusPill } from './StaffUi';
import StaffAreaHeader from './StaffAreaHeader';
import Icon from './Icon';

const styles = `
.staff-customers-improved {
  --customer-primary: var(--primary, #159eaa);
  --customer-primary-dark: #087d89;
  --customer-ink: #172b3a;
  --customer-muted: #718294;
  --customer-border: #e5edf2;
  --customer-surface: #ffffff;
  color: var(--customer-ink);
  padding-bottom: 28px;
}

.staff-customers-improved .customers-desktop-heading {
  margin-bottom: 24px;
}

.staff-customers-improved .customers-desktop-heading .page-heading {
  margin-bottom: 0;
}

.staff-customers-improved .staff-search-bar {
  margin-bottom: 24px;
}

.staff-customers-improved .customers-search {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: 520px;
  min-height: 50px;
  padding: 0 16px;
  background: #fff;
  border: 1px solid var(--customer-border);
  border-radius: 12px;
  color: #8193a3;
  transition: border-color .2s, box-shadow .2s, background .2s;
}

.staff-customers-improved .customers-search:focus-within {
  border-color: var(--customer-primary);
  box-shadow: 0 0 0 4px rgba(21,158,170,.10);
}

.staff-customers-improved .customers-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--customer-ink);
  font-size: 13px;
}

.staff-customers-improved .customers-search input::placeholder {
  color: #9aa9b6;
}

.staff-customers-improved .customer-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.staff-customers-improved .customer-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 290px;
  padding: 21px;
  background: var(--customer-surface);
  border: 1px solid var(--customer-border);
  border-radius: 17px;
  box-shadow: 0 3px 12px rgba(25, 55, 75, .035);
  transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease;
}

.staff-customers-improved .customer-card:hover {
  transform: translateY(-4px);
  border-color: rgba(21,158,170,.35);
  box-shadow: 0 12px 30px rgba(25, 55, 75, .09);
}

.staff-customers-improved .customer-card-top {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.staff-customers-improved .customer-card-avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 47px;
  height: 47px;
  color: var(--customer-primary-dark);
  background: #e9f7f8;
  border: 1px solid #d7eff0;
  border-radius: 14px;
}

.staff-customers-improved .customer-card-identity {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 6px;
}

.staff-customers-improved .customer-card-identity b {
  overflow: hidden;
  color: var(--customer-ink);
  font-size: 14px;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.staff-customers-improved .customer-card-identity small {
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  color: var(--customer-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.staff-customers-improved .customer-active-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  padding: 6px 9px;
  color: #087e83;
  background: #eaf8f5;
  border: 1px solid #d8f0e9;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 750;
}

.staff-customers-improved .customer-card-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 22px;
  padding: 15px 0;
  border-top: 1px solid #edf1f4;
  border-bottom: 1px solid #edf1f4;
}

.staff-customers-improved .customer-card-metrics > div {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.staff-customers-improved .customer-card-metrics > div > svg {
  flex-shrink: 0;
  color: var(--customer-primary);
}

.staff-customers-improved .customer-card-metrics > div > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.staff-customers-improved .customer-card-metrics b {
  color: var(--customer-ink);
  font-size: 19px;
  font-weight: 800;
  line-height: 1;
}

.staff-customers-improved .customer-card-metrics small {
  color: var(--customer-muted);
  font-size: 10px;
}

.staff-customers-improved .customer-card-metrics > i {
  display: none;
}

.staff-customers-improved .customer-reward-progress {
  margin: 17px 0 18px;
}

.staff-customers-improved .customer-reward-progress > div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 9px;
  color: var(--customer-muted);
  font-size: 11px;
}

.staff-customers-improved .customer-reward-progress b {
  color: var(--customer-primary-dark);
  font-size: 12px;
  font-weight: 800;
}

.staff-customers-improved .customer-reward-track {
  display: block;
  width: 100%;
  height: 7px;
  overflow: hidden;
  background: #edf2f5;
  border-radius: 20px;
}

.staff-customers-improved .customer-reward-track i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #159eaa, #38c2b4);
  border-radius: inherit;
  transition: width .65s cubic-bezier(.2,.8,.2,1);
}

.staff-customers-improved .customer-card-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: auto;
}

.staff-customers-improved .customer-card-buttons button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 37px;
  padding: 8px 9px;
  border-radius: 9px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .15px;
  cursor: pointer;
  transition: background .2s, border-color .2s, transform .2s, color .2s;
}

.staff-customers-improved .customer-card-buttons button:active {
  transform: scale(.97);
}

.staff-customers-improved .customer-view-button {
  color: #087f8b;
  background: #eaf7f8;
  border: 1px solid #d9edef;
}

.staff-customers-improved .customer-view-button:hover:not(:disabled) {
  color: #fff;
  background: var(--customer-primary-dark);
  border-color: var(--customer-primary-dark);
}

.staff-customers-improved .customer-new-order {
  color: #fff;
  background: var(--customer-primary);
  border: 1px solid var(--customer-primary);
}

.staff-customers-improved .customer-new-order:hover {
  background: var(--customer-primary-dark);
  border-color: var(--customer-primary-dark);
}

.staff-customers-improved .customer-claim-button {
  grid-column: 1 / -1;
  color: #087f8b;
  background: #fff;
  border: 1px solid #cce8e9;
}

.staff-customers-improved .customer-claim-button:hover:not(:disabled) {
  color: #fff;
  background: var(--customer-primary-dark);
}

.staff-customers-improved .customer-claim-button:disabled {
  color: #82949f;
  background: #f1f5f7;
  border-color: #e7edf0;
  cursor: not-allowed;
  opacity: .85;
}

.staff-customers-improved .customer-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 210px;
  padding: 35px 20px;
  color: var(--customer-muted);
  background: #fff;
  border: 1px dashed #dce7ec;
  border-radius: 16px;
  text-align: center;
  font-size: 13px;
  line-height: 1.7;
}

.staff-customers-improved .customer-empty-icon {
  display: grid;
  place-items: center;
  width: 49px;
  height: 49px;
  margin-bottom: 14px;
  color: var(--customer-primary);
  background: #eaf7f8;
  border-radius: 15px;
}

.customer-detail-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(13, 30, 43, .53);
  backdrop-filter: blur(5px);
  animation: customerFadeIn .2s ease;
}

.customer-detail-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 560px;
  max-height: min(85vh, 760px);
  overflow-y: auto;
  padding: 26px;
  background: #fff;
  border: 1px solid rgba(255,255,255,.6);
  border-radius: 20px;
  box-shadow: 0 24px 80px rgba(0,0,0,.2);
  animation: customerModalIn .25s ease;
}

.customer-detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 15px;
  padding-bottom: 22px;
  border-bottom: 1px solid #edf1f4;
}

.customer-detail-header > div {
  display: grid;
  grid-template-columns: 49px minmax(0,1fr);
  align-items: center;
  column-gap: 13px;
  row-gap: 5px;
  min-width: 0;
}

.customer-detail-header .customer-card-avatar {
  grid-row: span 2;
  width: 49px;
  height: 49px;
}

.customer-detail-header h2 {
  overflow: hidden;
  margin: 0;
  color: #172b3a;
  font-size: 19px;
  font-weight: 800;
  text-overflow: ellipsis;
}

.customer-detail-header p {
  margin: 0;
  color: #758697;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.customer-detail-header > button {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 35px;
  height: 35px;
  color: #6d7f8e;
  background: #f2f5f7;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  transition: .2s;
}

.customer-detail-header > button:hover {
  color: #fff;
  background: #e26b6b;
}

.customer-detail-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 20px 0 26px;
}

.customer-detail-stats > div {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 17px;
  background: #f5f9fa;
  border: 1px solid #e9f0f2;
  border-radius: 12px;
}

.customer-detail-stats b {
  color: #087f8b;
  font-size: 24px;
  font-weight: 800;
}

.customer-detail-stats small {
  color: #758697;
  font-size: 11px;
}

.customer-detail-panel > h3 {
  margin: 0 0 14px;
  color: #172b3a;
  font-size: 14px;
  font-weight: 800;
}

.customer-order-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-bottom: 22px;
}

.customer-order-list > div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 15px 0;
  border-bottom: 1px solid #edf1f4;
}

.customer-order-list > div > span {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.customer-order-list > div > span b {
  color: #243849;
  font-size: 12px;
  font-weight: 800;
}

.customer-order-list > div > span small {
  color: #82919e;
  font-size: 11px;
  overflow-wrap: anywhere;
}

.customer-order-list > p {
  padding: 22px;
  color: #8796a3;
  background: #f6f9fa;
  border-radius: 12px;
  text-align: center;
  font-size: 12px;
}

.customer-detail-panel > button {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 43px;
  margin-top: 9px;
  padding: 10px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  transition: .2s;
}

.customer-detail-panel > button:first-of-type {
  color: #fff;
  background: var(--customer-primary, #159eaa);
  border: 1px solid var(--customer-primary, #159eaa);
}

.customer-detail-panel > button:first-of-type:hover {
  background: #087d89;
}

.customer-detail-panel > button.reward-claim-button {
  color: #087f8b;
  background: #eaf7f8;
  border: 1px solid #d9edef;
}

.customer-detail-panel > button.reward-claim-button:hover:not(:disabled) {
  color: #fff;
  background: #087d89;
}

.customer-detail-panel > button:disabled {
  color: #82949f;
  background: #f1f5f7;
  border-color: #e7edf0;
  cursor: not-allowed;
}

@keyframes customerFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes customerModalIn {
  from { opacity: 0; transform: translateY(12px) scale(.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 1100px) {
  .staff-customers-improved .customer-cards {
    grid-template-columns: repeat(2, minmax(0,1fr));
  }
}

@media (max-width: 650px) {
  .staff-customers-improved .customer-cards {
    grid-template-columns: 1fr;
    gap: 13px;
  }

  .staff-customers-improved .customer-card {
    min-height: 0;
    padding: 17px;
  }

  .staff-customers-improved .customers-search {
    max-width: none;
    min-height: 48px;
  }

  .customer-detail-backdrop {
    align-items: flex-end;
    padding: 0;
  }

  .customer-detail-panel {
    max-height: 90dvh;
    max-width: 100%;
    padding: 22px 18px;
    border-radius: 20px 20px 0 0;
    animation: customerModalMobile .25s ease;
  }

  @keyframes customerModalMobile {
    from { transform: translateY(30px); opacity: .7; }
    to { transform: translateY(0); opacity: 1; }
  }
}

@media (prefers-reduced-motion: reduce) {
  .staff-customers-improved *,
  .customer-detail-backdrop,
  .customer-detail-panel {
    animation: none !important;
    transition: none !important;
  }
}
`;

export default function Customers({
  customers = [],
  orders = [],
  query,
  setQuery,
  openWalkIn,
  onClaimReward,
  rewards = {},
  onNotifications,
  onProfile,
  unreadCount = 0,
}) {
  const [selected, setSelected] = useState(null);

  const visible = useMemo(() =>
    customers.filter(c =>
      `${c.name} ${c.phone} ${c.email || ''}`
        .toLowerCase()
        .includes((query || '').toLowerCase())
    ), [customers, query]);

  return (
    <div className="customers-page staff-customers-improved">
      <style>{styles}</style>

      <StaffAreaHeader
        title="Customers"
        subtitle="Contact and order history"
        onNotifications={onNotifications}
        onProfile={onProfile}
        unreadCount={unreadCount}
      />

      <div className="customers-desktop-heading">
        <PageHeading
          eyebrow="CUSTOMER MANAGEMENT"
          title="Customers"
          subtitle="Manage customer relationships, track orders, and monitor loyalty rewards."
        />
      </div>

      <div className="staff-search-bar">
        <label className="customers-search">
          <Icon name="search" size={17} />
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
          const claimed = Boolean(rewards[customer.id]);

          return (
            <article className="customer-card" key={customer.id}>
              <div className="customer-card-top">
                <span className="customer-card-avatar">
                  <Icon name="user" size={19} />
                </span>

                <div className="customer-card-identity">
                  <b>{customer.name}</b>
                  <small>
                    <Icon name="phone" size={12} />
                    {customer.phone || customer.email || '—'}
                  </small>
                </div>

                <span className="customer-active-pill">
                  <Icon name="package" size={12} />
                  {customer.activeOrders}
                </span>
              </div>

              <div className="customer-card-metrics">
                <div>
                  <Icon name="orders" size={17} />
                  <div>
                    <b>{customer.orderCount}</b>
                    <small>Total Orders</small>
                  </div>
                </div>

                <div>
                  <Icon name="clock" size={17} />
                  <div>
                    <b>{customer.activeOrders}</b>
                    <small>Active Orders</small>
                  </div>
                </div>
              </div>

              <div className="customer-reward-progress">
                <div>
                  <span>
                    {claimed ? 'Loyalty reward claimed' : 'Reward progress'}
                  </span>
                  <b>{progress}/10</b>
                </div>

                <span className="customer-reward-track">
                  <i style={{ width: `${progress * 10}%` }} />
                </span>
              </div>

              <div className="customer-card-buttons">
                <button
                  type="button"
                  className="customer-view-button"
                  onClick={() => setSelected(customer)}
                >
                  <Icon name="user" size={13} />
                  VIEW CUSTOMER
                </button>

                <button
                  type="button"
                  className="customer-new-order"
                  onClick={() => openWalkIn(customer)}
                >
                  <Icon name="plus" size={14} />
                  NEW ORDER
                </button>

                <button
                  type="button"
                  className={`customer-claim-button ${claimed ? 'claimed' : ''}`}
                  disabled={claimed || progress < 10}
                  onClick={() => onClaimReward(customer.id)}
                >
                  {claimed
                    ? <><Icon name="check" size={13} /> REWARD CLAIMED</>
                    : <><Icon name="gift" size={13} /> CLAIM REWARD</>}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length === 0 && (
        <div className="customer-empty">
          <span className="customer-empty-icon">
            <Icon name="users" size={22} />
          </span>
          <b>
            {customers.length ? 'No matching customers' : 'No customers yet'}
          </b>
          <span>
            {customers.length
              ? `No customers match "${query}". Try another search.`
              : 'Walk-in orders will appear here after customers register.'}
          </span>
        </div>
      )}

      {selected && (
        createPortal(
          <CustomerDetails
            customer={selected}
            orders={orders.filter(
              o => o.phone === selected.phone || o.customer === selected.name
            )}
            claimed={Boolean(rewards[selected.id])}
            onClaim={() => onClaimReward(selected.id)}
            onNewOrder={() => {
              const c = selected;
              setSelected(null);
              openWalkIn(c);
            }}
            onClose={() => setSelected(null)}
          />,
          document.body
        )
      )}
    </div>
  );
}

function CustomerDetails({
  customer,
  orders,
  claimed,
  onClaim,
  onNewOrder,
  onClose,
}) {
  return (
    <div
      className="customer-detail-backdrop"
      onMouseDown={e =>
        e.target === e.currentTarget && onClose()
      }
    >
      <section
        className="customer-detail-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-detail-title"
      >
        <header className="customer-detail-header">
          <div>
            <span className="customer-card-avatar">
              <Icon name="user" size={19} />
            </span>

            <h2 id="customer-detail-title">{customer.name}</h2>

            <p>{customer.phone || customer.email || '—'}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer details"
          >
            <Icon name="close" size={17} />
          </button>
        </header>

        <div className="customer-detail-stats">
          <div>
            <b>{customer.orderCount}</b>
            <small>Total orders</small>
          </div>

          <div>
            <b>{customer.activeOrders}</b>
            <small>Active bookings</small>
          </div>
        </div>

        <h3>Order history</h3>

        <div className="customer-order-list">
          {orders.length ? (
            orders.map(order => (
              <div key={order.id}>
                <span>
                  <b>{order.id}</b>
                  <small>
                    {order.service} &bull;{' '}
                    {new Date(order.createdAt).toLocaleDateString(
                      'en-PH',
                      {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }
                    )}
                  </small>
                </span>

                <StatusPill status={order.status} />
              </div>
            ))
          ) : (
            <p>No orders yet. Customer orders will appear here.</p>
          )}
        </div>

        <button
          type="button"
          onClick={onNewOrder}
        >
          <Icon name="plus" size={14} />
          NEW ORDER FOR THIS CUSTOMER
        </button>

        <button
          type="button"
          className={`reward-claim-button ${claimed ? 'claimed' : ''}`}
          disabled={claimed || customer.orderCount < 10}
          onClick={onClaim}
        >
          {claimed ? (
            <>
              <Icon name="check" size={14} />
              REWARD CLAIMED
            </>
          ) : (
            <>
              <Icon name="gift" size={14} />
              MARK REWARD AS CLAIMED
            </>
          )}
        </button>
      </section>
    </div>
  );
}
