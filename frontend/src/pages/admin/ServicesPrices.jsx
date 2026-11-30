import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminPage, ConfirmModal, EmptyState, Field, Icon, Modal, Pill, getServicePicture, useToastState } from "./AdminUI";
import { EST_OPTIONS, getOwnerServices, saveOwnerService, setOwnerServiceActive, deleteOwnerService, peso, validateServiceForm } from "../../services/adminService";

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
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toastEl, toast] = useToastState();

  const [filter,  setFilter]  = useState("all");
  const [modal,   setModal]   = useState(null); // { service } — service is null when adding
  const [confirm, setConfirm] = useState(null); // { type: "deactivate" | "delete", service }

  const refreshServices = useCallback(async () => {
    setLoadError("");
    try { setServices(await getOwnerServices()); }
    catch (error) { setLoadError(error.message || "Could not load services."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(refreshServices, 0);
    return () => window.clearTimeout(timer);
  }, [refreshServices]);

  const activeCount = services.filter((s) => s.active).length;
  const counts = { all: services.length, active: activeCount, inactive: services.length - activeCount };
  const list   = services.filter((s) =>
    filter === "all" || (filter === "active" ? s.active : !s.active)
  );

  async function activate(service) {
    try {
      await setOwnerServiceActive(service.id, true);
      await refreshServices();
      toast(service.name + " is active.");
    } catch (error) { toast(error.message || "Could not activate service.", "error"); }
  }

  async function handleConfirm() {
    if (!confirm) return;
    const current = confirm;
    setConfirm(null);
    try {
      if (current.type === "delete") {
        await deleteOwnerService(current.service.id);
        toast(current.service.name + " deleted.");
      } else {
        await setOwnerServiceActive(current.service.id, false);
        toast(current.service.name + " is now inactive.");
      }
      await refreshServices();
    } catch (error) {
      toast(error.message || "Could not update service.", "error");
    }
  }

  return (
    <AdminPage
      title="Services & Prices"
      subtitle={loading ? "Loading services…" : activeCount + (activeCount === 1 ? " active service" : " active services")}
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
      {loadError ? (
        <div className="ad-error" role="alert">{loadError} <button type="button" className="ad-btn ghost small" onClick={refreshServices}>Retry</button></div>
      ) : loading ? (
        <p className="ad-hint" role="status">Loading services…</p>
      ) : list.length === 0 ? (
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
          onDone={async (message, form, editingId) => {
            await saveOwnerService(form, editingId);
            await refreshServices();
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
  const [failed, setFailed] = useState(false);
  // Prefer the stored photo URL; fall back to service-matched icon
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
  const [photoPreview, setPhotoPreview] = useState(form.photo || "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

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
    setPhotoPreview("");
    setForm((f) => ({ ...f, photo: "" }));
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setSaveError("");
    try {
      await onDone(isEdit ? "Service updated." : "Service added.", form, editingId);
    } catch (error) {
      setSaveError(error.message || "Could not save service.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      wide
      title={isEdit ? "Edit service" : "Add service"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="service-form" className="ad-btn primary" disabled={saving}>
            {saving ? "Saving…" : "Save service"}
          </button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate>
        {saveError && <p className="ad-error" role="alert">{saveError}</p>}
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
