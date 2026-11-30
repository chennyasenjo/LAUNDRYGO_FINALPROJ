import { useMemo, useState } from 'react';
import { PageHeading, StatusPill } from './StaffUi';
import StaffAreaHeader from './StaffAreaHeader';
import Icon from './Icon';

/**
 * Queue — displays orders using unified admin status strings.
 *
 * Tab ↔ status mapping:
 *   Pending    → "Pending Approval"
 *   Accepted   → "Received"
 *   Processing → Weighed | Paid | Washing | Drying | Folding
 *   Ready      → "Ready for Pickup"
 *   Completed  → "Released"
 *   Rejected   → "Rejected"
 */

const TABS = [
  { key: 'All',        label: 'All',        statuses: null                                                },
  { key: 'Pending',    label: 'Pending',    statuses: ['Pending Approval']                              },
  { key: 'Accepted',   label: 'Accepted',   statuses: ['Received']                                       },
  { key: 'Processing', label: 'Processing', statuses: ['Weighed', 'Paid', 'Washing', 'Drying', 'Folding'] },
  { key: 'Ready',      label: 'Ready',      statuses: ['Ready for Pickup']                               },
  { key: 'Completed',  label: 'Completed',  statuses: ['Released']                                       },
  { key: 'Rejected',   label: 'Rejected',   statuses: ['Rejected']                                       },
];

const STAGES = ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding', 'Ready for Pickup', 'Released'];

export default function Queue({
  orders = [], query, setQuery, setSelected, openWalkIn,
  updateOrder, go, flash, onNotifications, onProfile, unreadCount = 0,
}) {
  const [tab,          setTab]          = useState('All');
  const [rejectTarget, setRejectTarget] = useState(null);

  const matching = useMemo(() => {
    const q = (query || '').toLowerCase();
    if (!q) return orders;
    return orders.filter(o =>
      `${o.id} ${o.customer} ${o.service}`.toLowerCase().includes(q)
    );
  }, [orders, query]);

  const currentTab = TABS.find(t => t.key === tab);
  const visible = currentTab?.key === 'All'
    ? matching
    : matching.filter(o => currentTab?.statuses?.includes(o.status));

  const count = tabKey => {
    const targetTab = TABS.find(t => t.key === tabKey);
    if (targetTab?.key === 'All') return orders.length;
    return orders.filter(o => targetTab?.statuses?.includes(o.status)).length;
  };

  return (
    <div className="orders-page staff-queue-improved">
      <StaffAreaHeader
        title="Laundry Orders"
        subtitle={`${orders.length} bookings`}
        action="New"
        onAction={openWalkIn}
        onNotifications={onNotifications}
        onProfile={onProfile}
        unreadCount={unreadCount}
      />
      <div className="orders-desktop-heading">
        <PageHeading
          eyebrow="ORDER WORKSPACE"
          title="Laundry Orders"
          subtitle="Review bookings and keep every order moving."
          action={
            <button type="button" className="button button-primary" onClick={openWalkIn}>
              <Icon name="plus" size={15} /> New Walk-in Order
            </button>
          }
        />
      </div>

      <div className="orders-content">
        <div className="staff-search-bar">
          <label className="orders-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              aria-label="Search orders by ID, customer, or service"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search ID, customer or service…"
            />
          </label>
        </div>

        <div className="orders-status-tabs" role="group" aria-label="Filter orders by status">
          {TABS.map(t => (
            <button
              type="button"
              key={t.key}
              aria-pressed={tab === t.key}
              aria-label={`${t.label}${count(t.key) ? `, ${count(t.key)} orders` : ''}`}
              className={tab === t.key ? 'selected' : ''}
              onClick={() => setTab(t.key)}
            >
              <Icon name={
                t.key === 'Pending' ? 'clock' :
                t.key === 'Accepted' ? 'check' :
                t.key === 'Processing' ? 'package' :
                t.key === 'Ready' ? 'pickup' :
                t.key === 'Completed' ? 'check' : 'close'
              } size={14} />
              {t.label}
              {count(t.key) > 0 && <i>{count(t.key)}</i>}
            </button>
          ))}
        </div>

        <div className="staff-orders-grid orders-card-list" aria-live="polite">
          {visible.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              onDetails={() => setSelected(order)}
              onAccept={() => {
                const result = updateOrder(order.id, { acceptIt: true });
                if (result?.ok) flash('Order accepted.');
              }}
              onReject={() => setRejectTarget(order)}
              onAdvance={() => { updateOrder(order.id, { advanceIt: true }); }}
              onRelease={() => go('pickup')}
            />
          ))}
        </div>

        {visible.length === 0 && (
          <div className="orders-empty">
            <Icon name="package" size={48} />
            <p>No {tab.toLowerCase()} bookings found.</p>
          </div>
        )}
      </div>

      <button type="button" className="orders-fab" onClick={openWalkIn} aria-label="New walk-in order">
        <Icon name="plus" size={22} />
      </button>

      {rejectTarget && (
        <RejectOrder
          order={rejectTarget}
          onCancel={() => setRejectTarget(null)}
          onConfirm={(reason, note) => {
            const result = updateOrder(rejectTarget.id, {
              rejectIt:        true,
              rejectReason:    reason,
              rejectNote:      note,
              rejectReasonText: note,
            });
            setRejectTarget(null);
            if (result?.ok) flash('Booking rejected.');
          }}
        />
      )}
    </div>
  );
}

/* ─── Single order card ─────────────────────────────── */
function OrderCard({ order, onDetails, onAccept, onReject, onAdvance, onRelease }) {
  const currentIndex = Math.max(0, STAGES.indexOf(order.status));
  const isPending    = order.status === 'Pending Approval';
  const isReady      = order.status === 'Ready for Pickup';
  const isCompleted  = order.status === 'Released';
  const isRejected   = order.status === 'Rejected';

  // Steps that require opening the detail drawer (weight or payment confirmation)
  const requiresDrawer = ['Received', 'Weighed'].includes(order.status);

  const nextStage = STAGES[Math.min(currentIndex + 1, STAGES.length - 1)];

  const weightDisplay = order.weight ? `${order.weight} kg` :
    order.estWeight ? `~${order.estWeight} kg (est.)` : 'Not yet weighed';

  const note =
    isPending   ? 'New booking — review and accept to begin processing.' :
    isCompleted ? 'Laundry released; order completed.' :
    isReady     ? 'Ready for pickup. Scan the QR to release.' :
    order.status === 'Received'  ? 'Order received; confirm weight before processing.' :
    order.status === 'Weighed'   ? 'Weight confirmed — confirm payment to continue.' :
    `${order.status} is in progress.`;

  return (
    <article className="order-design-card" data-status={order.status}>
      <div className="order-design-head">
        <div>
          <b className="order-design-id">#{order.id}</b>
          <span>{order.customer}</span>
        </div>
        <StatusPill status={order.status} />
      </div>

      <div className="order-design-info">
        <span><Icon name="package"  size={13} /> {order.service}</span>
        <span><Icon name="weight"   size={13} /> {weightDisplay}</span>
        <span><Icon name="calendar" size={13} /> {new Date(order.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</span>
        <strong>
          ₱{order.total}
          <small> | {order.payment.state === 'paid' ? `Paid (${order.payment.method})` : 'Unpaid'}</small>
        </strong>
      </div>

      {!isPending && (
        <div className={`order-stage-note ${(isReady || isCompleted) ? 'success' : ''}`}>
          <span><Icon name={isReady ? 'clock' : 'check'} size={14} /></span>
          <p>{note}</p>
        </div>
      )}

      {!isPending && !isRejected && (
        <div className={`order-stage-grid ${isCompleted ? 'all-complete' : ''}`}>
          {STAGES.map((stage, i) => (
            <div
              key={stage}
              className={`order-stage ${i < currentIndex ? 'complete' : ''} ${i === currentIndex ? 'current' : ''}`}
            >
              <span>{(i < currentIndex || isCompleted) ? <Icon name="check" size={11} /> : null}</span>
              <small>{stage === 'Ready for Pickup' ? <>Ready for<br />Pickup</> : stage}</small>
            </div>
          ))}
        </div>
      )}

      <div className={`order-design-actions ${isPending ? 'pending-actions' : ''} ${isReady ? 'ready-actions' : ''}`}>
        {isPending ? (
          <>
            <button className="order-details-button" onClick={onDetails}>DETAILS</button>
            <button className="order-reject-button"  onClick={onReject}>REJECT</button>
            <button className="order-accept-button"  onClick={onAccept}>ACCEPT</button>
          </>
        ) : isReady ? (
          <>
            <button className="order-details-button" onClick={onDetails}>DETAILS</button>
            <button className="order-scan-button"    onClick={onRelease}>
              <Icon name="pickup" size={14} /> SCAN QR / RELEASE
            </button>
          </>
        ) : isCompleted || isRejected ? (
          <button className="order-record-button" onClick={onDetails}>VIEW RECORD</button>
        ) : (
          <>
            <button className="order-details-button" onClick={onDetails}>DETAILS</button>
            <button className="order-advance-button" onClick={requiresDrawer ? onDetails : onAdvance}>
              {order.status === 'Received' ? (
                <><Icon name="weight" size={13} /> WEIGH LAUNDRY</>
              ) : order.status === 'Weighed' ? (
                <><Icon name="cash" size={13} /> CONFIRM PAYMENT</>
              ) : (
                `UPDATE: ${nextStage.toUpperCase()}`
              )}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

/* ─── Reject dialog ─────────────────────────────────── */
const REJECT_REASONS = [
  'Fully booked on that date',
  'Service not available',
  'Drop-off slot unavailable',
  'Outside service area',
  'Other',
];

function RejectOrder({ order, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  const [notes,  setNotes]  = useState('');
  const [errors, setErrors] = useState({});

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!reason) errs.reason = 'Choose a reason.';
    if (reason === 'Other' && notes.trim().length < 5)
      errs.notes = 'Please explain (at least 5 characters).';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onConfirm(reason, reason === 'Other' ? notes.trim() : '');
  }

  return (
    <div className="release-backdrop" onMouseDown={e => e.target === e.currentTarget && onCancel()}>
      <form className="release-dialog" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="reject-order-title">
        <button type="button" className="release-close" onClick={onCancel} aria-label="Close reject booking dialog">
          <Icon name="close" size={15} />
        </button>
        <span className="eyebrow">BOOKING REVIEW</span>
        <h2 id="reject-order-title">Reject booking</h2>
        <p>Choose a reason for <strong>#{order.id}</strong>. This will be saved with the booking.</p>

        <select
          className={`reject-reason-select${errors.reason ? ' has-error' : ''}`}
          value={reason}
          onChange={e => { setReason(e.target.value); setErrors(x => ({ ...x, reason: '' })); }}
          required
        >
          <option value="">Select a reason</option>
          {REJECT_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        {errors.reason && <p className="field-error">{errors.reason}</p>}

        {reason === 'Other' && (
          <>
            <textarea
              className={`reject-reason-note${errors.notes ? ' has-error' : ''}`}
              value={notes}
              onChange={e => { setNotes(e.target.value); setErrors(x => ({ ...x, notes: '' })); }}
              placeholder="Briefly explain the reason (required)"
              rows="3"
              maxLength={200}
            />
            {errors.notes && <p className="field-error">{errors.notes}</p>}
          </>
        )}

        <button className="button button-primary release-confirm" type="submit">
          CONFIRM REJECTION
        </button>
        <button type="button" className="release-cancel" onClick={onCancel}>Cancel</button>
      </form>
    </div>
  );
}
