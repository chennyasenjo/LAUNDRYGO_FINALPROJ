import React from 'react';
import { Metric, StatusPill } from './StaffUi';
import Icon from './Icon';

/**
 * Dashboard — uses the unified admin status vocabulary:
 *   "Pending Approval" (old "Pending")
 *   "Ready for Pickup" (old "Ready")
 *   Processing stages: Received, Weighed, Paid, Washing, Drying, Folding
 */
export default function Dashboard({ orders = [], go, setSelected, openWalkIn, notifications = [] }) {
  const today    = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const pending  = orders.filter(o => o.status === 'Pending Approval').length;
  const ready    = orders.filter(o => o.status === 'Ready for Pickup').length;
  const active   = orders.filter(o => ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding'].includes(o.status)).length;
  const unread   = notifications.filter(n => n.unread).length;

  // Needs attention: pending approval first, then orders ready for pickup
  const needsAttention = [
    ...orders.filter(o => o.status === 'Pending Approval'),
    ...orders.filter(o => o.status === 'Ready for Pickup'),
  ].slice(0, 4);

  return (
    <div className="staff-dashboard-page">
      <section className="staff-dashboard-hero">
        <div className="staff-dashboard-hero-top">
          <span className="staff-dashboard-logo"><Icon name="brand" size={25} /></span>
          <div className="staff-dashboard-greeting">
            <small>STAFF WORKSPACE</small>
            <h1>Staff dashboard</h1>
          </div>
          <button aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`} className="dashboard-bell" onClick={() => go('notifications')}>
            <Icon name="bell" size={19} />
            {unread > 0 && <span className="notification-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
          </button>
        </div>
        <div className="staff-shift-strip">
          <div><small>Workspace</small><b>Counter operations</b></div>
          <span>STAFF</span>
        </div>
        <span className="dashboard-orb dashboard-orb-one" />
        <span className="dashboard-orb dashboard-orb-two" />
      </section>

      <div className="staff-dashboard-inner">
        <div className="metric-grid staff-count-grid">
          <Metric icon="orders" tone="blue"   label="Orders Today" value={todayOrders.length} note="Booked today" />
          <Metric icon="clock"  tone="orange"  label="Pending"      value={pending}            note="Needs review" />
          <Metric icon="check"  tone="green"   label="Ready"        value={ready}              note="For pickup" />
        </div>

        <section className="staff-quick-section">
          <div className="staff-reference-section-title">QUICK ACTIONS</div>
          <div className="staff-reference-quick-grid">
            <button onClick={openWalkIn}>
              <span className="reference-action-icon aqua"><Icon name="plus" size={21} /></span>
              <b>New walk-in</b>
              <small>Create a counter order</small>
            </button>
            <button onClick={() => go('pickup')}>
              <span className="reference-action-icon green"><Icon name="pickup" size={21} /></span>
              <b>Scan pickup QR</b>
              <small>Validate and release</small>
            </button>
          </div>
        </section>

        <section className="staff-attention-section">
          <div className="staff-attention-heading">
            <b>NEEDS ATTENTION</b>
            <button onClick={() => go('orders')}>View all <Icon name="arrow" size={13} /></button>
          </div>
          <div className="staff-attention-list">
            {needsAttention.map(order => (
              <button key={order.id} onClick={() => setSelected(order)}>
                <span className="attention-order-icon"><Icon name="orders" size={16} /></span>
                <span className="attention-order-info">
                  <b>#{order.id}</b>
                  <small>{order.customer} · {order.service}</small>
                </span>
                <StatusPill status={order.status} />
              </button>
            ))}
            {needsAttention.length === 0 && (
              <p className="staff-no-attention">No orders need attention right now.</p>
            )}
          </div>
        </section>

        <section className="staff-today-summary">
          <b>Today's summary</b>
          <span>{todayOrders.length} orders today</span>
          <div>
            <span><Icon name="clock"   size={14} /> {pending} pending</span>
            <span><Icon name="package" size={14} /> {active} in progress</span>
            <span><Icon name="check"   size={14} /> {ready} ready</span>
          </div>
        </section>
      </div>
    </div>
  );
}
