import { useState } from 'react';
import { StatusPill } from './StaffUi';
import Icon from './Icon';

/**
 * OrderManage — detail drawer.
 *
 * Uses the unified admin status/stage vocabulary.
 * All mutations go through the onUpdate(id, changes) callback which
 * routes to the correct adminService function in StaffLayout.
 */

const STAGES = [
  'Received', 'Weighed', 'Paid',
  'Washing', 'Drying', 'Folding',
  'Ready for Pickup', 'Released',
];

const REJECT_REASONS = [
  'Fully booked on that date',
  'Service not available',
  'Drop-off slot unavailable',
  'Outside service area',
  'Other',
];

export default function OrderManage({ order, onClose, onUpdate, flash }) {
  const [weight,       setWeight]       = useState(order.estWeight || 1);
  const [payMethod,    setPayMethod]    = useState('Cash');
  const [payRef,       setPayRef]       = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNote,   setRejectNote]   = useState('');
  const [errors,       setErrors]       = useState({});

  const currentIndex = STAGES.indexOf(order.status);
  const nextStage    = currentIndex >= 0 && currentIndex < STAGES.length - 1
    ? STAGES[currentIndex + 1]
    : null;

  const isPending   = order.status === 'Pending Approval';
  const isReceived  = order.status === 'Received';
  const isWeighed   = order.status === 'Weighed';
  const isDone      = ['Released', 'Rejected'].includes(order.status);
  const pricePerKg  = order.pricePerKg || 0;
  const amount      = Math.round(Number(weight) * pricePerKg * 100) / 100;

  /* ── Validation helpers ── */
  function validateWeight() {
    const v = String(weight).trim();
    if (!v || isNaN(Number(v))) return 'Enter the weight in kg (e.g. 4.5).';
    if (Number(v) <= 0)         return 'Weight must be more than 0 kg.';
    if (Number(v) > 50)         return 'Weight must be 50 kg or less.';
    return '';
  }

  function validatePayment() {
    const e = {};
    if (!['Cash', 'GCash', 'Maya'].includes(payMethod)) e.payMethod = 'Choose a payment method.';
    if (payMethod !== 'Cash') {
      if (!payRef.trim()) e.payRef = 'Enter the reference number.';
      else if (!/^[A-Za-z0-9-]{6,20}$/.test(payRef.trim())) e.payRef = 'Use 6–20 letters, numbers or dashes.';
    }
    return e;
  }

  /* ── Accept ── */
  async function handleAccept() {
    const result = await onUpdate(order.id, { acceptIt: true });
    if (!result?.ok) return;
    onClose();
  }

  /* ── Reject ── */
  function handleReject() {
    const e = {};
    if (!rejectReason) e.rejectReason = 'Choose a reason.';
    if (rejectReason === 'Other' && rejectNote.trim().length < 5)
      e.rejectNote = 'Please explain (at least 5 characters).';
    if (Object.keys(e).length) { setErrors(e); return; }
    const result = onUpdate(order.id, {
      rejectIt:         true,
      rejectReason,
      rejectNote:       rejectReason === 'Other' ? rejectNote.trim() : '',
      rejectReasonText: rejectReason === 'Other' ? rejectNote.trim() : '',
    });
    if (!result?.ok) return;
    flash('Booking rejected with reason.');
    onClose();
  }

  /* ── Confirm weight (Received → Weighed) ── */
  function handleConfirmWeight() {
    const err = validateWeight();
    if (err) { setErrors({ weight: err }); return; }
    const result = onUpdate(order.id, { weightKg: Number(weight) });
    if (!result?.ok) return;
    flash(`Final weight confirmed: ${weight} kg.`);
  }

  /* ── Confirm payment (Weighed → Paid) ── */
  function handleConfirmPayment() {
    const e = validatePayment();
    if (Object.keys(e).length) { setErrors(e); return; }
    const result = onUpdate(order.id, {
      confirmPayIt:   true,
      paymentMethod:  payMethod,
      paymentAmount:  order.total,
      paymentRef:     payRef.trim(),
    });
    if (!result?.ok) return;
    flash(`Payment confirmed via ${payMethod}.`);
  }

  /* ── Advance to next stage (Paid and beyond) ── */
  function handleAdvance() {
    const result = onUpdate(order.id, { advanceIt: true });
    if (result?.ok && nextStage) flash(`Order moved to ${nextStage}.`);
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section className="order-drawer" data-order-status={order.status} role="dialog" aria-modal="true" aria-labelledby="order-drawer-title">
        <header className="drawer-header">
          <div>
            <span className="eyebrow">BOOKING DETAILS</span>
            <h2 id="order-drawer-title">#{order.id}</h2>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close">
            <Icon name="close" size={17} />
          </button>
        </header>

        <div className="drawer-body">
          <StatusPill status={order.status} />

          {/* ── Customer & order summary ── */}
          <div className="drawer-card">
            <div className="drawer-card-heading">
              <span>
                <b>{order.customer}</b>
                <small>
                  {order.phone ? `${order.phone} · ` : ''}
                  {new Date(order.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                </small>
              </span>
              <span className="customer-avatar">
                {order.customer.split(' ').map(n => n[0]).slice(0, 2).join('')}
              </span>
            </div>
            <div className="info-line"><span>Service</span><b>{order.service}</b></div>
            <div className="info-line">
              <span>Weight</span>
              <b>{order.weight ? `${order.weight} kg` : order.estWeight ? `~${order.estWeight} kg (est.)` : '—'}</b>
            </div>
            <div className="info-line"><span>Price per kg</span><b>₱{pricePerKg}</b></div>
            <div className="info-line"><span>Total</span><b>₱{order.total}</b></div>
            <div className="info-line">
              <span>Payment</span>
              <b>
                {order.payment.state === 'paid'
                  ? `Paid via ${order.payment.method}`
                  : order.payment.state === 'pending'
                    ? `Pending (${order.payment.method})`
                    : 'Unpaid'}
              </b>
            </div>
            {order.rejectReason && (
              <div className="info-line"><span>Rejection reason</span><b>{order.rejectReason}</b></div>
            )}
          </div>

          {/* ── Progress timeline ── */}
          <div className="drawer-section-title">
            <b>Order progress</b>
          </div>
          <div className="timeline">
            {STAGES.map((stage, i) => (
              <div
                key={stage}
                className={`timeline-step ${i < currentIndex || order.status === 'Released' ? 'done' : ''} ${i === currentIndex && !isDone ? 'current' : ''}`}
              >
                <span>
                  {(i < currentIndex || order.status === 'Released')
                    ? <Icon name="check" size={12} />
                    : i === currentIndex && !isDone
                      ? <Icon name="clock" size={11} />
                      : null}
                </span>
                <div>
                  <b>{stage}</b>
                  <small>
                    {(i < currentIndex || order.status === 'Released') ? 'Completed'
                      : i === currentIndex && !isDone ? 'Current stage'
                        : 'Not started'}
                  </small>
                </div>
              </div>
            ))}
          </div>

          {/* ── Contextual action forms ── */}

          {/* Reject reason (while pending) */}
          {isPending && (
            <div className="weight-entry">
              <label htmlFor="reject-reason">Reason if rejecting</label>
              <select
                id="reject-reason"
                className={errors.rejectReason ? 'has-error' : ''}
                value={rejectReason}
                onChange={e => { setRejectReason(e.target.value); setErrors(x => ({ ...x, rejectReason: '' })); }}
              >
                <option value="">Select reason (required to reject)</option>
                {REJECT_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              {errors.rejectReason && <p className="field-error">{errors.rejectReason}</p>}

              {rejectReason === 'Other' && (
                <>
                  <label htmlFor="reject-note" style={{ marginTop: 8 }}>Explain (required)</label>
                  <input
                    id="reject-note"
                    className={errors.rejectNote ? 'has-error' : ''}
                    value={rejectNote}
                    onChange={e => { setRejectNote(e.target.value); setErrors(x => ({ ...x, rejectNote: '' })); }}
                    placeholder="Briefly explain…"
                    maxLength={200}
                  />
                  {errors.rejectNote && <p className="field-error">{errors.rejectNote}</p>}
                </>
              )}
            </div>
          )}

          {/* Weight entry (at Received) */}
          {isReceived && (
            <div className="weight-entry">
              <label htmlFor="final-weight">Confirm final weight (kg)</label>
              <input
                id="final-weight"
                type="number"
                className={errors.weight ? 'has-error' : ''}
                value={weight}
                onChange={e => { setWeight(e.target.value); setErrors(x => ({ ...x, weight: '' })); }}
                min="0.1"
                step="0.1"
              />
              {errors.weight
                ? <p className="field-error">{errors.weight}</p>
                : <small>Calculated amount: ₱{amount}</small>}
            </div>
          )}

          {/* Payment confirmation (at Weighed) */}
          {isWeighed && (
            <div className="weight-entry">
              <label htmlFor="pay-method">Payment method</label>
              <select
                id="pay-method"
                className={errors.payMethod ? 'has-error' : ''}
                value={payMethod}
                onChange={e => { setPayMethod(e.target.value); setErrors(x => ({ ...x, payMethod: '', payRef: '' })); }}
              >
                <option>Cash</option>
                <option>GCash</option>
                <option>Maya</option>
              </select>
              {errors.payMethod && <p className="field-error">{errors.payMethod}</p>}

              {payMethod !== 'Cash' && (
                <>
                  <label htmlFor="pay-ref" style={{ marginTop: 8 }}>Reference number</label>
                  <input
                    id="pay-ref"
                    className={errors.payRef ? 'has-error' : ''}
                    value={payRef}
                    onChange={e => { setPayRef(e.target.value); setErrors(x => ({ ...x, payRef: '' })); }}
                    placeholder="6–20 characters"
                    maxLength={20}
                  />
                  {errors.payRef && <p className="field-error">{errors.payRef}</p>}
                </>
              )}
              <small>Amount due: ₱{order.total}</small>
            </div>
          )}
        </div>

        {/* ── Footer actions ── */}
        <footer className="drawer-footer">
          {isPending ? (
            <>
              <button
                className="button button-danger-ghost"
                disabled={!rejectReason}
                onClick={handleReject}
              >
                Reject booking
              </button>
              <button className="button button-primary" onClick={handleAccept}>
                Accept booking
              </button>
            </>
          ) : isDone ? (
            <button className="button button-secondary full-button" onClick={onClose}>
              Close record
            </button>
          ) : isReceived ? (
            <button className="button button-primary full-button" onClick={handleConfirmWeight}>
              Confirm final weight <Icon name="arrow" size={14} />
            </button>
          ) : isWeighed ? (
            <button className="button button-primary full-button" onClick={handleConfirmPayment}>
              Confirm payment <Icon name="arrow" size={14} />
            </button>
          ) : nextStage ? (
            <button className="button button-primary full-button" onClick={handleAdvance}>
              Update to {nextStage} <Icon name="arrow" size={14} />
            </button>
          ) : (
            <button className="button button-secondary full-button" onClick={onClose}>Close</button>
          )}
        </footer>
      </section>
    </div>
  );
}
