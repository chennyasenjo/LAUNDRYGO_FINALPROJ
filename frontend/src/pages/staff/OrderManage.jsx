import { useEffect, useRef, useState } from 'react';
import { Icon as PictureIcon } from '../../components/shared/PortalIcon.jsx';
import PaymentReferenceCallout from '../../components/shared/PaymentReferenceCallout.jsx';
import OrderPickupBreakdown from '../../components/shared/OrderPickupBreakdown.jsx';
import { fmtDateTime, peso, validatePaymentForm, validateReject, validateWeight } from '../../services/adminService.js';
import usePublicShopSettings from '../../hooks/usePublicShopSettings.js';

const FLOW = ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding', 'Ready for Pickup', 'Released'];
const REASONS = ['Fully booked on that date', 'Service not available', 'Drop-off slot unavailable', 'Outside service area', 'Other'];

export default function OrderManage({ order, onClose, onUpdate, flash, canApproveBookings }) {
  const { settings } = usePublicShopSettings();
  const maximumWeightKg = Number(settings?.bookingRules?.maximumWeightKg ?? 50);
  const [weight, setWeight] = useState(order.weight ? String(order.weight) : '');
  const [method, setMethod] = useState(order.payment?.method === 'Cash' ? 'Cash' : 'GCash');
  const [amount, setAmount] = useState(String(order.total));
  const [reference, setReference] = useState(order.payment?.reference || '');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedWeightOrderId, setSavedWeightOrderId] = useState(null);
  const savingRef = useRef(false);

  const currentIndex = FLOW.indexOf(order.status);
  const next = currentIndex >= 0 ? FLOW[currentIndex + 1] : null;
  const hasFinalWeight = Number(order.weight) > 0 || savedWeightOrderId === order.id;
  const canAdvance = Boolean(next)
    && next !== 'Released'
    && !['Pending Approval', 'Received', 'Weighed', 'Ready for Pickup'].includes(order.status);
  const canAdvanceActive = canAdvance && hasFinalWeight && order.payment?.state === 'paid';
  const weightError = validateWeight(weight, maximumWeightKg);
  const paymentErrors = validatePaymentForm({ method, amount, reference }, order, []);
  const rejectErrors = validateReject({ reason, note });
  const showError = (key, error) => ((touched[key] || submitted) && error) || serverErrors[key] || '';

  useEffect(() => {
    const closeOnEscape = event => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  async function run(changes, message) {
    if (savingRef.current) return { ok: false, error: 'Please wait for the current order update to finish.' };
    savingRef.current = true;
    setSaving(true);
    let result;
    try {
      result = await onUpdate(order.id, changes);
    } catch (error) {
      result = { ok: false, error: error.message || 'The order could not be updated.' };
    }
    if (result?.ok) {
      setServerErrors({});
      if (message) flash(result.message || message);
    } else if (result?.errors) {
      setServerErrors(result.errors);
    } else {
      flash(result?.error || 'The order could not be updated.');
    }
    savingRef.current = false;
    setSaving(false);
    return result;
  }

  async function saveWeight(event) {
    event.preventDefault();
    setSubmitted(true);
    if (weightError) return;
    if ((await run({ weightKg: Number(weight) }, 'Final weight saved.')).ok) {
      setSubmitted(false);
      setSavedWeightOrderId(order.id);
    }
  }

  async function savePayment(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(paymentErrors).length) return;
    const result = await run({
      confirmPayIt: true,
      paymentMethod: method,
      paymentAmount: Number(amount),
      paymentRef: reference.trim(),
    }, 'Payment confirmed.');
    if (result?.ok) setSubmitted(false);
  }

  async function reject(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(rejectErrors).length) return;
    const result = await run({ rejectIt: true, rejectReason: reason, rejectNote: note.trim() }, 'Booking rejected.');
    if (result?.ok) setSubmitted(false);
  }

  async function updateStage() {
    if (!next || next === 'Released') return;
    await run({ advanceIt: true }, `Order moved to ${next}.`);
  }

  async function releaseWalkInOrder() {
    if (order.source !== 'walk_in' || order.status !== 'Ready for Pickup') return;
    const token = localStorage.getItem('laundrygo_token');
    try {
      const response = await fetch(`/api/staff/orders/${encodeURIComponent(order.id)}/release`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        flash(data.message || 'Walk-in order released successfully.');
        onClose();
        window.location.reload(); // Refresh to show updated status
      } else {
        flash(data.error || 'Failed to release order.');
      }
    } catch (error) {
      flash('Failed to release order. Please try again.');
    }
  }

  const paymentStatus = order.payment?.state === 'paid'
    ? 'Paid'
    : order.payment?.state === 'pending' ? 'Pending Verification' : order.weight ? 'Unpaid' : 'Not weighed yet';

  return (
    <div className="st-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="st-dialog st-order-dialog" role="dialog" aria-modal="true" aria-labelledby="st-order-title">
        <header className="st-dialog-heading st-order-heading">
          <div className="st-order-heading-copy">
            <p className="st-eyebrow">ORDER DETAILS</p>
            <h2 id="st-order-title">Order #{order.id}</h2>
            <p className="st-order-subtitle">{order.customer} · {order.service}</p>
            <div className="st-order-badges">
              <span className={`st-status st-status--${order.status.toLowerCase().replaceAll(' ', '-')}`}>{order.status}</span>
              <span className={`st-order-badge st-order-badge--${order.payment?.state || 'unpaid'}`}>{paymentStatus}</span>
              <span className="st-order-badge">{order.weight ? `${order.weight} kg final` : `~${order.estWeight || '—'} kg estimated`}</span>
            </div>
          </div>
          <div className="st-order-heading-actions">
            <strong className="st-order-total">{order.weight ? '' : '~'}₱{Number(order.total || 0).toFixed(2)}</strong>
            <button type="button" className="st-icon-button" onClick={onClose} aria-label="Close order details"><PictureIcon name="x" size={18} /></button>
          </div>
        </header>

        <div className="st-order-dialog-content">
          <ol className="st-order-stepper">{FLOW.map((stage, index) => {
          const isDone = order.status === 'Released' || index < currentIndex;
          const isCurrent = order.status !== 'Released' && index === currentIndex;
          return (
            <li key={stage} className={`${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}>
              <span aria-hidden="true" />
              <small>{stage}</small>
            </li>
          );
          })}</ol>

        <div className="st-order-layout">
          <div className="st-order-actions">
            <section className="st-form-section st-order-change-status">
              <h3>Change status</h3>
              <div className="st-order-step-info">
                <div><span>Current step</span><strong>{order.status}</strong></div>
                <div>
                  <span>Next step</span>
                  <strong>{order.status === 'Ready for Pickup' ? 'Pickup verification' : next || (order.status === 'Pending Approval' ? 'After approval' : 'Complete')}</strong>
                </div>
              </div>
              {order.status === 'Ready for Pickup' && (
                <>
                  {order.source === 'walk_in' ? (
                    <p className="st-callout">
                      This is a walk-in order. Use the Release Order button below to manually release the order.
                    </p>
                  ) : (
                    <p className="st-callout">
                      Payment must be confirmed before release. Use Scan to verify the customer QR code.
                    </p>
                  )}
                </>
              )}
              {order.status === 'Received' && (
                <p className="st-order-workflow-note">Record the final weight first, then confirm payment before advancing the order.</p>
              )}
              {order.status === 'Weighed' && order.payment?.state !== 'paid' && (
                <p className="st-order-workflow-note">Confirm payment before advancing the order.</p>
              )}
              {order.status === 'Pending Approval' && (
                <p className="st-order-workflow-note">Review this booking before it can enter the order workflow.</p>
              )}
              {canAdvance && (
                <button
                  type="button"
                  className={`st-button ${canAdvanceActive ? 'st-button--primary' : 'st-button--workflow-muted'}`}
                  disabled={saving}
                  onClick={updateStage}
                >
                  {saving ? 'Advancing…' : 'Advance to Next Stage'}
                </button>
              )}
              {order.status === 'Ready for Pickup' && order.source === 'walk_in' && order.payment?.state === 'paid' && (
                <button
                  type="button"
                  className="st-button st-button--primary"
                  disabled={saving}
                  onClick={releaseWalkInOrder}
                >
                  {saving ? 'Releasing…' : 'Release Order'}
                </button>
              )}
            </section>

            {order.status === 'Pending Approval' && (
              <section className="st-form-section">
                <h3>Review booking</h3>
                <form onSubmit={reject} noValidate>
                  <label className="st-field">Reason for rejection
                    <select value={reason} onChange={event => setReason(event.target.value)} onBlur={() => setTouched(state => ({ ...state, reason: true }))}>
                      <option value="">Select a reason</option>{REASONS.map(item => <option key={item}>{item}</option>)}
                    </select>
                    {showError('reason', rejectErrors.reason) && <small className="st-error">{showError('reason', rejectErrors.reason)}</small>}
                  </label>
                  {reason === 'Other' && <label className="st-field">Explain the reason
                    <input value={note} maxLength={200} onChange={event => setNote(event.target.value)} onBlur={() => setTouched(state => ({ ...state, note: true }))} />
                    {showError('note', rejectErrors.note) && <small className="st-error">{showError('note', rejectErrors.note)}</small>}
                  </label>}
                </form>
                {canApproveBookings === false && <p className="st-error" role="status">Your account does not have permission to accept or reject bookings. Ask the owner to enable booking approvals.</p>}
                {canApproveBookings === null && <p className="st-muted" role="status">Checking booking approval permission…</p>}
                <div className="st-button-row">
                  <button type="button" className="st-button st-button--danger" disabled={saving || canApproveBookings !== true} onClick={reject}>Reject booking</button>
                  <button type="button" className="st-button st-button--primary" disabled={saving || canApproveBookings !== true} onClick={() => run({ acceptIt: true }, 'Booking accepted.')}>{saving ? 'Saving…' : 'Accept booking'}</button>
                </div>
              </section>
            )}

            <section className="st-form-section">
              <h3>Final weight</h3>
              {order.status === 'Received' ? (
                <form onSubmit={saveWeight} noValidate>
                  <label className="st-field">Weight (kg)
                    <span className="st-order-input-suffix">
                      <input inputMode="decimal" type="number" min="0.5" max={maximumWeightKg} step="0.1" value={weight} onChange={event => setWeight(event.target.value)} onBlur={() => setTouched(state => ({ ...state, weight: true }))} />
                      <span aria-hidden="true">kg</span>
                    </span>
                    {showError('weight', weightError) && <small className="st-error">{showError('weight', weightError)}</small>}
                  </label>
                  <button
                    type="submit"
                    className={`st-button ${hasFinalWeight ? 'st-button--workflow-muted' : 'st-button--primary'}`}
                    disabled={saving}
                  >
                    Save weight
                  </button>
                </form>
              ) : (
                <div className="st-order-recorded-weight">
                  <div><span>Final weight</span><strong>{order.weight ? `${order.weight} kg` : 'Not weighed yet'}</strong></div>
                  {!order.weight && order.estWeight > 0 && <small>Estimated weight: ~{order.estWeight} kg</small>}
                </div>
              )}
            </section>

            <section className="st-form-section">
              <h3>Payment</h3>
              <div className="st-order-payment-overview">
                <div><span>Method</span><strong>{order.payment?.method || 'Not recorded'}</strong></div>
                <div>
                  <span>Status</span>
                  <span className={`st-order-payment-status st-order-payment-status--${order.payment?.state === 'paid' ? 'paid' : order.payment?.state === 'pending' ? 'pending' : 'unpaid'}`}>
                    {paymentStatus}
                  </span>
                </div>
                <div>
                  <span>{order.payment?.state === 'paid' ? 'Paid amount' : 'Amount due'}</span>
                  <strong>{peso(order.payment?.state === 'paid' ? order.payment.amount : order.total)}</strong>
                </div>
                {order.payment?.paidAt && <div><span>Paid on</span><strong>{fmtDateTime(order.payment.paidAt)}</strong></div>}
              </div>
              {order.payment?.method === 'GCash' && order.payment.reference && (
                  <PaymentReferenceCallout
                    reference={order.payment.reference}
                    senderPhone={order.payment.senderPhone}
                    note={order.payment.note}
                  />
              )}
              {order.status === 'Weighed' && order.payment?.state !== 'paid' && (
                <form onSubmit={savePayment} noValidate>
                  <label className="st-field">Payment method
                    <select value={method} onChange={event => { setMethod(event.target.value); setServerErrors({}); }} onBlur={() => setTouched(state => ({ ...state, method: true }))}>
                      <option>Cash</option><option>GCash</option>
                    </select>
                    {showError('method', paymentErrors.method) && <small className="st-error">{showError('method', paymentErrors.method)}</small>}
                  </label>
                  <label className="st-field">Amount received (₱)
                    <input inputMode="decimal" value={amount} onChange={event => { setAmount(event.target.value); setServerErrors({}); }} onBlur={() => setTouched(state => ({ ...state, amount: true }))} />
                    {showError('amount', paymentErrors.amount) && <small className="st-error">{showError('amount', paymentErrors.amount)}</small>}
                  </label>
                  {method !== 'Cash' && <label className="st-field">GCash reference number
                    <input value={reference} maxLength={32} onChange={event => { setReference(event.target.value); setServerErrors({}); }} onBlur={() => setTouched(state => ({ ...state, reference: true }))} />
                    {showError('reference', paymentErrors.reference) && <small className="st-error">{showError('reference', paymentErrors.reference)}</small>}
                  </label>}
                  <button type="submit" className="st-button st-button--primary">{order.payment?.state === 'pending' && method === 'GCash' ? 'Confirm GCash Payment' : `Confirm ₱${Number(order.total).toFixed(2)} payment`}</button>
                </form>
              )}
            </section>

            <OrderPickupBreakdown order={order} />
          </div>

          <aside className="st-order-summary">
            <section className="st-order-summary-card">
              <h3>Order &amp; Pricing Summary</h3>
              <dl className="st-order-info-list">
                <div><dt>Service</dt><dd>{order.service}</dd></div>
                <div><dt>Order type</dt><dd>{order.source === 'walk_in' ? 'Walk-in' : 'Booking'}</dd></div>
                <div><dt>Rate</dt><dd>{peso(order.pricePerKg)}/kg</dd></div>
                <div className="st-order-addon-row">
                  <dt>Add-ons</dt>
                  <dd className="st-order-addon-list">
                    {order.addOns?.length > 0 ? order.addOns.map((addOn, index) => (
                      <span className="st-order-addon" key={`${addOn.name}-${index}`}>
                        {addOn.price == null ? addOn.name : `${addOn.name} (${peso(addOn.price)})`}
                      </span>
                    )) : <span className="st-order-addon-empty">None</span>}
                  </dd>
                </div>
                <div><dt>Estimated weight</dt><dd>{order.estWeight || '—'} kg</dd></div>
                <div><dt>Final weight</dt><dd>{order.weight ? `${order.weight} kg` : 'Not weighed yet'}</dd></div>
                <div className="st-order-info-total"><dt>{order.weight ? 'Final total' : 'Estimated total'}</dt><dd>{peso(order.total)}</dd></div>
              </dl>
            </section>

            <section className="st-order-summary-card">
              <h3>Customer &amp; Timeline Info</h3>
              <dl className="st-order-info-list">
                <div><dt><PictureIcon name="user" size={14} />Customer</dt><dd>{order.customer}</dd></div>
                <div><dt><PictureIcon name="phone" size={14} />Mobile number</dt><dd>{order.phone || 'No phone recorded'}</dd></div>
                <div><dt><PictureIcon name="calendar" size={14} />Booked on</dt><dd>{fmtDateTime(order.createdAt)}</dd></div>
                <div><dt><PictureIcon name="clock" size={14} />Received on</dt><dd>{fmtDateTime(order.receivedAt)}</dd></div>
                <div><dt><PictureIcon name="clock" size={14} />Released on</dt><dd>{fmtDateTime(order.releasedAt)}</dd></div>
                <div><dt><PictureIcon name="file-search" size={14} />Special instructions</dt><dd>{order.notes || 'None provided'}</dd></div>
                {order.rejectReason && <div><dt>Rejection reason</dt><dd>{order.rejectReason}</dd></div>}
              </dl>
            </section>

            <section className="st-order-summary-card">
              <h3>Activity</h3>
              {order.history?.length ? (
                <ol className="ad-timeline st-order-activity-list">
                  {[...order.history].reverse().map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <span className="ad-dot" />
                      <div><p>{entry.text}</p><small>{fmtDateTime(entry.at)} · {entry.by}</small></div>
                    </li>
                  ))}
                </ol>
              ) : <p className="st-muted">No activity recorded yet.</p>}
            </section>
          </aside>
        </div>
        </div>
      </section>
    </div>
  );
}
