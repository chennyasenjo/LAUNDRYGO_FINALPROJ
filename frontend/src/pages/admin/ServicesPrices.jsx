import { useEffect, useMemo, useState } from "react";
import { AdminPage, ConfirmModal, EmptyState, Field, Icon, Modal, Pill, getServicePicture, useStore, useToastState } from "./AdminUI";
import { EST_OPTIONS, currentAccount, getServices, peso, saveService, setServiceActive, deleteService, validateServiceForm } from "../../services/adminService";
import { apiRequest } from "../../services/api.js";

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

function notifyCustomerCatalogChanged() {
  window.dispatchEvent(new Event("lg-catalog-updated"));
}

function toAdminService(service) {
  const turnaroundHours = Number(service.turnaroundHours);
  return {
    id: service.id,
    code: service.code,
    name: service.name,
    pricePerKg: Number(service.pricePerKg),
    description: service.description || "",
    turnaroundHours,
    est: `${turnaroundHours} hours`,
    photo: "",
    active: Boolean(service.isActive),
  };
}

export default function ServicesPrices() {
  const localServices = useStore(getServices);
  const isServerOwner = Boolean(currentAccount()?.role === "owner" && currentAccount()?.serverAuth);
  const [serverServices, setServerServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(isServerOwner);
  const [servicesError, setServicesError] = useState("");
  const services = isServerOwner ? serverServices : localServices;
  const [toastEl, toast] = useToastState();

  const [filter,  setFilter]  = useState("all");
  const [modal,   setModal]   = useState(null); // { service } — service is null when adding
  const [confirm, setConfirm] = useState(null); // { type: "deactivate" | "delete", service }

  useEffect(() => {
    if (!isServerOwner) return undefined;
    let active = true;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const items = await apiRequest("/api/owner/services");
        if (active) {
          setServerServices(items.map(toAdminService));
          setServicesError("");
        }
      } catch (error) {
        if (active) setServicesError(error.message || "Services could not be loaded.");
      } finally {
        inFlight = false;
        if (active) setServicesLoading(false);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [isServerOwner]);

  const activeCount = services.filter((s) => s.active).length;
  const counts = { all: services.length, active: activeCount, inactive: services.length - activeCount };
  const list   = services.filter((s) =>
    filter === "all" || (filter === "active" ? s.active : !s.active)
  );

  async function saveServiceRecord(form, editingId) {
    if (!isServerOwner) {
      const result = saveService(form, editingId);
      if (result.ok) notifyCustomerCatalogChanged();
      return result;
    }
    try {
      const item = await apiRequest(
        editingId ? `/api/owner/services/${editingId}` : "/api/owner/services",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim() || null,
            pricePerKg: Number(form.pricePerKg),
            turnaroundHours: Number(form.turnaroundHours),
          }),
        },
      );
      const next = toAdminService(item);
      setServerServices(current => editingId
        ? current.map(service => service.id === next.id ? next : service)
        : [...current, next].sort((a, b) => a.name.localeCompare(b.name)));
      setServicesError("");
      notifyCustomerCatalogChanged();
      return { ok: true };
    } catch (error) {
      const fieldErrors = Object.fromEntries(
        Object.entries(error.fieldErrors || {}).map(([field, messages]) => [
          field,
          Array.isArray(messages) ? messages.join(" ") : messages,
        ]),
      );
      if (Object.keys(fieldErrors).length === 0) fieldErrors._form = error.message || "Service could not be saved.";
      return { ok: false, errors: fieldErrors };
    }
  }

  async function setOwnerServiceActive(service, active) {
    const item = await apiRequest(`/api/owner/services/${service.id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: active }),
    });
    const next = toAdminService(item);
    setServerServices(current => current.map(existing => existing.id === next.id ? next : existing));
    setServicesError("");
    notifyCustomerCatalogChanged();
  }

  function activate(service) {
    if (isServerOwner) {
      setOwnerServiceActive(service, true)
        .then(() => toast(service.name + " is active."))
        .catch(error => toast(error.message || "Service could not be activated.", "error"));
      return;
    }
    const result = setServiceActive(service.id, true);
    if (result.ok) {
      notifyCustomerCatalogChanged();
      toast(service.name + " is active.");
    }
    else toast(result.error, "error");
  }

  async function handleConfirm() {
    if (!confirm) return;
    if (isServerOwner) {
      try {
        if (confirm.type === "delete") {
          await apiRequest(`/api/owner/services/${confirm.service.id}`, { method: "DELETE" });
          setServerServices(current => current.filter(service => service.id !== confirm.service.id));
          notifyCustomerCatalogChanged();
          toast(confirm.service.name + " deleted.");
        } else {
          await setOwnerServiceActive(confirm.service, false);
          toast(confirm.service.name + " is now inactive.");
        }
        setConfirm(null);
      } catch (error) {
        toast(error.message || "Service could not be updated.", "error");
      }
      return;
    }

    if (confirm.type === "delete") {
      const result = deleteService(confirm.service.id);
      if (result.ok) {
        notifyCustomerCatalogChanged();
        toast(confirm.service.name + " deleted.");
      }
      else toast(result.error, "error");
    } else {
      const result = setServiceActive(confirm.service.id, false);
      if (result.ok) {
        notifyCustomerCatalogChanged();
        toast(confirm.service.name + " is now inactive.");
      }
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

      {isServerOwner && servicesError && <p className="ad-notice error" role="alert">{servicesError}</p>}

      {/* Service list */}
      {isServerOwner && servicesLoading ? (
        <p className="ad-notice" role="status">Loading services…</p>
      ) : list.length === 0 ? (
        isServerOwner && servicesError ? null : <div style={{ marginTop: 14 }}>
          <EmptyState title="No services here" text="Add a service or change the filter." />
        </div>
      ) : (
        <div className="ad-services">
          {list.map((s) => (
            <article key={s.id} className={"ad-card ad-service" + (s.active ? "" : " is-off")}>
              <ServicePhoto key={`${s.id}-${s.name}`} name={s.name} photo={s.photo} />
              <div className="ad-service-body">
                <div className="ad-service-top">
                  <h3>{s.name}</h3>
                  <div className="ad-service-status">
                    <Pill tone={s.active ? "green" : "gray"}>{s.active ? "Active" : "Inactive"}</Pill>
                  </div>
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
          isServerOwner={isServerOwner}
          onSave={saveServiceRecord}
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
function ServicePhoto({ name = "", photo = "" }) {
  const { icon, photo: defaultPhoto } = getServicePicture(name);
  const image = photo || defaultPhoto;
  return (
    <div className={"ad-service-photo" + (image ? "" : " ad-service-photo-empty")} aria-hidden="true">
      <Icon name={icon || "shirt"} size={32} scale={1} />
      {image && <img src={image} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />}
    </div>
  );
}

/* ---------- Add or edit window ---------- */
function ServiceModal({ service, services, isServerOwner, onSave, onClose, onDone }) {
  const isEdit    = !!service;
  const editingId = service ? service.id : undefined;

  const [form, setForm] = useState(
    service
      ? {
          name:        service.name,
          pricePerKg:  String(service.pricePerKg),
          est:         service.est,
          turnaroundHours: String(service.turnaroundHours || 24),
          description: service.description,
          photo:       service.photo || "",
        }
      : { ...EMPTY_FORM, turnaroundHours: "24" }
  );
  const [touched,      setTouched]      = useState({});
  const [submitted,    setSubmitted]    = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving,       setSaving]       = useState(false);
  const [photoFile,    setPhotoFile]    = useState(null);
  const [photoPreview, setPhotoPreview] = useState(form.photo || "");

  const errors = useMemo(
    () => isServerOwner
      ? validateOwnerServiceForm(form, services, editingId)
      : validateServiceForm(form, services, editingId),
    [form, services, editingId, isServerOwner]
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

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const result = await onSave(form, editingId);
      if (!result.ok) {
        setServerErrors(result.errors || {});
        return;
      }
      onDone(isEdit ? "Service updated." : "Service added.");
    } catch (error) {
      setServerErrors({ _form: error.message || "Service could not be saved." });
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
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="service-form" className="ad-btn primary" disabled={saving}>
            {saving ? "Saving…" : "Save service"}
          </button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate>
        <div className="ad-form-grid">
          {serverErrors._form && <p className="ad-error full" role="alert">{serverErrors._form}</p>}
          <div className="full">
            <Field
              id="sv-name"
              label="Service name"
              placeholder="e.g. Wash, Dry & Fold"
              error={show("name")}
              maxLength={isServerOwner ? 100 : 40}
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
            maxLength={isServerOwner ? 9 : 8}
            autoComplete="off"
            value={form.pricePerKg}
            onChange={set("pricePerKg")}
            onBlur={blur("pricePerKg")}
          />

          {isServerOwner ? (
            <Field
              id="sv-est"
              type="number"
              min={1}
              max={720}
              step={1}
              label="Turnaround (hours)"
              error={show("turnaroundHours")}
              value={form.turnaroundHours}
              onChange={set("turnaroundHours")}
              onBlur={blur("turnaroundHours")}
            />
          ) : (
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
          )}

          <div className="full">
            <Field
              id="sv-desc"
              as="textarea"
              rows={3}
              label="Description"
              placeholder="Tell customers what is included."
              error={show("description")}
              maxLength={isServerOwner ? 1000 : 140}
              value={form.description}
              onChange={set("description")}
              onBlur={blur("description")}
            />
            <p className="ad-counter">{form.description.trim().length}/{isServerOwner ? 1000 : 140}</p>
          </div>

          {!isServerOwner && <div className="full">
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
          </div>}
        </div>
      </form>
    </Modal>
  );
}

function validateOwnerServiceForm(form, services, editingId) {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 100) {
    errors.name = "Enter a service name between 2 and 100 characters.";
  } else if (services.some(service => service.id !== editingId && service.name.toLowerCase() === name.toLowerCase())) {
    errors.name = "A service with this name already exists.";
  }

  const price = String(form.pricePerKg).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) > 100000) {
    errors.pricePerKg = "Enter a price from ₱0 to ₱100,000, with up to 2 decimal places.";
  }
  if (form.description.trim().length > 1000) {
    errors.description = "Description must be 1000 characters or fewer.";
  }

  const turnaroundHours = Number(form.turnaroundHours);
  if (!Number.isInteger(turnaroundHours) || turnaroundHours < 1 || turnaroundHours > 720) {
    errors.turnaroundHours = "Enter a turnaround from 1 to 720 hours.";
  }
  return errors;
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

const EMPTY_FORM = {
  name: "", pricePerKg: "", est: EST_OPTIONS[0], description: "", photo: "",
};
