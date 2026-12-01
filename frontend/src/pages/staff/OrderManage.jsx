import { useRef, useState } from 'react';
import { validatePaymentForm, validateReject, validateWeight } from '../../services/adminService.js';

const FLOW = ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding', 'Ready for Pickup', 'Released'];
const REASONS = ['Fully booked on that date', 'Service not available', 'Drop-off slot unavailable', 'Outside service area', 'Other'];

export default function OrderManage({ order, onClose, onUpdate, flash, canApproveBookings }) {
  const [weight, setWeight] = useState(order.weight ? String(order.weight) : '');
  const [method, setMethod] = useState(order.payment?.method || 'Cash');
  const [amount, setAmount] = useState(String(order.total));
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const currentIndex = FLOW.indexOf(order.status);
  const next = currentIndex >= 0 ? FLOW[currentIndex + 1] : null;
  const weightError = validateWeight(weight);
  const paymentErrors = validatePaymentForm({ method, amount, reference }, order, []);
  const rejectErrors = validateReject({ reason, note });
  const showError = (key, error) => ((touched[key] || submitted) && error) || serverErrors[key] || '';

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
      if (message) flash(message);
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
    if ((await run({ weightKg: Number(weight) }, 'Final weight saved.')).ok) setSubmitted(false);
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

  return (
    <div className="st-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="st-dialog st-order-dialog" role="dialog" aria-modal="true" aria-labelledby="st-order-title">
        <header className="st-dialog-heading">
          <div><p className="st-eyebrow">ORDER DETAILS</p><h2 id="st-order-title">#{order.id}</h2></div>
          <button type="button" className="st-icon-button" onClick={onClose} aria-label="Close order details">×</button>
        </header>
        <div className="st-order-summary">
          <span className={`st-status st-status--${order.status.toLowerCase().replaceAll(' ', '-')}`}>{order.status}</span>
          <p><b>{order.customer}</b><span>{order.phone || 'No phone recorded'}</span></p>
          <p><b>{order.service}</b><span>₱{order.pricePerKg}/kg · Total ₱{Number(order.total || 0).toFixed(2)}</span></p>
          <p><b>{order.weight ? `${order.weight} kg final weight` : `~${order.estWeight || '—'} kg estimated`}</b><span>Payment: {order.payment?.state === 'paid' ? `Paid (${order.payment.method})` : 'Unpaid'}</span></p>
          {order.rejectReason && <p><b>Rejection reason</b><span>{order.rejectReason}</span></p>}
        </div>
        <ol className="st-timeline">{FLOW.map((stage, index) => (
          <li key={stage} className={index <= currentIndex ? 'is-done' : ''}><span aria-hidden="true" />{stage}</li>
        ))}</ol>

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

        {order.status === 'Received' && (
          <section className="st-form-section">
            <h3>Record final weight</h3>
            <form onSubmit={saveWeight} noValidate>
              <label className="st-field">Weight (kg)
                <input inputMode="decimal" type="number" min="0.5" max="50" step="0.1" value={weight} onChange={event => setWeight(event.target.value)} onBlur={() => setTouched(state => ({ ...state, weight: true }))} />
                {showError('weight', weightError) && <small className="st-error">{showError('weight', weightError)}</small>}
              </label>
              <button type="submit" className="st-button st-button--primary">Save weight</button>
            </form>
          </section>
        )}

        {order.status === 'Weighed' && order.payment?.state !== 'paid' && (
          <section className="st-form-section">
            <h3>Confirm payment</h3>
            <form onSubmit={savePayment} noValidate>
              <label className="st-field">Payment method
                <select value={method} onChange={event => { setMethod(event.target.value); setServerErrors({}); }} onBlur={() => setTouched(state => ({ ...state, method: true }))}>
                  <option>Cash</option><option>GCash</option><option>Maya</option>
                </select>
                {showError('method', paymentErrors.method) && <small className="st-error">{showError('method', paymentErrors.method)}</small>}
              </label>
              <label className="st-field">Amount received (₱)
                <input inputMode="decimal" value={amount} onChange={event => { setAmount(event.target.value); setServerErrors({}); }} onBlur={() => setTouched(state => ({ ...state, amount: true }))} />
                {showError('amount', paymentErrors.amount) && <small className="st-error">{showError('amount', paymentErrors.amount)}</small>}
              </label>
              {method !== 'Cash' && <label className="st-field">GCash / Maya reference number
                <input value={reference} maxLength={20} onChange={event => { setReference(event.target.value); setServerErrors({}); }} onBlur={() => setTouched(state => ({ ...state, reference: true }))} />
                {showError('reference', paymentErrors.reference) && <small className="st-error">{showError('reference', paymentErrors.reference)}</small>}
              </label>}
              <button type="submit" className="st-button st-button--primary">Confirm ₱{Number(order.total).toFixed(2)} payment</button>
            </form>
          </section>
        )}

        {order.status === 'Ready for Pickup' && <p className="st-callout">Payment must be confirmed before release. Use Scan to verify the customer QR code.</p>}
        {order.status !== 'Pending Approval' && order.status !== 'Received' && order.status !== 'Weighed' && order.status !== 'Ready for Pickup' && next && (
          <section className="st-form-section">
            <h3>Next stage</h3>
            <p className="st-muted">Move this order from {order.status} to {next}.</p>
            <button type="button" className="st-button st-button--primary" onClick={updateStage}>Update stage</button>
          </section>
        )}
        {order.history?.length > 0 && <section className="st-form-section"><h3>Activity</h3><ul className="st-history">{[...order.history].reverse().map((entry, index) => <li key={`${entry.at}-${index}`}><b>{entry.text}</b><small>{new Date(entry.at).toLocaleString()} · {entry.by}</small></li>)}</ul></section>}
      </section>
    </div>
  );
}
