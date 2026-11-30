import { useMemo, useState } from "react";
import { AdminPage, ConfirmModal, EmptyState, Field, Icon, Modal, Pill, getServicePicture, useStore, useToastState } from "./AdminUI";
import { EST_OPTIONS, getServices, peso, saveService, setServiceActive, deleteService, validateServiceForm } from "../../services/adminService";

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
  const [confirm, setConfirm] = useState(null); // { type: "deactivate" | "delete", service }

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

  function handleConfirm() {
    if (!confirm) return;
    
    if (confirm.type === "delete") {
      const result = deleteService(confirm.service.id);
      if (result.ok) toast(confirm.service.name + " deleted.");
      else toast(result.error, "error");
    } else {
      const result = setServiceActive(confirm.service.id, false);
      if (result.ok) toast(confirm.service.name + " is now inactive.");
      else toast(result.error, "error");
    }
    setConfirm(null);
  }

  return (
    <AdminPage
      title="Services & Prices"
      subtitle={activeCount + (activeCount === 1 ? " active service" : " active services")}
      className="admin-services-page"
      actions={
        <button type="button" className="ad-btn primary ad-service-add-btn" onClick={() => setModal({ service: null })}>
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
              <ServicePhoto key={`${s.id}-${s.photo}-${s.name}`} url={s.photo} name={s.name} />
              <div className="ad-service-body">
                <div className="ad-service-top">
                  <h3>{s.name}</h3>
                </div>
                <p className="ad-service-description">
                  {s.description}
                </p>
                <div className="ad-service-price-row">
                  <div>
                    <span className="ad-service-price">{peso(s.pricePerKg)}/kg</span>
                    <span className="ad-service-minimum">Minimum 0.5 kg</span>
                  </div>
                  <span className="ad-service-turnaround">
                    <Icon name="clock" size={15} />
                    {s.est || "Turnaround varies"}
                  </span>
                </div>
                <div className="ad-service-included">
                  <h4>Included</h4>
                  <div>
                    <Icon name="check" size={15} />
                    <span>{s.description}</span>
                  </div>
                </div>
                <div className="ad-service-status">
                  <Pill tone={s.active ? "green" : "gray"}>{s.active ? "Active" : "Inactive"}</Pill>
                </div>
                <div className="ad-service-actions">
                  <button type="button" className="ad-btn ghost small" onClick={() => setModal({ service: s })}>
                    <Icon name="edit" size={14} /> Edit
                  </button>
                  {s.active ? (
                    <button type="button" className="ad-btn danger small" onClick={() => setConfirm({ type: "deactivate", service: s })}>
                      Deactivate
                    </button>
                  ) : (
                    <button type="button" className="ad-btn primary small" onClick={() => activate(s)}>
                      Activate
                    </button>
                  )}
                  <button 
                    type="button" 
                    className="ad-btn-icon danger" 
                    onClick={() => setConfirm({ type: "delete", service: s })}
                    aria-label={`Delete ${s.name}`}
                    title="Delete service"
                  >
                    <Icon name="trash" size={16} />
                  </button>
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

      {/* Deactivate/Delete confirmation */}
      {confirm && (
        <ConfirmModal
          title={confirm.type === "delete" ? `Delete ${confirm.service.name}?` : `Deactivate ${confirm.service.name}?`}
          text={
            confirm.type === "delete"
              ? "This service will be permanently deleted. This action cannot be undone."
              : "Customers will not see this service when they browse. Orders that were already placed are not changed."
          }
          confirmLabel={confirm.type === "delete" ? "Delete" : "Deactivate"}
          danger
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ---------- Service photo ---------- */
function ServicePhoto({ url, name = "" }) {
  const { icon, photo } = getServicePicture(name);
  const sources = [...new Set([url, photo, icon].filter(Boolean))];
  const [sourceIndex, setSourceIndex] = useState(0);
  const src = sources[sourceIndex];
  
  if (src) {
    return (
      <div className="ad-service-photo">
        <img
          src={src}
          alt={`${name} service`}
          loading="lazy"
          className={src === icon ? "ad-service-photo-icon" : undefined}
          onError={() => setSourceIndex(index => index + 1)}
        />
      </div>
    );
  }
  
  // No emoji fallback - show placeholder icon
  return (
    <div className="ad-service-photo ad-service-photo-empty">
      <Icon name="image-plus" size={32} />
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
  const [photoFile,    setPhotoFile]    = useState(null);
  const [photoPreview, setPhotoPreview] = useState(form.photo || "");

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

  function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setServerErrors((s) => ({ ...s, photo: "Please upload an image file" }));
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setServerErrors((s) => ({ ...s, photo: "Image must be less than 5MB" }));
      return;
    }
    
    setPhotoFile(file);
    setServerErrors((s) => ({ ...s, photo: undefined }));
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result);
      setForm((f) => ({ ...f, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  }
  
  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview("");
    setForm((f) => ({ ...f, photo: "" }));
  }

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
            <label htmlFor="sv-photo" className="ad-field-label">
              Service photo (optional)
            </label>
            {photoPreview ? (
              <div className="ad-photo-upload-preview">
                <img src={photoPreview} alt="Service preview" />
                <button
                  type="button"
                  className="ad-photo-remove"
                  onClick={removePhoto}
                  aria-label="Remove photo"
                >
                  <Icon name="x" size={16} />
                </button>
              </div>
            ) : (
              <div className="ad-photo-upload-area">
                <input
                  type="file"
                  id="sv-photo"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                />
                <label htmlFor="sv-photo" className="ad-photo-upload-label">
                  <Icon name="image-plus" size={32} />
                  <span>Click to upload photo</span>
                  <small>PNG, JPG up to 5MB</small>
                </label>
              </div>
            )}
            {show("photo") && (
              <p className="ad-error" role="alert">{show("photo")}</p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

const EMPTY_FORM = {
  name: "", pricePerKg: "", est: EST_OPTIONS[0], description: "", photo: "",
};
