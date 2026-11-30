import { useState } from 'react';
import Icon from './Icon';

/**
 * WalkInBooking — creates a counter order.
 *
 * Services are passed as a prop (from adminService.getServices()) so the
 * list stays in sync with what admin configured instead of being hardcoded.
 *
 * Validation covers:
 *   - Customer name (required, 2–60 chars)
 *   - Contact number (optional but validated when present — 09XXXXXXXXX)
 *   - Service selection
 *   - Weight (number, > 0, ≤ 50 kg)
 *   - Special instructions (optional, max 200 chars)
 */

const PHONE_RE = /^09\d{9}$/;

function validate(form) {
  const e = {};
  const name = form.customer.trim();
  if (!name)                     e.customer = 'Enter the customer name.';
  else if (name.length < 2)      e.customer = 'Name must be at least 2 characters.';
  else if (name.length > 60)     e.customer = 'Name must be 60 characters or less.';

  const phone = form.contact.replace(/\s/g, '');
  if (phone && !PHONE_RE.test(phone))
    e.contact = 'Enter a valid mobile number (09XXXXXXXXX).';

  if (!form.serviceId)           e.service = 'Choose a service.';

  const w = Number(form.weight);
  if (!form.weight.trim())       e.weight = 'Enter the weight.';
  else if (isNaN(w) || w <= 0)  e.weight = 'Enter a valid weight greater than 0.';
  else if (w > 50)               e.weight = 'Weight must be 50 kg or less.';

  if (form.notes.length > 200)   e.notes = 'Keep notes to 200 characters or less.';
  return e;
}

export default function WalkInBooking({ onClose, onCreate, initialCustomer, services = [] }) {
  const activeServices = services.filter(s => s.active);
  const firstId = activeServices[0]?.id || '';

  const [form,    setForm]    = useState({
    customer:  initialCustomer?.name  || '',
    contact:   initialCustomer?.phone || '',
    serviceId: firstId,
    weight:    '',
    payment:   'Cash',
    notes:     '',
  });
  const [touched,   setTouched]   = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [busy,      setBusy]      = useState(false);

  const errors   = validate(form);
  const showErr  = field => (touched[field] || submitted) && errors[field];
  const blur     = field => () => setTouched(t => ({ ...t, [field]: true }));
  const set      = field => e => setForm(f => ({ ...f, [field]: e.target.value }));

  const selectedService = activeServices.find(s => s.id === form.serviceId);
  const pricePerKg      = selectedService?.pricePerKg || 0;
  const estimatedTotal  = Math.round((Number(form.weight) || 0) * pricePerKg * 100) / 100;

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    if (Object.keys(errors).length) return;

    setBusy(true);
    try {
      await onCreate({
        name:          form.customer.trim(),
        contact:       form.contact.replace(/\s/g, ''),
        service:       selectedService?.name || '',
        serviceId:     form.serviceId,
        weight:        Number(form.weight),
        paymentMethod: form.payment,
        notes:         form.notes.trim(),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section className="walkin-modal" role="dialog" aria-modal="true" aria-labelledby="walkin-title">
        <header className="drawer-header">
          <div>
            <span className="eyebrow">NEW BOOKING</span>
            <h2 id="walkin-title">New Walk-in Order</h2>
            <p>Enter customer and laundry details to create a booking.</p>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close">
            <Icon name="close" size={17} />
          </button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="form-section-label">CUSTOMER INFORMATION</div>
          <div className="form-grid">
            <label>
              Customer name <span className="req-star">*</span>
              <input
                required
                value={form.customer}
                onChange={set('customer')}
                onBlur={blur('customer')}
                placeholder="e.g. Alex Santos"
                maxLength={60}
                className={showErr('customer') ? 'has-error' : ''}
              />
              {showErr('customer') && <p className="field-error">{errors.customer}</p>}
            </label>

            <label>
              Contact number
              <input
                value={form.contact}
                onChange={set('contact')}
                onBlur={blur('contact')}
                placeholder="09XX XXX XXXX"
                maxLength={15}
                className={showErr('contact') ? 'has-error' : ''}
              />
              {showErr('contact') && <p className="field-error">{errors.contact}</p>}
            </label>
          </div>

          <div className="form-section-label">ORDER DETAILS</div>

          <label className="form-label">
            Laundry service <span className="req-star">*</span>
            <select
              value={form.serviceId}
              onChange={set('serviceId')}
              onBlur={blur('serviceId')}
              className={showErr('service') ? 'has-error' : ''}
            >
              {activeServices.length === 0 && (
                <option value="">No active services found</option>
              )}
              {activeServices.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} | ₱{s.pricePerKg}/kg
                </option>
              ))}
            </select>
            {showErr('service') && <p className="field-error">{errors.service}</p>}
          </label>

          <div className="form-grid">
            <label>
              Estimated weight (kg) <span className="req-star">*</span>
              <input
                required
                type="number"
                min="0.1"
                step="0.1"
                value={form.weight}
                onChange={set('weight')}
                onBlur={blur('weight')}
                placeholder="e.g. 4"
                className={showErr('weight') ? 'has-error' : ''}
              />
              {showErr('weight') && <p className="field-error">{errors.weight}</p>}
            </label>

            <label>
              Payment method
              <select value={form.payment} onChange={set('payment')}>
                <option>Cash</option>
                <option>GCash</option>
                <option>Maya</option>
                <option>Pay at pickup</option>
              </select>
            </label>
          </div>

          <label className="form-label">
            Special instructions
            <textarea
              value={form.notes}
              onChange={set('notes')}
              onBlur={blur('notes')}
              placeholder="Any notes for the laundry team?"
              rows="3"
              maxLength={200}
              className={showErr('notes') ? 'has-error' : ''}
            />
            {showErr('notes') && <p className="field-error">{errors.notes}</p>}
          </label>

          <div className="walkin-total">
            <span>Estimated total</span>
            <b>₱{estimatedTotal}</b>
            <small>Final amount may change after weighing.</small>
          </div>

          <footer className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Create order'} {!busy && <Icon name="arrow" size={14} />}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
