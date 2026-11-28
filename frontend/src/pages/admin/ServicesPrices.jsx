import { useMemo, useState } from "react";
import { AdminPage, ConfirmModal, EmptyState, Field, Icon, Modal, Pill, getServicePicture, useStore, useToastState } from "./AdminUI";
import { EST_OPTIONS, getServices, peso, saveService, setServiceActive, validateServiceForm } from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  Services & Prices: add, edit, activate,          ║
   ║  deactivate                                       ║
   ╚═══════════════════════════════════════════════════╝ */

const FILTERS = [
  { key: "all",      label: "All" },
  { key: "active",   label: "Active" },
  { key: "inactive", label: "Inactive" },
];

export default function ServicesPrices() {
  const services = useStore(getServices);
  const [toastEl, toast] = useToastState();

  const [filter,  setFilter]  = useState("all");
  const [modal,   setModal]   = useState(null); // { service } — service is null when adding
  const [confirm, setConfirm] = useState(null); // the service to deactivate

  const activeCount = services.filter((s) => s.active).length;
  const counts = { all: services.length, active: activeCount, inactive: services.length - activeCount };
  const list   = services.filter((s) =>
    filter === "all" || (filter === "active" ? s.active : !s.active)
  );

  function activate(service) {
    const result = setServiceActive(service.id, true);
    if (result.ok) toast(service.name + " is active.");
    else toast(result.error, "error");
  }

  function deactivate() {
    const result = setServiceActive(confirm.id, false);
    if (result.ok) toast(confirm.name + " is now inactive.");
    else toast(result.error, "error");
    setConfirm(null);
  }

  return (
    <AdminPage
      title="Services & Prices"
      subtitle={activeCount + (activeCount === 1 ? " active service" : " active services")}
      actions={
        <button type="button" className="ad-btn primary" onClick={() => setModal({ service: null })}>
          <Icon name="plus" /> Add service
        </button>
      }
    >
      {/* Filter tabs */}
      <div className="ad-chips" role="tablist" aria-label="Service status">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            className={"ad-chip" + (filter === f.key ? " on" : "")}
            onClick={() => setFilter(f.key)}
          >
            {f.label} <em>{counts[f.key]}</em>
          </button>
        ))}
      </div>

      {/* Service list */}
      {list.length === 0 ? (
        <div style={{ marginTop: 14 }}>
          <EmptyState title="No services here" text="Add a service or change the filter." />
        </div>
      ) : (
        <div className="ad-services">
          {list.map((s) => (
            <article key={s.id} className={"ad-card ad-service" + (s.active ? "" : " is-off")}>
              <ServicePhoto key={s.photo} url={s.photo} name={s.name} />
              <div className="ad-service-body">
                <div className="ad-service-top">
                  <h3>{s.name}</h3>
                  <span className="ad-service-price">{peso(s.pricePerKg)}/kg</span>
                </div>
                <p className="ad-text" style={{ marginTop: 0 }}>
                  {s.description}
                </p>
                <div className="ad-service-meta">
                  <Pill tone={s.active ? "green" : "gray"}>{s.active ? "Active" : "Inactive"}</Pill>
                  <span className="ad-muted">⏱ Est. {s.est}</span>
                </div>
                <div className="ad-btn-row">
                  <button type="button" className="ad-btn ghost small" onClick={() => setModal({ service: s })}>
                    Edit
                  </button>
                  {s.active ? (
                    <button type="button" className="ad-btn danger small" onClick={() => setConfirm(s)}>
                      Deactivate
                    </button>
                  ) : (
                    <button type="button" className="ad-btn primary small" onClick={() => activate(s)}>
                      Activate
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit modal */}
      {modal && (
        <ServiceModal
          service={modal.service}
          services={services}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
        />
      )}

      {/* Deactivate confirmation */}
      {confirm && (
        <ConfirmModal
          title={"Deactivate " + confirm.name + "?"}
          text="Customers will not see this service when they browse. Orders that were already placed are not changed."
          confirmLabel="Deactivate"
          danger
          onConfirm={deactivate}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ---------- Service photo ---------- */
function ServicePhoto({ url, name = "" }) {
  const [failed, setFailed] = useState(false);
  // Prefer the stored photo URL; fall back to service-matched icon; then emoji
  const { icon } = getServicePicture(name);
  const src = (url && !failed) ? url : icon;
  if (src) {
    return (
      <div className="ad-service-photo">
        <img
          src={src}
          alt=""
          loading="lazy"
          className={url && !failed ? undefined : "ad-icon"}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return (
    <div className="ad-service-photo">
      <span aria-hidden="true">🧺</span>
    </div>
  );
}

/* ---------- Add or edit window ---------- */
function ServiceModal({ service, services, onClose, onDone }) {
  const isEdit    = !!service;
  const editingId = service ? service.id : undefined;

  const [form, setForm] = useState(
    service
      ? {
          name:        service.name,
          pricePerKg:  String(service.pricePerKg),
          est:         service.est,
          description: service.description,
          photo:       service.photo || "",
        }
      : EMPTY_FORM
  );
  const [touched,      setTouched]      = useState({});
  const [submitted,    setSubmitted]    = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const errors = useMemo(
    () => validateServiceForm(form, services, editingId),
    [form, services, editingId]
  );
  const show = (field) =>
    ((touched[field] || submitted) && errors[field]) || serverErrors[field];
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const set = (field) => (e) => {
    let value = e.target.value;
    if (field === "pricePerKg") value = value.replace(/[^\d.]/g, "");
    setForm((f) => ({ ...f, [field]: value }));
    setServerErrors((s) => ({ ...s, [field]: undefined }));
  };

  function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    const result = saveService(form, editingId);
    if (!result.ok) {
      setServerErrors(result.errors || {});
      return;
    }
    onDone(isEdit ? "Service updated." : "Service added.");
  }

  const photoOk = form.photo.trim() && !errors.photo;

  return (
    <Modal
      wide
      title={isEdit ? "Edit service" : "Add service"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="service-form" className="ad-btn primary">
            Save service
          </button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate>
        <div className="ad-form-grid">
          <div className="full">
            <Field
              id="sv-name"
              label="Service name"
              placeholder="e.g. Wash, Dry & Fold"
              error={show("name")}
              maxLength={40}
              autoComplete="off"
              value={form.name}
              onChange={set("name")}
              onBlur={blur("name")}
            />
          </div>

          <Field
            id="sv-price"
            label="Price per kg (₱)"
            placeholder="e.g. 30"
            inputMode="decimal"
            error={show("pricePerKg")}
            maxLength={8}
            autoComplete="off"
            value={form.pricePerKg}
            onChange={set("pricePerKg")}
            onBlur={blur("pricePerKg")}
          />

          <Field
            id="sv-est"
            as="select"
            label="Estimated time"
            error={show("est")}
            value={form.est}
            onChange={set("est")}
            onBlur={blur("est")}
          >
            {EST_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </Field>

          <div className="full">
            <Field
              id="sv-desc"
              as="textarea"
              rows={3}
              label="Description"
              placeholder="Tell customers what is included."
              error={show("description")}
              maxLength={140}
              value={form.description}
              onChange={set("description")}
              onBlur={blur("description")}
            />
            <p className="ad-counter">{form.description.trim().length}/140</p>
          </div>

          <div className="full">
            <Field
              id="sv-photo"
              label="Photo link (optional)"
              placeholder="https://..."
              hint="Paste a link to a picture. Unsplash works well."
              error={show("photo")}
              maxLength={300}
              autoComplete="off"
              value={form.photo}
              onChange={set("photo")}
              onBlur={blur("photo")}
            />
            {photoOk && (
              <div className="ad-photo-preview">
                <PhotoPreview key={form.photo} url={form.photo.trim()} />
              </div>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

function PhotoPreview({ url }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <p className="ad-hint" style={{ padding: 12 }}>
        We could not load this picture. Check the link.
      </p>
    );
  return <img src={url} alt="Preview" onError={() => setFailed(true)} />;
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

const EMPTY_FORM = {
  name: "", pricePerKg: "", est: EST_OPTIONS[0], description: "", photo: "",
};
