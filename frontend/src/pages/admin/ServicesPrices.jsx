import { useMemo, useState } from "react";
import { AdminPage, ConfirmModal, EmptyState, Field, Icon, Modal, Pill, getServicePicture, useToastState } from "./AdminUI";
import AddOnCards from "../../components/shared/AddOnCards.jsx";
import { EST_OPTIONS, currentAccount, peso } from "../../services/adminService";
import { apiRequest, resolveApiUrl } from "../../services/api.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";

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
    minimumWeightKg: Number(service.minimumWeightKg ?? 0.5),
    description: service.description || "",
    turnaroundHours,
    est: `${turnaroundHours} hours`,
    photo: service.photoUrl ? resolveApiUrl(service.photoUrl) : "",
    active: Boolean(service.isActive),
  };
}

function toAdminAddOn(addOn) {
  return {
    id: addOn.id,
    code: addOn.code,
    name: addOn.name,
    description: addOn.description || "",
    pricePerLoad: Number(addOn.pricePerLoad),
    unit: addOn.unit || "load",
    isActive: addOn.isActive !== false,
  };
}

export default function ServicesPrices() {
  const isServerOwner = Boolean(currentAccount()?.role === "owner" && currentAccount()?.serverAuth);
  const [serverServices, setServerServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [addOns, setAddOns] = useState([]);
  const [addOnsLoading, setAddOnsLoading] = useState(true);
  const [addOnsError, setAddOnsError] = useState("");
  const services = serverServices;
  const [toastEl, toast] = useToastState();

  const [filter,  setFilter]  = useState("all");
  const [modal,   setModal]   = useState(null); // { service } — service is null when adding
  const [confirm, setConfirm] = useState(null); // { type: "deactivate", service }
  const [addOnModal, setAddOnModal] = useState(null);

  const refreshServices = async () => {
    try {
      const items = await apiRequest("/api/owner/services");
      setServerServices(items.map(toAdminService));
      setServicesError("");
    } catch (error) {
      setServicesError(error.message || "Services could not be loaded.");
    } finally {
      setServicesLoading(false);
    }
  };
  useLiveRefresh(refreshServices, { eventNames: ["lg-catalog-updated"] });

  const refreshAddOns = async () => {
    try {
      const items = await apiRequest("/api/owner/add-ons", { cache: "no-store" });
      setAddOns(items.map(toAdminAddOn));
      setAddOnsError("");
    } catch (error) {
      setAddOnsError(error.message || "Add-ons could not be loaded.");
    } finally {
      setAddOnsLoading(false);
    }
  };
  useLiveRefresh(refreshAddOns, { eventNames: ["lg-catalog-updated"] });

  const activeCount = services.filter((s) => s.active).length;
  const counts = { all: services.length, active: activeCount, inactive: services.length - activeCount };
  const list   = services.filter((s) =>
    filter === "all" || (filter === "active" ? s.active : !s.active)
  );

  async function saveServiceRecord(form, editingId, photoFile, removePhoto) {
    try {
      const item = await apiRequest(
        editingId ? `/api/owner/services/${editingId}` : "/api/owner/services",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim() || null,
            pricePerKg: Number(form.pricePerKg),
            minimumWeightKg: Number(form.minimumWeightKg),
            turnaroundHours: Number(form.turnaroundHours),
            photoDataUrl: photoFile ? form.photo : undefined,
            removePhoto,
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

  async function saveAddOnRecord(form, addOn) {
    try {
      const item = await apiRequest(
        addOn ? `/api/owner/add-ons/${addOn.id}` : "/api/owner/add-ons",
        {
          method: addOn ? "PUT" : "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim() || null,
            pricePerLoad: Number(form.pricePerLoad),
            unit: form.unit,
            isActive: form.isActive,
          }),
        },
      );
      const next = toAdminAddOn(item);
      setAddOns(current => addOn
        ? current.map(existing => existing.id === next.id ? next : existing)
        : [...current, next].sort((a, b) => a.name.localeCompare(b.name)));
      setAddOnsError("");
      notifyCustomerCatalogChanged();
      return { ok: true };
    } catch (error) {
      const fieldErrors = Object.fromEntries(
        Object.entries(error.fieldErrors || {}).map(([field, messages]) => [
          field,
          Array.isArray(messages) ? messages.join(" ") : messages,
        ]),
      );
      if (Object.keys(fieldErrors).length === 0) fieldErrors._form = error.message || "Add-on could not be saved.";
      return { ok: false, errors: fieldErrors };
    }
  }

  async function setOwnerAddOnActive(addOn, isActive) {
    const item = await apiRequest(`/api/owner/add-ons/${addOn.id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
    const next = toAdminAddOn(item);
    setAddOns(current => current.map(existing => existing.id === next.id ? next : existing));
    setAddOnsError("");
    notifyCustomerCatalogChanged();
  }

  function toggleAddOn(addOn, isActive) {
    setOwnerAddOnActive(addOn, isActive)
      .then(() => toast(`${addOn.name} is ${isActive ? "active" : "now inactive"}.`))
      .catch(error => toast(error.message || "Add-on could not be updated.", "error"));
  }

  function activate(service) {
    setOwnerServiceActive(service, true)
      .then(() => toast(service.name + " is active."))
      .catch(error => toast(error.message || "Service could not be activated.", "error"));
  }

  async function handleConfirm() {
    if (!confirm) return;
    try {
      if (confirm.type === "delete-service") {
        await apiRequest(`/api/owner/services/${confirm.service.id}`, { method: "DELETE" });
        setServerServices(current => current.filter(service => service.id !== confirm.service.id));
        notifyCustomerCatalogChanged();
        toast(`${confirm.service.name} was deleted.`);
      } else {
        await setOwnerServiceActive(confirm.service, false);
        toast(confirm.service.name + " is now inactive.");
      }
      setConfirm(null);
    } catch (error) {
      toast(error.message || "Service could not be updated.", "error");
    }
  }

  async function deleteAddOn(addOn) {
    try {
      await apiRequest(`/api/owner/add-ons/${addOn.id}`, { method: "DELETE" });
      setAddOns(current => current.filter(item => item.id !== addOn.id));
      notifyCustomerCatalogChanged();
      toast(`${addOn.name} was deleted.`);
    } catch (error) {
      toast(error.message || "Add-on could not be deleted.", "error");
    }
  }

  return (
    <AdminPage
      title="Services & Prices"
      subtitle={activeCount + (activeCount === 1 ? " active service" : " active services")}
      className="admin-services-page"
      showNotifications={false}
      actions={
        isServerOwner && (
          <button type="button" className="ad-btn primary ad-service-add-btn" onClick={() => setModal({ service: null })}>
            <Icon name="plus" /> Add service
          </button>
        )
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

      {servicesError && <p className="ad-notice error" role="alert">{servicesError}</p>}

      {/* Service list */}
      {servicesLoading ? (
        <p className="ad-notice" role="status">Loading services…</p>
      ) : list.length === 0 ? (
        servicesError ? null : <div style={{ marginTop: 14 }}>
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
                    <span className="ad-service-minimum">Minimum {s.minimumWeightKg} kg</span>
                  </div>
                </div>
                <div className="ad-service-included">
                  <h4>Included</h4>
                  <div>
                    <Icon name="check" size={15} />
                    <span>{s.description}</span>
                  </div>
                </div>
                {isServerOwner && (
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
                    <button type="button" className="ad-btn danger small" onClick={() => setConfirm({ type: "delete-service", service: s })}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="ad-addon-section" aria-labelledby="admin-addons-heading">
        <div className="ad-addon-section-heading">
          <div>
            <h2 id="admin-addons-heading">Add-ons</h2>
            <p>Optional laundry extras and their unit-based prices.</p>
          </div>
          {isServerOwner && (
            <button
              type="button"
              className="ad-btn primary ad-addon-add-btn"
              onClick={() => setAddOnModal({ addOn: null })}
            >
              <Icon name="plus" /> Add add-on
            </button>
          )}
        </div>

        {!isServerOwner && (
          <p className="ad-notice" role="note">Catalog management requires an authenticated Admin account.</p>
        )}
        {addOnsError && <p className="ad-notice error" role="alert">{addOnsError}</p>}
        {addOnsLoading ? (
          <p className="ad-notice" role="status">Loading add-ons…</p>
        ) : addOns.length ? (
          <AddOnCards
            items={addOns}
            onEdit={isServerOwner ? addOn => setAddOnModal({ addOn }) : undefined}
            onToggle={isServerOwner ? toggleAddOn : undefined}
            onDelete={isServerOwner ? deleteAddOn : undefined}
          />
        ) : addOnsError ? null : (
          <div style={{ marginTop: 14 }}>
            <EmptyState title="No add-ons yet" text="Add an optional extra for your laundry customers." />
          </div>
        )}
      </section>

      {/* Add / Edit modal */}
      {modal && (
        <ServiceModal
          service={modal.service}
          services={services}
          onSave={saveServiceRecord}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
        />
      )}

      {addOnModal && (
        <AddOnModal
          addOn={addOnModal.addOn}
          onSave={saveAddOnRecord}
          onClose={() => setAddOnModal(null)}
          onDone={message => {
            setAddOnModal(null);
            toast(message);
          }}
        />
      )}

      {/* Deactivate confirmation */}
      {confirm && (
        <ConfirmModal
          title={confirm.type === "delete-service"
            ? `Delete ${confirm.service.name}?`
            : `Deactivate ${confirm.service.name}?`}
          text={confirm.type === "delete-service"
            ? "This service can only be deleted if it has no order history."
            : "Customers will not see this service when they browse. Orders that were already placed are not changed."}
          confirmLabel={confirm.type === "delete-service" ? "Delete" : "Deactivate"}
          danger
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toastEl}
    </AdminPage>
  );
}

function AddOnModal({ addOn, onSave, onClose, onDone }) {
  const isEdit = Boolean(addOn);
  const [form, setForm] = useState(addOn
    ? {
        name: addOn.name,
        description: addOn.description || "",
        pricePerLoad: String(addOn.pricePerLoad),
        unit: addOn.unit || "load",
        isActive: addOn.isActive,
      }
    : { name: "", description: "", pricePerLoad: "", unit: "load", isActive: true });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined, _form: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    const validation = validateAddOnForm(form);
    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const result = await onSave(form, addOn);
      if (!result.ok) {
        setErrors(result.errors || {});
        return;
      }
      onDone(isEdit ? "Add-on updated." : "Add-on added.");
    } catch (error) {
      setErrors({ _form: error.message || "Add-on could not be saved." });
    } finally {
      setSaving(false);
    }
  }

  const nameError = submitted && form.name.trim().length < 2
    ? "Enter an add-on name with at least 2 characters."
    : errors.name;
  const descriptionError = submitted && form.description.trim().length > 500
    ? "Description must be 500 characters or fewer."
    : errors.description;
  const priceError = submitted && !/^\d+(\.\d{1,2})?$/.test(form.pricePerLoad.trim())
    ? "Enter a price with up to 2 decimal places."
    : errors.pricePerLoad;

  return (
    <Modal
      title={isEdit ? "Edit add-on" : "Add add-on"}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="addon-form" className="ad-btn primary" disabled={saving}>
            {saving ? "Saving…" : "Save add-on"}
          </button>
        </>
      )}
    >
      <form id="addon-form" onSubmit={submit} noValidate>
        <div className="ad-form-grid">
          {errors._form && <p className="ad-error full" role="alert">{errors._form}</p>}
          <div className="full">
            <Field
              id="addon-name"
              label="Add-on name"
              placeholder="e.g. Fabric conditioner"
              maxLength={100}
              autoComplete="off"
              value={form.name}
              error={nameError}
              onChange={event => update("name", event.target.value)}
            />
          </div>
          <div className="full">
            <Field
              id="addon-description"
              as="textarea"
              rows={3}
              label="Short description"
              placeholder="Describe this optional extra."
              maxLength={500}
              value={form.description}
              error={descriptionError}
              onChange={event => update("description", event.target.value)}
            />
          </div>
          <Field
            id="addon-price"
            label="Price per unit (₱)"
            inputMode="decimal"
            maxLength={9}
            value={form.pricePerLoad}
            error={priceError}
            onChange={event => update("pricePerLoad", event.target.value.replace(/[^\d.]/g, ""))}
          />
          <Field
            id="addon-unit"
            as="select"
            label="Unit"
            value={form.unit}
            onChange={event => update("unit", event.target.value)}
          >
              <option value="load">Load</option>
              <option value="set">Set</option>
              <option value="order">Order</option>
          </Field>
          <div className="ad-field">
            <span className="ad-field-label">Availability</span>
            <label className="ad-addon-active-field" htmlFor="addon-active">
              <input
                id="addon-active"
                type="checkbox"
                checked={form.isActive}
                onChange={event => update("isActive", event.target.checked)}
              />
              Active
            </label>
            <p className="ad-addon-active-hint">Inactive add-ons stay visible to staff but are hidden from customers.</p>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function validateAddOnForm(form) {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 100) {
    errors.name = "Enter an add-on name between 2 and 100 characters.";
  }
  if (form.description.trim().length > 500) {
    errors.description = "Description must be 500 characters or fewer.";
  }
  const price = form.pricePerLoad.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) > 100000) {
    errors.pricePerLoad = "Enter a price from ₱0 to ₱100,000, with up to 2 decimal places.";
  }
  return errors;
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
function ServiceModal({ service, services, onSave, onClose, onDone }) {
  const isEdit    = !!service;
  const editingId = service ? service.id : undefined;

  const [form, setForm] = useState(
    service
      ? {
          name:        service.name,
          pricePerKg:  String(service.pricePerKg),
          minimumWeightKg: String(service.minimumWeightKg ?? 0.5),
          est:         service.est,
          turnaroundHours: String(service.turnaroundHours || 24),
          description: service.description,
          photo:       service.photo || "",
        }
      : { ...EMPTY_FORM, minimumWeightKg: "0.5", turnaroundHours: "24" }
  );
  const [touched,      setTouched]      = useState({});
  const [submitted,    setSubmitted]    = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving,       setSaving]       = useState(false);
  const [photoFile,    setPhotoFile]    = useState(null);
  const [photoPreview, setPhotoPreview] = useState(form.photo || "");
  const [readingPhoto, setReadingPhoto] = useState(false);

  const errors = useMemo(
    () => validateOwnerServiceForm(form, services, editingId),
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
    e.target.value = "";
    if (!file) return;
    
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setServerErrors((s) => ({ ...s, photo: "Please upload a PNG, JPG, or WebP image." }));
      return;
    }
    
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setServerErrors((s) => ({ ...s, photo: "Choose an image from 1 byte to 5 MB." }));
      return;
    }
    
    setPhotoFile(file);
    setServerErrors((s) => ({ ...s, photo: undefined }));
    setReadingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setPhotoFile(null);
        setServerErrors((s) => ({ ...s, photo: "The selected photo could not be read. Please choose it again." }));
        return;
      }
      setPhotoPreview(reader.result);
      setForm((f) => ({ ...f, photo: reader.result }));
    };
    reader.onerror = () => {
      setPhotoFile(null);
      setServerErrors((s) => ({ ...s, photo: "The selected photo could not be read. Please choose it again." }));
    };
    reader.onloadend = () => setReadingPhoto(false);
    reader.readAsDataURL(file);
  }
  
  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview("");
    setForm((f) => ({ ...f, photo: "" }));
    setServerErrors((s) => ({ ...s, photo: undefined }));
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length || serverErrors.photo) return;
    setSaving(true);
    try {
      const result = await onSave(
        form,
        editingId,
        photoFile,
        isEdit && !form.photo && Boolean(service.photo),
      );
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
          <button
            type="submit"
            form="service-form"
            className="ad-btn primary"
            disabled={saving || readingPhoto || Boolean(serverErrors.photo)}
          >
            {saving ? "Saving…" : readingPhoto ? "Reading photo…" : "Save service"}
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
              maxLength={100}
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
            maxLength={9}
            autoComplete="off"
            value={form.pricePerKg}
            onChange={set("pricePerKg")}
            onBlur={blur("pricePerKg")}
          />

          <Field
            id="sv-min-weight"
            type="number"
            min={0.1}
            max={50}
            step={0.1}
            label="Minimum weight (kg)"
            error={show("minimumWeightKg")}
            value={form.minimumWeightKg}
            onChange={set("minimumWeightKg")}
            onBlur={blur("minimumWeightKg")}
          />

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

          <div className="full">
            <Field
              id="sv-desc"
              as="textarea"
              rows={3}
              label="Description"
              placeholder="Tell customers what is included."
              error={show("description")}
              maxLength={1000}
              value={form.description}
              onChange={set("description")}
              onBlur={blur("description")}
            />
            <p className="ad-counter">{form.description.trim().length}/1000</p>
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
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                />
                <label htmlFor="sv-photo" className="ad-photo-upload-label">
                  <Icon name="image-plus" size={32} />
                  <span>Click to upload photo</span>
                  <small>PNG, JPG, or WebP up to 5 MB</small>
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
  const minimumWeightKg = Number(form.minimumWeightKg);
  if (!Number.isFinite(minimumWeightKg) || minimumWeightKg <= 0 || minimumWeightKg > 50) {
    errors.minimumWeightKg = "Enter a minimum weight greater than 0 and no more than 50 kg.";
  }
  return errors;
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

const EMPTY_FORM = {
  name: "", pricePerKg: "", minimumWeightKg: "0.5", est: EST_OPTIONS[0], description: "", photo: "",
};
