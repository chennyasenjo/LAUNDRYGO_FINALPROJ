import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout, { CustomerUnreadCountContext } from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import CustomerLogo from "../../components/CustomerLogo.jsx";
import { FeedbackDialog } from "./DashboardPage.jsx";
import LogoutConfirmModal from "../../components/shared/LogoutConfirmModal.jsx";
import useCustomerSession from "../../hooks/useCustomerSession.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import useCustomerOrders from "../../hooks/useCustomerOrders.js";
import ProfileLogoutSection from "../../components/profile/LogoutButton.jsx";
import {

  getAvailablePaymentMethods,
  getCustomerOrders,
  getLoyaltyProgress,
  getStatusColors,
} from "../../services/customerPortalData.js";
import { peso } from "../../services/adminService.js";
import { changeCustomerPassword, logout, updateCurrentCustomerProfile } from "../../services/authService.js";

const PROFILE_SHORTCUTS = [
  { id: "addresses", title: "Saved Addresses", description: "Home, work, and other locations", icon: "map-pin" },
  { id: "payment", title: "Payment History", description: "View past transactions", icon: "credit-card" },
  { id: "notifications", title: "Notifications", description: "Order updates, promos, reminders", icon: "bell" },
  { id: "security", title: "Account Security", description: "Manage your account safety", icon: "shield-check" },
  { id: "help", title: "Help & support", description: "Get help with your account or orders", icon: "alert-circle" },
  { id: "legal", title: "Terms & privacy", description: "Review LaundryGo policies", icon: "audit" },
];

const PROFILE_PHOTO_KEY_PREFIX = "laundrygo_customer_profile_photo_v1_";
const CUSTOMER_FEEDBACK_KEY = "laundrygo_customer_feedback_v1";

function readSavedProfilePhoto(customerId) {
  try {
    return window.localStorage.getItem(`${PROFILE_PHOTO_KEY_PREFIX}${customerId}`) || "";
  } catch {
    return "";
  }
}

function syncCustomerFeedbackProfile({ customerId, previousName, name, photo }) {
  if (customerId == null) return;
  try {
    const stored = JSON.parse(window.localStorage.getItem(CUSTOMER_FEEDBACK_KEY) || "[]");
    if (!Array.isArray(stored)) return;
    const id = String(customerId);
    const previousNameKey = String(previousName || "").trim().toLocaleLowerCase();
    let changed = false;
    const nextEntries = stored.map((entry) => {
      if (!entry || typeof entry !== "object") return entry;
      const matchesId = entry.customerId != null && String(entry.customerId) === id;
      const matchesLegacyName = !String(entry.customerId || "").trim() && previousNameKey &&
        String(entry.name || "").trim().toLocaleLowerCase() === previousNameKey;
      if (!matchesId && !matchesLegacyName) return entry;
      const next = { ...entry, customerId: id };
      if (name != null) next.name = name;
      if (photo !== undefined) next.photo = photo || "";
      if (next.name !== entry.name || next.photo !== entry.photo || String(entry.customerId || "") !== id) changed = true;
      return next;
    });
    if (!changed) return;
    window.localStorage.setItem(CUSTOMER_FEEDBACK_KEY, JSON.stringify(nextEntries));
    window.dispatchEvent(new Event("laundrygo-feedback-updated"));
  } catch {
    // Keep profile saving independent if browser storage is unavailable.
  }
}
async function optimizeProfilePhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file?.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size === 0) throw new Error("The selected image is empty.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
  if (typeof createImageBitmap !== "function") throw new Error("Image uploads are not supported by this browser.");

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Could not prepare that image. Try another file.");
  }
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.84);
}

function formFromCustomer(customer) {
  const preferences = customer.preferences || {};

  return {
    name: customer.name || "",
    phone: customer.phone || "",
    email: customer.email || "",
    address: customer.address || "",
    defaultPaymentMethod: preferences.defaultPaymentMethod || "",
  };
}

function normalizedPhone(phone) {
  const compact = phone.trim().replace(/[\s()-]/g, "");
  return compact.startsWith("+63") ? `0${compact.slice(3)}` : compact;
}

function profileTransactionDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

function ProfileHero({ customer, initials, profilePhoto, memberSince, orders, activeOrders, completedOrders, onEdit, onFeedback }) {
  const navigate = useNavigate();
  const unreadCount = useContext(CustomerUnreadCountContext);

  return (
    <section className="customer-profile-hero" aria-label="Customer profile summary">
      <div className="customer-profile-hero__top">
        <CustomerLogo className="customer-profile-hero__brand" />
        <div className="customer-profile-hero__actions">
          <button
            type="button"
            className="customer-profile-hero__notifications"
            onClick={onFeedback}
            aria-label="Give feedback"
            title="Give feedback"
          >
            <PictureIcon name="message-square" size={18} />
          </button>
          <button
            type="button"
            className="customer-profile-hero__notifications"
            onClick={() => navigate("/alerts")}
            aria-label="Notifications"
          >
            <PictureIcon name="bell" size={18} />
            {unreadCount > 0 && <span aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="customer-profile-hero__identity">
        <div className="customer-profile-hero__avatar-wrap">
          <div className="customer-profile-hero__avatar">
            {profilePhoto
              ? <img src={profilePhoto} alt={`${customer.name || "Customer"} profile`} />
              : <span aria-hidden="true">{initials || "JA"}</span>}
          </div>
          <button type="button" onClick={onEdit} aria-label="Edit profile details">
            <PictureIcon name="edit" size={13} />
          </button>
        </div>
        <h1>{customer.name}</h1>
        {(customer.address || customer.email || customer.phone) && (
          <p className="customer-profile-hero__location">
            {customer.address ? <><PictureIcon name="map-pin" size={12} /> {customer.address}</> : customer.email || customer.phone}
          </p>
        )}
        {memberSince && <p className="customer-profile-hero__member">Customer since {memberSince}</p>}
      </div>

      <div className="customer-profile-hero__stats" aria-busy={!orders.available}>
        <div><strong>{orders.available ? orders.total : "—"}</strong><span>Orders</span></div>
        <div><strong>{orders.available ? activeOrders : "—"}</strong><span>Active</span></div>
        <div><strong>{orders.available ? completedOrders : "—"}</strong><span>Done</span></div>
        <div><strong>{orders.spent === null ? "—" : peso(orders.spent)}</strong><span>Spent</span></div>
      </div>
    </section>
  );
}

export default function ProfileNew() {
  const { customer, loading, error: loadError } = useCustomerSession();
  const { orders, loading: ordersLoading, error: ordersError } = useCustomerOrders(customer);
  const { settings, error: settingsError } = usePublicShopSettings();

  if (loading) {
    return (
      <CustomerLayout>
        <CustomerPageHeader title="My Profile" subtitle="Manage your personal information" />
        <p className="profile-page-state" role="status">Loading profile…</p>
      </CustomerLayout>
    );
  }

  if (loadError || !customer) {
    return (
      <CustomerLayout>
        <CustomerPageHeader title="My Profile" subtitle="Manage your personal information" />
        <p className="profile-page-state profile-page-state--error" role="alert">
          {loadError || "Your profile could not be loaded. Please sign in again."}
        </p>
      </CustomerLayout>
    );
  }

  return (
    <ProfileEditor
      customer={customer}
      customerOrders={orders}
      ordersLoading={ordersLoading}
      ordersError={ordersError}
      settings={settings}
      settingsError={settingsError}
    />
  );
}

function ProfileEditor({ customer, customerOrders, ordersLoading, ordersError, settings, settingsError }) {
  const navigate = useNavigate();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const profilePhotoInputRef = useRef(null);
  const [profilePhoto, setProfilePhoto] = useState(() => readSavedProfilePhoto(customer.id));
  const [draftProfilePhoto, setDraftProfilePhoto] = useState(() => readSavedProfilePhoto(customer.id));
  const [profilePhotoError, setProfilePhotoError] = useState("");
  const [formData, setFormData] = useState(() => formFromCustomer(customer));
  const [savedForm, setSavedForm] = useState(() => formFromCustomer(customer));
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [profileSnapshot, setProfileSnapshot] = useState(null);
  const [focusAddressOnOpen, setFocusAddressOnOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [securityValues, setSecurityValues] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [securitySaving, setSecuritySaving] = useState(false);
  const [securityError, setSecurityError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const isDirty = JSON.stringify(formData) !== JSON.stringify(savedForm) || draftProfilePhoto !== profilePhoto;
  const errors = useMemo(() => {
    const result = {};
    if (!formData.name.trim()) result.name = "Name is required.";
    if (!/^09\d{9}$/.test(normalizedPhone(formData.phone))) {
      result.phone = "Enter a Philippine mobile number (09XXXXXXXXX).";
    }
    return result;
  }, [formData]);

  const orders = useMemo(() => getCustomerOrders(customerOrders, customer), [customerOrders, customer]);
  const ordersAvailable = !ordersLoading && !ordersError;
  const loyalty = getLoyaltyProgress(orders, settings?.loyalty);
  const loyaltyPercent = loyalty.enabled && loyalty.target > 0
    ? Math.min(100, Math.round((loyalty.current / loyalty.target) * 100))
    : 0;
  const availablePayments = getAvailablePaymentMethods(settings);
  const validSavedPayment = availablePayments.some((method) => method.id === formData?.defaultPaymentMethod);
  const recentOrders = orders.slice(0, 3);
  const completedOrders = orders.filter((order) => order.status === "Released").length;
  const activeOrders = orders.filter((order) => !["Released", "Rejected"].includes(order.status)).length;
  const totalSpent = ordersAvailable
    ? orders.reduce(
      (sum, order) => sum + (order.payment?.state === "paid" ? Number(order.payment.amount || order.total || 0) : 0),
      0,
    )
    : null;

  useEffect(() => {
    if (!isDirty) return undefined;
    const warnBeforeLeave = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [isDirty]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const updateViewportWidth = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", updateViewportWidth);
    return () => window.removeEventListener("resize", updateViewportWidth);
  }, []);

  useEffect(() => {
    if (!profileEditorOpen || !focusAddressOnOpen) return;
    document.getElementById("profile-address")?.focus();
  }, [profileEditorOpen, focusAddressOnOpen]);

  const markTouched = (field) => setTouched((previous) => ({ ...previous, [field]: true }));
  const updateField = (field, value) => setFormData((previous) => ({ ...previous, [field]: value }));
  const visibleError = (field) => (submitted || touched[field] ? errors[field] : "");

  const closeProfileEditor = useCallback(() => {
    if (profileSnapshot) {
      setFormData((previous) => ({ ...previous, ...profileSnapshot }));
      setDraftProfilePhoto(profileSnapshot.profilePhoto || profilePhoto);
    }
    setTouched((previous) => {
      const next = { ...previous };
      delete next.name;
      delete next.phone;
      return next;
    });
    setSubmitted(false);
    setProfileSnapshot(null);
    setProfileEditorOpen(false);
    setFocusAddressOnOpen(false);
  }, [profilePhoto, profileSnapshot]);

  useEffect(() => {
    if (!profileEditorOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeProfileEditor();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeProfileEditor, profileEditorOpen]);

  function openProfileEditor({ focusAddress = false } = {}) {
    setProfileSnapshot({
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      address: formData.address,
      profilePhoto: draftProfilePhoto,
    });
    setProfilePhotoError("");
    setFocusAddressOnOpen(focusAddress);
    setProfileEditorOpen(true);
  }

  function discardChanges() {
    setFormData(savedForm);
    setDraftProfilePhoto(profilePhoto);
    setProfilePhotoError("");
    setTouched({});
    setSubmitted(false);
  }

  async function handleProfilePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setProfilePhotoError("");
      setDraftProfilePhoto(await optimizeProfilePhoto(file));
    } catch (error) {
      setProfilePhotoError(error instanceof Error ? error.message : "Could not load that image.");
    }
  }

  async function saveChanges() {
    setSubmitted(true);
    if (Object.keys(errors).length || saving) return;

    const hasPhotoChanges = draftProfilePhoto !== profilePhoto;
    if (hasPhotoChanges) {
      try {
        const photoKey = `${PROFILE_PHOTO_KEY_PREFIX}${customer.id}`;
        if (draftProfilePhoto) window.localStorage.setItem(photoKey, draftProfilePhoto);
        else window.localStorage.removeItem(photoKey);
        syncCustomerFeedbackProfile({ customerId: customer.id, previousName: customer.name, photo: draftProfilePhoto });
        setProfilePhoto(draftProfilePhoto);
        setProfileSnapshot((previous) => previous ? { ...previous, profilePhoto: draftProfilePhoto } : previous);
      } catch {
        setProfilePhotoError("The photo could not be saved on this device. Try a smaller image.");
        return;
      }
    }

    setSaving(true);
    try {
      const result = await updateCurrentCustomerProfile({
        name: formData.name,
        email: formData.email,
        phone: normalizedPhone(formData.phone),
        address: formData.address,
        preferences: {
          ...(customer.preferences || {}),
          defaultPaymentMethod: validSavedPayment ? formData.defaultPaymentMethod : "",
        },
      });

      if (!result.ok) {
        if (result.errors) {
          setTouched((previous) => ({ ...previous, ...Object.fromEntries(Object.keys(result.errors).map((field) => [field, true])) }));
        } else {
          setToast(hasPhotoChanges
            ? "Your photo was saved on this device, but your profile details could not be updated."
            : result.error || "Could not save your profile.");
        }
        return;
      }

      const nextForm = formFromCustomer(result.customer);
      syncCustomerFeedbackProfile({ customerId: customer.id, previousName: customer.name, name: nextForm.name, photo: draftProfilePhoto });
      setFormData(nextForm);
      setSavedForm(nextForm);
      setDraftProfilePhoto(draftProfilePhoto);
      setTouched({});
      setSubmitted(false);
      setProfileSnapshot(null);
      setProfileEditorOpen(false);
      setToast("Profile saved");
    } catch (error) {
      setToast(hasPhotoChanges
        ? "Your photo was saved on this device, but your profile details could not be updated."
        : error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  function handleMoreClick(id) {
    if (id === "addresses") {
      openProfileEditor({ focusAddress: true });
    } else if (id === "payment") {
      navigate("/payment-history");
    } else if (id === "notifications") {
      navigate("/alerts");
    } else if (id === "security") {
      setSecurityValues({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSecurityError("");
      setSecurityOpen(true);
    } else {
      setToast("Help information is not available yet.");
    }
  }

  async function saveNewPassword(event) {
    event.preventDefault();
    setSecurityError("");
    setSecuritySaving(true);
    try {
      const result = await changeCustomerPassword(securityValues);
      setSecurityOpen(false);
      setSecurityValues({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setToast(result?.message || "Password updated successfully.");
    } catch (error) {
      setSecurityError(error.message || "Could not update your password.");
    } finally {
      setSecuritySaving(false);
    }
  }

  async function handleLogout() {
    if (isDirty) {
      setLogoutConfirmOpen(true);
      return;
    }

    await completeLogout();
  }

  async function completeLogout() {
    setLoggingOut(true);
    let logoutWarning = "";

    try {
      await logout();
    } catch (error) {
      logoutWarning = error instanceof Error
        ? error.message
        : "You were signed out on this device, but the server could not confirm logout.";
    } finally {
      navigate("/login", {
        replace: true,
        state: logoutWarning ? { logoutWarning } : undefined,
      });
      setLoggingOut(false);
    }
  }

  async function confirmLogout() {
    setLogoutConfirmOpen(false);
    await completeLogout();
  }

  const memberSince = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString("en-PH", { month: "long", year: "numeric" })
    : "";
  const initials = customer.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <CustomerLayout>
      <div className="portal-profile portal-profile--customer">
        <ProfileHero
          customer={customer}
          initials={initials}
          profilePhoto={profilePhoto}
          memberSince={memberSince}
          orders={{ available: ordersAvailable, total: orders.length, spent: totalSpent }}
          activeOrders={activeOrders}
          completedOrders={completedOrders}
          onEdit={() => openProfileEditor()}
          onFeedback={() => setFeedbackOpen(true)}
        />
        {feedbackOpen && <FeedbackDialog customerId={customer.id} customerName={customer.name} customerPhoto={profilePhoto} onClose={() => setFeedbackOpen(false)} />}

        <div className="portal-profile__container">
          <div className={`portal-profile__content${viewportWidth < 1024 ? " profile-content--single" : ""}`}>
            {ordersError && <p className="profile-page-state profile-page-state--error" role="alert">{ordersError}</p>}
              <section className="portal-profile__highlight profile-loyalty-card">
                <div className="profile-loyalty-header">
                  <div className="profile-highlight-title">
                    <span className="profile-loyalty-icon"><PictureIcon name="sparkles" size={18} /></span>
                    <span className="profile-loyalty-copy">
                      <span className="profile-loyalty-title">Loyalty Rewards</span>
                      {loyalty.enabled && <small>{loyalty.target} orders = {loyalty.reward}</small>}
                    </span>
                  </div>
                  {loyalty.enabled && (
                    <div className="profile-loyalty-count">
                      <strong>{loyalty.current}/{loyalty.target}</strong>
                      <span>{loyaltyPercent}%</span>
                    </div>
                  )}
                </div>
                {loyalty.enabled ? (
                  <>
                    <div className="profile-loyalty-track" role="progressbar" aria-label="Loyalty reward progress" aria-valuemin={0} aria-valuemax={loyalty.target} aria-valuenow={loyalty.current}>
                      <span style={{ width: `${loyaltyPercent}%` }} />
                    </div>
                    <p className="profile-loyalty-message">
                      {loyalty.isUnlocked ? `🎉 You’ve earned: ${loyalty.reward}!` : loyalty.reward}
                    </p>
                  </>
                ) : <p>The loyalty program is currently unavailable.</p>}
                {settingsError && <p className="profile-page-state--error" role="status">Shop rewards could not be refreshed.</p>}
              </section>

              <section className="profile-shortcuts" aria-label="Profile shortcuts">
                {PROFILE_SHORTCUTS.map((item) => (
                  <button
                    type="button"
                    className={`profile-shortcut profile-shortcut--${item.id}`}
                    key={item.id}
                    onClick={() => handleMoreClick(item.id)}
                  >
                    <span className="profile-shortcut__icon">
                      <PictureIcon name={item.icon} size={18} />
                    </span>
                    <span className="profile-shortcut__copy">
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                    </span>
                    <PictureIcon name="chevron-right" size={16} className="profile-shortcut__chevron" />
                  </button>
                ))}
              </section>

              {isDirty && (
                <section className="portal-profile__card profile-personal-card has-unsaved" aria-label="Unsaved profile changes">
                  <div className="profile-save-bar">
                    <span>Unsaved changes</span>
                    <div>
                      <button type="button" className="profile-discard" onClick={discardChanges}>Discard</button>
                      <button type="button" className="profile-save" onClick={saveChanges} disabled={saving}>
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </div>
                </section>
              )}

              <aside className="portal-profile__side">
                {/* LOG OUT BUTTON */}
                <ProfileLogoutSection
                  onLogout={handleLogout}
                  disabled={loggingOut}
                  loggingOut={loggingOut}
                />
              </aside>
          </div>
        </div>
      </div>
      {profileEditorOpen && (
        <div
          className="profile-edit-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeProfileEditor();
          }}
        >
          <section
            className="profile-edit-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-edit-title"
          >
            <header className="profile-edit-dialog__header">
              <button type="button" className="profile-edit-dialog__back" aria-label="Back to profile" onClick={closeProfileEditor}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <div>
                <h2 id="profile-edit-title">{focusAddressOnOpen ? "Saved Addresses" : "Edit profile"}</h2>
                <p>{focusAddressOnOpen ? "Manage your saved delivery and contact location." : "Update your contact details and location."}</p>
              </div>
              <button type="button" aria-label="Close profile editor" onClick={closeProfileEditor}>×</button>
            </header>
            <div className="profile-edit-dialog__fields">
              <div className="profile-photo-field">
                <label>Profile photo</label>
                <div className="profile-photo-field__control">
                  <div className="profile-photo-field__preview" aria-label="Profile photo preview">
                    {draftProfilePhoto
                      ? <img src={draftProfilePhoto} alt="Profile photo preview" />
                      : <span aria-hidden="true">{initials || "JA"}</span>}
                  </div>
                  <div className="profile-photo-field__actions">
                    <p>Choose a clear photo. It will appear on your profile and with feedback you choose to share.</p>
                    <button type="button" className="profile-photo-field__choose" onClick={() => profilePhotoInputRef.current?.click()}>Choose photo</button>
                    {draftProfilePhoto && <button type="button" className="profile-photo-field__remove" onClick={() => { setDraftProfilePhoto(""); setProfilePhotoError(""); }}>Remove photo</button>}
                    <input ref={profilePhotoInputRef} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a profile photo" tabIndex={-1} onChange={handleProfilePhotoChange} />
                  </div>
                </div>
                {profilePhotoError && <p className="profile-photo-field__error" role="alert">{profilePhotoError}</p>}
              </div>
              <div className="portal-profile__field">
                <label htmlFor="profile-name">Full name</label>
                <input
                  id="profile-name"
                  autoFocus
                  value={formData.name}
                  aria-invalid={Boolean(visibleError("name"))}
                  aria-describedby={visibleError("name") ? "profile-name-error" : undefined}
                  onChange={(event) => updateField("name", event.target.value)}
                  onBlur={() => markTouched("name")}
                />
                {visibleError("name") && <span className="profile-field-error" id="profile-name-error">{visibleError("name")}</span>}
              </div>
              <div className="portal-profile__field">
                <label htmlFor="profile-address">Location</label>
                <input
                  id="profile-address"
                  autoComplete="street-address"
                  value={formData.address}
                  onChange={(event) => updateField("address", event.target.value)}
                />
              </div>
              <div className="portal-profile__field">
                <label htmlFor="profile-phone">Phone number</label>
                <input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  value={formData.phone}
                  aria-invalid={Boolean(visibleError("phone"))}
                  aria-describedby={visibleError("phone") ? "profile-phone-error" : undefined}
                  onChange={(event) => updateField("phone", event.target.value)}
                  onBlur={() => markTouched("phone")}
                />
                {visibleError("phone") && <span className="profile-field-error" id="profile-phone-error">{visibleError("phone")}</span>}
              </div>
              <div className="portal-profile__field">
                <label htmlFor="profile-email">Email address</label>
                <input id="profile-email" type="email" value={formData.email} readOnly />
              </div>
            </div>
            <footer className="profile-edit-dialog__actions">
              <button type="button" className="profile-edit-dialog__cancel" onClick={closeProfileEditor}>Cancel</button>
              <button type="button" className="profile-edit-dialog__save" onClick={saveChanges} disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </footer>
          </section>
        </div>
      )}
      {securityOpen && (
        <div className="profile-edit-overlay" onMouseDown={(event) => event.target === event.currentTarget && !securitySaving && setSecurityOpen(false)}>
          <form className="profile-edit-dialog profile-security-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-security-title" onSubmit={saveNewPassword}>
            <header className="profile-edit-dialog__header">
              <button type="button" className="profile-edit-dialog__back" aria-label="Back to profile" onClick={() => setSecurityOpen(false)} disabled={securitySaving}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <div><h2 id="profile-security-title">Account Security</h2><p>Update your password to keep your account safe.</p></div>
              <button type="button" aria-label="Close account security" onClick={() => setSecurityOpen(false)} disabled={securitySaving}>×</button>
            </header>
            <div className="profile-edit-dialog__fields">
              {[ ["currentPassword", "Current password", "current-password"], ["newPassword", "New password", "new-password"], ["confirmPassword", "Confirm new password", "new-password"] ].map(([key, label, autocomplete]) => (
                <div className="portal-profile__field" key={key}>
                  <label htmlFor={`security-${key}`}>{label}</label>
                  <input id={`security-${key}`} type="password" autoComplete={autocomplete} required value={securityValues[key]} onChange={(event) => setSecurityValues((previous) => ({ ...previous, [key]: event.target.value }))} />
                </div>
              ))}
              <p className="profile-security-hint">Use 8–128 characters, including uppercase, lowercase, and a number.</p>
              {securityError && <p className="profile-security-error" role="alert">{securityError}</p>}
            </div>
            <footer className="profile-edit-dialog__actions">
              <button type="button" className="profile-edit-dialog__cancel" onClick={() => setSecurityOpen(false)} disabled={securitySaving}>Cancel</button>
              <button type="submit" className="profile-edit-dialog__save" disabled={securitySaving}>{securitySaving ? "Updating…" : "Update password"}</button>
            </footer>
          </form>
        </div>
      )}
      <LogoutConfirmModal
        open={logoutConfirmOpen}
        pending={loggingOut}
        title="Discard unsaved changes?"
        message="Your profile edits have not been saved. Log out and discard them?"
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={confirmLogout}
      />
      {toast && <div className="profile-toast" role="status">{toast}</div>}
    </CustomerLayout>
  );
}
