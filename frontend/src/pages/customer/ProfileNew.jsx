import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { FeedbackDialog } from "./DashboardPage.jsx";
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
import { changeCustomerPassword, updateCurrentCustomerProfile } from "../../services/authService.js";

const MORE_ITEMS = [
  { id: "help", title: "Help & support", icon: "alert-circle" },
  { id: "legal", title: "Terms & privacy", icon: "audit" },
];

const PROFILE_SHORTCUTS = [
  { id: "addresses", title: "Saved Addresses", description: "Home, work, and other locations", icon: "map-pin" },
  { id: "payment", title: "Payment History", description: "View past transactions", icon: "credit-card" },
  { id: "notifications", title: "Notifications", description: "Order updates, promos, reminders", icon: "bell" },
  { id: "security", title: "Account Security", description: "Manage your account safety", icon: "shield-check" },
];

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

function SectionTitle({ children }) {
  return (
    <div className="profile-section-title">
      <span aria-hidden="true" />
      <h4>{children}</h4>
    </div>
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

  const isDirty = JSON.stringify(formData) !== JSON.stringify(savedForm);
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
  }, [profileSnapshot]);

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
    });
    setFocusAddressOnOpen(focusAddress);
    setProfileEditorOpen(true);
  }

  function discardChanges() {
    setFormData(savedForm);
    setTouched({});
    setSubmitted(false);
  }

  function saveChanges() {
    setSubmitted(true);
    if (Object.keys(errors).length) return;

    setSaving(true);
    const result = updateCurrentCustomerProfile({
      name: formData.name,
      email: formData.email,
      phone: normalizedPhone(formData.phone),
      address: formData.address,
      preferences: {
        ...(customer.preferences || {}),
        defaultPaymentMethod: validSavedPayment ? formData.defaultPaymentMethod : "",
      },
    });
    setSaving(false);

    if (!result.ok) {
      if (result.errors) {
        setTouched((previous) => ({ ...previous, ...Object.fromEntries(Object.keys(result.errors).map((field) => [field, true])) }));
      } else {
        setToast(result.error || "Could not save your profile.");
      }
      return;
    }

    const nextForm = formFromCustomer(result.customer);
    setFormData(nextForm);
    setSavedForm(nextForm);
    setTouched({});
    setSubmitted(false);
    setProfileSnapshot(null);
    setProfileEditorOpen(false);
    setToast("Profile saved");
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

  const memberSince = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString("en-PH", { month: "long", year: "numeric" })
    : "";
  const initials = customer.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <CustomerLayout>
      <div className="portal-profile portal-profile--customer">
        <CustomerPageHeader
          title="My Profile"
          subtitle="Manage your personal information"
          userName={customer.name}
          showBookNow={false}
          actions={(
            <>
              <button type="button" className="customer-page-header__icon" onClick={() => setFeedbackOpen(true)} aria-label="Give feedback" title="Give feedback">
                <PictureIcon name="message-square" size={19} />
              </button>
              <button type="button" className="customer-page-header__icon" onClick={() => navigate("/alerts")} aria-label="Notifications" title="Notifications">
                <PictureIcon name="bell" size={19} />
              </button>
              <button type="button" className="customer-page-header__avatar" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Your profile">
                {initials || "?"}
              </button>
            </>
          )}
        />
        {feedbackOpen && <FeedbackDialog customerName={customer.name} onClose={() => setFeedbackOpen(false)} />}
        {(memberSince || customer.id) && (
          <div className="profile-member-line">
            {memberSince && <span className="profile-member-line__date">Customer since {memberSince}</span>}
            {customer.id && <span className="profile-member-line__id">Customer ID {customer.id}</span>}
          </div>
        )}

        <div className="portal-profile__container">
          <section className="portal-profile__surface">
            <div className="portal-profile__cover" aria-hidden="true" />
            <div className="portal-profile__identity-row">
              <div className="portal-profile__avatar-wrap">
                <div className="portal-profile__avatar" aria-hidden="true">{initials || "JA"}</div>
                <button
                  type="button"
                  className="portal-profile__avatar-edit"
                  aria-label="Edit profile details"
                  onClick={() => openProfileEditor()}
                >
                  <PictureIcon name="edit" size={14} />
                </button>
              </div>
              <div className="portal-profile__identity">
                <h2 className="portal-profile__name">{customer.name}</h2>
                <p className="portal-profile__meta">
                  {customer.address ? (
                    <><PictureIcon name="map-pin" size={13} /> {customer.address}</>
                  ) : customer.email || customer.phone}
                </p>
                {customer.address && customer.email && (
                  <p className="portal-profile__meta portal-profile__email">{customer.email}</p>
                )}
                {memberSince && (
                  <p className="portal-profile__meta portal-profile__member-since">
                    Customer since {memberSince}
                  </p>
                )}
              </div>
            </div>

            <div className="portal-profile__stats-wrap" aria-busy={ordersLoading}>
              <div className="portal-profile__stats">
                <div className="portal-profile__stat"><strong>{ordersAvailable ? orders.length : "—"}</strong><span>Orders</span></div>
                <div className="portal-profile__stat"><strong>{ordersAvailable ? activeOrders : "—"}</strong><span>Active</span></div>
                <div className="portal-profile__stat"><strong>{ordersAvailable ? completedOrders : "—"}</strong><span>Done</span></div>
                <div className="portal-profile__stat portal-profile__stat--highlight"><strong>{totalSpent === null ? "—" : peso(totalSpent)}</strong><span>Spent</span></div>
              </div>
            </div>
            {ordersError && <p className="profile-page-state profile-page-state--error" role="alert">{ordersError}</p>}

            <div className={`portal-profile__content${viewportWidth < 1024 ? " profile-content--single" : ""}`}>
              <section className="portal-profile__highlight profile-loyalty-card">
                <div className="profile-loyalty-header">
                  <div className="profile-highlight-title">
                    <span className="profile-loyalty-icon"><PictureIcon name="sparkles" size={18} /></span>
                    <span className="profile-loyalty-title">Loyalty Rewards</span>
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

              <section className={`portal-profile__card profile-personal-card${isDirty ? " has-unsaved" : ""}`} aria-label="Personal details">
                <div className="profile-section">
                  <SectionTitle>Default payment method</SectionTitle>
                  <div className="profile-payment-options" role="group" aria-label="Default payment method">
                    {availablePayments.map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        aria-pressed={formData.defaultPaymentMethod === method.id}
                        className={`profile-payment-card profile-payment-card--${method.id.toLowerCase()}${formData.defaultPaymentMethod === method.id ? " is-selected" : ""}`}
                        onClick={() => updateField("defaultPaymentMethod", method.id)}
                      >
                        <PictureIcon name={method.icon} size={19} />
                        <span>{method.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {isDirty && (
                  <div className="profile-save-bar">
                    <span>Unsaved changes</span>
                    <div>
                      <button type="button" className="profile-discard" onClick={discardChanges}>Discard</button>
                      <button type="button" className="profile-save" onClick={saveChanges} disabled={saving}>
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </div>
                )}
              </section>

                           <aside className="portal-profile__side">
                <section className="portal-profile__card profile-more-card">
                  <SectionTitle>More</SectionTitle>
                  <div className="profile-more-list">
                    {MORE_ITEMS.map((item) => (
                      <button type="button" key={item.id} onClick={() => handleMoreClick(item.id)}>
                        <span className="profile-more-icon"><PictureIcon name={item.icon} size={17} /></span>
                        <span>{item.title}</span>
                        <PictureIcon name="chevron" size={16} />
                      </button>
                    ))}
                  </div>
                </section>

                {/* LOG OUT BUTTON */}
                <ProfileLogoutSection />
              </aside>
            </div>
          </section>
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
      {toast && <div className="profile-toast" role="status">{toast}</div>}
    </CustomerLayout>
  );
}
