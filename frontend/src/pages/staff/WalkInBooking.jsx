import { useState } from "react";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import { peso } from '../../services/adminService.js';
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";

const NAME_RE = /^\p{L}+(?:\s+\p{L}+)*$/u;
const PHONE_RE = /^09\d{9}$/;

export default function WalkInBooking({
  onClose,
  onCreate,
  initialCustomer,
  services = [],
  servicesLoading = false,
  servicesError = '',
}) {
  const activeServices = services.filter(service => service.active);
  const { settings } = usePublicShopSettings();
  const minimumOrderWeightKg = Number(settings?.bookingRules?.minimumOrderKg ?? 0.5);
  const maximumWeightKg = Number(settings?.bookingRules?.maximumWeightKg ?? 50);
  const [form, setForm] = useState({
    name: initialCustomer?.name || '',
    phone: initialCustomer?.phone || '',
    serviceId: activeServices[0]?.id || '',
    weight: '',
    paymentMethod: 'Cash',
    notes: '',
  });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const selectedServiceId = activeServices.some(item => item.id === form.serviceId)
    ? form.serviceId
    : activeServices[0]?.id || '';
  const service = activeServices.find(item => item.id === selectedServiceId);
  const minimumWeightKg = Math.max(minimumOrderWeightKg, Number(service?.minimumWeightKg ?? minimumOrderWeightKg));
  const errors = {
    name: !form.name.trim() ? 'Enter the customer name.' : !NAME_RE.test(form.name.trim()) ? 'Use letters and spaces only.' : '',
    phone: !PHONE_RE.test(form.phone.trim()) ? 'Enter an 11-digit number starting with 09.' : '',
    serviceId: service ? '' : 'Choose an active service.',
    weight: !form.weight ? 'Enter the weight.' : !Number.isFinite(Number(form.weight)) || Number(form.weight) < minimumWeightKg || Number(form.weight) > maximumWeightKg ? `Weight must be from ${minimumWeightKg} to ${maximumWeightKg} kg.` : '',
  };
  const total = Math.round((Number(form.weight) || 0) * (service?.pricePerKg || 0) * 100) / 100;
  const change = key => event => setForm(current => ({ ...current, [key]: event.target.value }));
  const errorFor = key => (touched[key] || submitted) ? errors[key] : '';

  async function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (saving || Object.values(errors).some(Boolean)) return;
    setSaving(true);
    const result = await onCreate({
      name: form.name.trim(),
      phone: form.phone.trim(),
      serviceCode: service.code,
      weight: Number(form.weight),
      paymentMethod: form.paymentMethod,
      notes: form.notes.trim(),
    });
    if (result?.ok) onClose();
    setSaving(false);
  }

  return (
    <div className="st-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && !saving && onClose()}>
      <section className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="st-walkin-title">
        <header className="st-dialog-heading"><div><p className="st-eyebrow">COUNTER ORDER</p><h2 id="st-walkin-title">New walk-in</h2></div><button type="button" className="st-icon-button" onClick={onClose} disabled={saving} aria-label="Close"><PictureIcon name="x" size={18} /></button></header>
        <form className="st-form-grid" onSubmit={submit} noValidate>
          {servicesLoading && <p className="st-field--wide" role="status">Loading active services…</p>}
          {servicesError && <p className="st-inline-error st-field--wide" role="alert">{servicesError}</p>}
          <label className="st-field">Customer name
            <input autoComplete="name" value={form.name} onChange={change('name')} onBlur={() => setTouched(state => ({ ...state, name: true }))} />
            {errorFor('name') && <small className="st-error">{errorFor('name')}</small>}
          </label>
          <label className="st-field">Phone
            <input type="tel" inputMode="numeric" maxLength={11} placeholder="09XXXXXXXXX" value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value.replace(/\D/g, '') }))} onBlur={() => setTouched(state => ({ ...state, phone: true }))} />
            {errorFor('phone') && <small className="st-error">{errorFor('phone')}</small>}
          </label>
          <label className="st-field">Service
            <select value={selectedServiceId} disabled={servicesLoading || Boolean(servicesError)} onChange={change('serviceId')} onBlur={() => setTouched(state => ({ ...state, serviceId: true }))}>
              <option value="">Choose service</option>{activeServices.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
            {errorFor('serviceId') && <small className="st-error">{errorFor('serviceId')}</small>}
          </label>
          <label className="st-field">Price / Rate
            <input readOnly value={service ? `${peso(service.pricePerKg)} / kg` : ''} />
          </label>
          <label className="st-field">Weight (kg)
            <input type="number" min={minimumWeightKg} max={maximumWeightKg} step="0.1" inputMode="decimal" value={form.weight} onChange={change('weight')} onBlur={() => setTouched(state => ({ ...state, weight: true }))} />
            {errorFor('weight') && <small className="st-error">{errorFor('weight')}</small>}
          </label>
          <label className="st-field">Preferred payment
            <select value={form.paymentMethod} onChange={change('paymentMethod')}><option>Cash</option><option>GCash</option></select>
          </label>
          <label className="st-field st-field--wide">Notes
            <textarea maxLength={200} rows={3} value={form.notes} onChange={change('notes')} />
          </label>
          <div className="st-form-total st-field--wide"><span>Estimated total</span><b>₱{total.toFixed(2)}</b><small>Final total is recalculated after weighing.</small></div>
          <div className="st-button-row st-field--wide"><button type="button" className="st-button" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="st-button st-button--primary" disabled={saving || !service}>{saving ? 'Creating…' : 'Create order'}</button></div>
        </form>
      </section>
    </div>
  );
}
