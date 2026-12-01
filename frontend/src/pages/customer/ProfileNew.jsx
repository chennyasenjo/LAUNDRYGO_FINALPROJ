import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import useCustomerSession from "../../hooks/useCustomerSession.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import {
  getAvailablePaymentMethods,
  getCustomerOrders,
  getLoyaltyProgress,
  getStatusColors,
} from "../../services/customerPortalData.js";
import { getOrders, peso } from "../../services/adminService.js";
import { updateCurrentCustomerProfile } from "../../services/authService.js";
import { useStore } from "../admin/AdminUI.jsx";

const MORE_ITEMS = [
  { id: "addresses", title: "Saved addresses", icon: "map-pin" },
  { id: "payment", title: "Payment history", icon: "receipt" },
  { id: "security", title: "Account security", icon: "shield-check" },
  { id: "help", title: "Help & support", icon: "alert-circle" },
  { id: "legal", title: "Terms & privacy", icon: "audit" },
];

function formFromCustomer(customer) {
  const preferences = customer.preferences || {};
  const laundry = preferences.laundry || {};
  const notifications = preferences.notifications || {};

  return {
    name: customer.name || "",
    phone: customer.phone || "",
    email: customer.email || "",
    address: customer.address || "",
    detergentScent: laundry.detergentScent || "",
    fabricSoftener: laundry.fabricSoftener === true,
    specialInstructions: laundry.specialInstructions || "",
    defaultPaymentMethod: preferences.defaultPaymentMethod || "",
    notifications: {
      inApp: notifications.inApp === true,
      sms: notifications.sms === true,
      email: notifications.email === true,
    },
  };
}

function normalizedPhone(phone) {
  const compact = phone.trim().replace(/[\s()-]/g, "");
  return compact.startsWith("+63") ? `0${compact.slice(3)}` : compact;
}

function SectionTitle({ children }) {
  return (
    <div className="profile-section-title">
      <span aria-hidden="true" />
      <h4>{children}</h4>
    </div>
  );
}

function ToggleRow({ title, description, checked, onChange }) {
  return (
    <div className="profile-toggle-row">
      <div>
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        className={`profile-toggle${checked ? " is-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

export default function ProfileNew() {
  const { customer, loading, error: loadError } = useCustomerSession();
  const allOrders = useStore(getOrders);
  const { settings, error: settingsError } = usePublicShopSettings();

  if (loading) {
    return (
      <CustomerLayout>
        <CustomerPageHeader title="My profile" subtitle="Manage your personal information" />
        <p className="profile-page-state" role="status">Loading profile…</p>
      </CustomerLayout>
    );
  }

  if (loadError || !customer) {
    return (
      <CustomerLayout>
        <CustomerPageHeader title="My profile" subtitle="Manage your personal information" />
        <p className="profile-page-state profile-page-state--error" role="alert">
          {loadError || "Your profile could not be loaded. Please sign in again."}
        </p>
      </CustomerLayout>
    );
  }

  return <ProfileEditor customer={customer} allOrders={allOrders} settings={settings} settingsError={settingsError} />;
}

function ProfileEditor({ customer, allOrders, settings, settingsError }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(() => formFromCustomer(customer));
  const [savedForm, setSavedForm] = useState(() => formFromCustomer(customer));
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);

  const isDirty = JSON.stringify(formData) !== JSON.stringify(savedForm);
  const errors = useMemo(() => {
    const result = {};
    if (!formData.name.trim()) result.name = "Name is required.";
    if (!/^09\d{9}$/.test(normalizedPhone(formData.phone))) {
      result.phone = "Enter a Philippine mobile number (09XXXXXXXXX).";
    }
    return result;
  }, [formData]);

  const orders = useMemo(() => getCustomerOrders(allOrders, customer), [allOrders, customer]);
  const loyalty = getLoyaltyProgress(orders, settings?.loyalty);
  const availablePayments = getAvailablePaymentMethods(settings);
  const validSavedPayment = availablePayments.some((method) => method.id === formData?.defaultPaymentMethod);
  const recentOrders = orders.slice(0, 3);
  const completedOrders = orders.filter((order) => order.status === "Released").length;
  const activeOrders = orders.filter((order) => !["Released", "Rejected"].includes(order.status)).length;
  const totalSpent = orders.reduce(
    (sum, order) => sum + (order.payment?.state === "paid" ? Number(order.payment.amount || order.total || 0) : 0),
    0,
  );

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

  const markTouched = (field) => setTouched((previous) => ({ ...previous, [field]: true }));
  const updateField = (field, value) => setFormData((previous) => ({ ...previous, [field]: value }));
  const visibleError = (field) => (submitted || touched[field] ? errors[field] : "");

  function discardChanges() {
    setFormData(savedForm);
    setTouched({});
    setSubmitted(false);
  }

  async function saveChanges() {
    setSubmitted(true);
    if (Object.keys(errors).length) return;

    setSaving(true);
    let result;
    try {
      result = await updateCurrentCustomerProfile({
        name: formData.name,
        email: formData.email,
        phone: normalizedPhone(formData.phone),
        address: formData.address,
        preferences: {
          laundry: {
            detergentScent: formData.detergentScent,
            fabricSoftener: formData.fabricSoftener,
            specialInstructions: formData.specialInstructions.slice(0, 200),
          },
          defaultPaymentMethod: validSavedPayment ? formData.defaultPaymentMethod : "",
          notifications: formData.notifications,
        },
      });
    } catch {
      setToast("Could not save your profile. Please try again.");
      return;
    } finally {
      setSaving(false);
    }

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
    setToast("Profile saved");
  }

  function handleMoreClick(id) {
    if (id === "addresses") {
      document.getElementById("profile-address")?.focus();
    } else if (id === "payment") {
      navigate("/orders");
    } else {
      setToast(id === "security" ? "Account security settings are not available yet." : "Help information is not available yet.");
    }
  }

  const memberSince = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString("en-PH", { month: "long", year: "numeric" })
    : "";
  const initials = customer.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <CustomerLayout>
      <div className="portal-profile portal-profile--customer">
        <CustomerPageHeader title="My profile" subtitle="Manage your personal information" />
        {(memberSince || customer.id) && (
          <div className="profile-member-line">
            {memberSince && <span>Member since {memberSince}</span>}
            {customer.id && <span>Customer ID {customer.id}</span>}
          </div>
        )}

        <main className="portal-profile__container">
          <section className="portal-profile__surface">
            <div className="portal-profile__cover" aria-hidden="true" />
            <div className="portal-profile__identity-row">
              <div className="portal-profile__avatar" aria-hidden="true">{initials || "?"}</div>
              <div className="portal-profile__identity">
                <h2 className="portal-profile__name">{customer.name}</h2>
                <p className="portal-profile__meta">{customer.email || customer.phone}</p>
              </div>
            </div>

            <div className="portal-profile__stats-wrap">
              <div className="portal-profile__stats">
                <div className="portal-profile__stat"><strong>{orders.length}</strong><span>Orders</span></div>
                <div className="portal-profile__stat"><strong>{activeOrders}</strong><span>Active</span></div>
                <div className="portal-profile__stat"><strong>{completedOrders}</strong><span>Completed</span></div>
                <div className="portal-profile__stat portal-profile__stat--highlight"><strong>{peso(totalSpent)}</strong><span>Total spent</span></div>
              </div>
            </div>

            <div className={`portal-profile__content${viewportWidth < 1024 ? " profile-content--single" : ""}`}>
              <section className={`portal-profile__card profile-personal-card${isDirty ? " has-unsaved" : ""}`} aria-label="Personal details">
                <SectionTitle>Personal details</SectionTitle>
                <div className={`profile-fields${viewportWidth < 480 ? " profile-fields--single" : ""}`}>
                  <div className="portal-profile__field">
                    <label htmlFor="profile-name">Full name</label>
                    <input
                      id="profile-name"
                      value={formData.name}
                      aria-invalid={Boolean(visibleError("name"))}
                      aria-describedby={visibleError("name") ? "profile-name-error" : undefined}
                      onChange={(event) => updateField("name", event.target.value)}
                      onBlur={() => markTouched("name")}
                    />
                    {visibleError("name") && <span className="profile-field-error" id="profile-name-error">{visibleError("name")}</span>}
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
                  <div className="portal-profile__field">
                    <label htmlFor="profile-address">Address</label>
                    <input
                      id="profile-address"
                      value={formData.address}
                      onChange={(event) => updateField("address", event.target.value)}
                    />
                  </div>
                </div>

                <div className="profile-section">
                  <SectionTitle>Laundry preferences</SectionTitle>
                  <p className="profile-helper">Applied automatically to your new bookings</p>
                  <span className="profile-control-label">Detergent scent</span>
                  <div className="profile-chip-group" role="group" aria-label="Detergent scent">
                    {["Fresh", "Lavender", "Unscented"].map((scent) => (
                      <button
                        key={scent}
                        type="button"
                        aria-pressed={formData.detergentScent === scent}
                        className={`profile-choice-chip${formData.detergentScent === scent ? " is-selected" : ""}`}
                        onClick={() => updateField("detergentScent", formData.detergentScent === scent ? "" : scent)}
                      >
                        {scent}
                      </button>
                    ))}
                  </div>
                  <ToggleRow
                    title="Fabric softener"
                    description="Use fabric softener for my laundry"
                    checked={formData.fabricSoftener}
                    onChange={(value) => updateField("fabricSoftener", value)}
                  />
                  <div className="portal-profile__field profile-instructions">
                    <label htmlFor="profile-instructions">Special instructions</label>
                    <textarea
                      id="profile-instructions"
                      maxLength={200}
                      rows={3}
                      value={formData.specialInstructions}
                      onChange={(event) => updateField("specialInstructions", event.target.value)}
                    />
                    <span className="profile-character-count">{formData.specialInstructions.length}/200</span>
                  </div>
                </div>

                <div className="profile-section">
                  <SectionTitle>Default payment method</SectionTitle>
                  <div className="profile-payment-options" role="group" aria-label="Default payment method">
                    {availablePayments.map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        aria-pressed={formData.defaultPaymentMethod === method.id}
                        className={`profile-payment-card${formData.defaultPaymentMethod === method.id ? " is-selected" : ""}`}
                        onClick={() => updateField("defaultPaymentMethod", method.id)}
                      >
                        <PictureIcon name={method.icon} size={19} />
                        <span>{method.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="profile-section">
                  <SectionTitle>Notify me by</SectionTitle>
                  <ToggleRow
                    title="In-app alerts"
                    checked={formData.notifications.inApp}
                    onChange={(value) => updateField("notifications", { ...formData.notifications, inApp: value })}
                  />
                  <ToggleRow
                    title="SMS"
                    checked={formData.notifications.sms}
                    onChange={(value) => updateField("notifications", { ...formData.notifications, sms: value })}
                  />
                  <ToggleRow
                    title="Email"
                    checked={formData.notifications.email}
                    onChange={(value) => updateField("notifications", { ...formData.notifications, email: value })}
                  />
                </div>

                <div className="profile-section profile-recent-orders">
                  <SectionTitle>Recent orders</SectionTitle>
                  {recentOrders.length ? (
                    <div className="profile-order-list">
                      {recentOrders.map((order) => {
                        const statusColors = getStatusColors(order.status);
                        return (
                          <article className="profile-order-row" key={order.id}>
                            <div className="profile-order-main">
                              <strong>#{order.id}</strong>
                              <span>{order.service}</span>
                              <span
                                className="profile-order-status"
                                style={{ backgroundColor: statusColors.bg, color: statusColors.text }}
                              >
                                {order.status}
                              </span>
                            </div>
                            <div className="profile-order-action">
                              <strong>{peso(order.total)}</strong>
                              <button type="button" onClick={() => navigate("/book", { state: { serviceId: order.serviceId } })}>
                                Book again
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="profile-empty-orders">
                      <p>Your recent orders will appear here after you book.</p>
                      <button type="button" onClick={() => navigate("/book")}>Book laundry</button>
                    </div>
                  )}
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
                <section className="portal-profile__highlight">
                  <div className="profile-highlight-title"><span aria-hidden="true" />Loyalty rewards</div>
                  {loyalty.enabled ? (
                    <>
                      <p>{loyalty.current} of {loyalty.target} orders</p>
                      <div className="profile-loyalty-track">
                        <span style={{ width: `${(loyalty.current / loyalty.target) * 100}%` }} />
                      </div>
                      <p>{loyalty.reward}</p>
                      {loyalty.isUnlocked && <p className="profile-reward-ready">You’ve unlocked: {loyalty.reward}.</p>}
                    </>
                  ) : <p>The loyalty program is currently unavailable.</p>}
                  {settingsError && <p className="profile-page-state--error" role="status">Shop rewards could not be refreshed.</p>}
                </section>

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
              </aside>
            </div>
          </section>
        </main>
      </div>
      {toast && <div className="profile-toast" role="status">{toast}</div>}
    </CustomerLayout>
  );
}
