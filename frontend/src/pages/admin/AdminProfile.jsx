import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  changeOwnPassword,
  currentAccount,
  updateProfile,
  validatePasswordChange,
  validateProfile,
} from "../../services/adminService";
import { AdminPage, useToastState } from "./AdminUI";

const EMPTY_PASSWORD = { current: "", next: "", confirm: "" };

function initials(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "OW";
}

export default function AdminProfile() {
  const me = currentAccount();
  const [toastEl, toast] = useToastState();
  const [profile, setProfile] = useState(() => ({
    name: me?.name || "",
    phone: me?.phone || "",
  }));
  const [savedProfile, setSavedProfile] = useState(profile);
  const [password, setPassword] = useState(EMPTY_PASSWORD);
  const [profileTouched, setProfileTouched] = useState({});
  const [passwordTouched, setPasswordTouched] = useState({});
  const [profileSubmitted, setProfileSubmitted] = useState(false);
  const [passwordSubmitted, setPasswordSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  if (!me) return <Navigate to="/login?role=owner" replace />;

  const profileErrors = validateProfile(profile);
  const passwordErrors = validatePasswordChange(password);
  const profileDirty = profile.name !== savedProfile.name || profile.phone !== savedProfile.phone;
  const showProfileError = (key) =>
    ((profileTouched[key] || profileSubmitted) && profileErrors[key]) || serverErrors[key] || "";
  const showPasswordError = (key) =>
    ((passwordTouched[key] || passwordSubmitted) && passwordErrors[key]) || serverErrors[key] || "";

  async function saveProfile(event) {
    event.preventDefault();
    setProfileSubmitted(true);
    if (Object.keys(profileErrors).length) return;

    let result;
    try {
      result = await updateProfile(profile);
    } catch {
      setServerErrors({ name: "Could not update your profile. Please try again." });
      return;
    }
    if (!result.ok) {
      setServerErrors(result.errors || { name: result.error || "Could not update your profile." });
      return;
    }

    const updated = { name: profile.name.trim(), phone: profile.phone.trim() };
    setProfile(updated);
    setSavedProfile(updated);
    setProfileSubmitted(false);
    setProfileTouched({});
    setServerErrors({});
    toast("Profile updated.");
  }

  async function savePassword(event) {
    event.preventDefault();
    setPasswordSubmitted(true);
    if (Object.keys(passwordErrors).length) return;

    let result;
    try {
      result = await changeOwnPassword(password.current, password.next);
    } catch (error) {
      setServerErrors({
        current: error instanceof Error && error.message === "no-crypto"
          ? "Password encryption is unavailable in this browser."
          : "Could not change your password. Please try again.",
      });
      return;
    }

    if (!result.ok) {
      setServerErrors({ current: result.error || "Could not change your password." });
      return;
    }

    setPassword(EMPTY_PASSWORD);
    setPasswordSubmitted(false);
    setPasswordTouched({});
    setServerErrors({});
    toast("Password changed successfully.");
  }

  return (
    <AdminPage
      className="ad-page--profile"
      title="My Profile"
      subtitle="Manage your owner account and security."
      showNotifications={false}
    >
      <section className="portal-profile portal-profile--admin">
        <header className="portal-profile__hero">
          <span className="portal-profile__avatar" aria-hidden="true">{initials(me.name)}</span>
          <div className="portal-profile__identity">
            <p className="portal-profile__eyebrow">ADMINISTRATOR ACCOUNT</p>
            <h2 className="portal-profile__name">{me.name}</h2>
            <p className="portal-profile__meta">{me.email}</p>
          </div>
          <span className="portal-profile__badge">Owner account</span>
        </header>

        <div className="portal-profile__layout">
          <section className="portal-profile__card">
            <div className="portal-profile__card-heading">
              <span className="portal-profile__card-icon" aria-hidden="true">01</span>
              <div>
                <h2 className="portal-profile__card-title">Personal information</h2>
                <p className="portal-profile__card-description">Your owner details used across the admin portal.</p>
              </div>
            </div>

            <form className="portal-profile__form" onSubmit={saveProfile} noValidate>
              <div className="portal-profile__form-grid">
                <label className="portal-profile__field">
                  <span>Full name</span>
                  <input
                    autoComplete="name"
                    maxLength={60}
                    value={profile.name}
                    onChange={(event) => {
                      setProfile((current) => ({ ...current, name: event.target.value }));
                      setServerErrors((current) => ({ ...current, name: undefined }));
                    }}
                    onBlur={() => setProfileTouched((current) => ({ ...current, name: true }))}
                    aria-invalid={Boolean(showProfileError("name"))}
                  />
                  {showProfileError("name") && <small className="portal-profile__error" role="alert">{showProfileError("name")}</small>}
                </label>

                <label className="portal-profile__field">
                  <span>Phone number</span>
                  <input
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="09XXXXXXXXX"
                    value={profile.phone}
                    onChange={(event) => {
                      setProfile((current) => ({ ...current, phone: event.target.value.replace(/\D/g, "").slice(0, 11) }));
                      setServerErrors((current) => ({ ...current, phone: undefined }));
                    }}
                    onBlur={() => setProfileTouched((current) => ({ ...current, phone: true }))}
                    aria-invalid={Boolean(showProfileError("phone"))}
                  />
                  {showProfileError("phone") && <small className="portal-profile__error" role="alert">{showProfileError("phone")}</small>}
                </label>

                <label className="portal-profile__field">
                  <span>Email address <small>Locked</small></span>
                  <input value={me.email || ""} readOnly aria-readonly="true" />
                  <small className="portal-profile__hint">Email changes are managed by account support.</small>
                </label>

                <label className="portal-profile__field">
                  <span>Owner ID <small>Locked</small></span>
                  <input value={me.staffId || ""} readOnly aria-readonly="true" />
                  <small className="portal-profile__hint">This ID is assigned to your owner account.</small>
                </label>
              </div>

              <div className="portal-profile__actions">
                <button className="portal-profile__button portal-profile__button--primary" type="submit" disabled={!profileDirty}>
                  Save changes
                </button>
                <button
                  className="portal-profile__button portal-profile__button--secondary"
                  type="button"
                  disabled={!profileDirty}
                  onClick={() => {
                    setProfile(savedProfile);
                    setProfileTouched({});
                    setProfileSubmitted(false);
                    setServerErrors({});
                  }}
                >
                  Discard
                </button>
              </div>
            </form>
          </section>

          <aside className="portal-profile__side">
            <section className="portal-profile__card">
              <div className="portal-profile__card-heading">
                <span className="portal-profile__card-icon" aria-hidden="true">02</span>
                <div>
                  <h2 className="portal-profile__card-title">Account security</h2>
                  <p className="portal-profile__card-description">Change your password to keep your account secure.</p>
                </div>
              </div>

              <form className="portal-profile__form portal-profile__password-form" onSubmit={savePassword} noValidate>
                {[
                  ["current", "Current password", "current-password"],
                  ["next", "New password", "new-password"],
                  ["confirm", "Confirm new password", "new-password"],
                ].map(([key, label, autocomplete]) => (
                  <label className="portal-profile__field" key={key}>
                    <span>{label}</span>
                    <input
                      type="password"
                      autoComplete={autocomplete}
                      maxLength={64}
                      value={password[key]}
                      onChange={(event) => {
                        setPassword((current) => ({ ...current, [key]: event.target.value }));
                        setServerErrors({});
                      }}
                      onBlur={() => setPasswordTouched((current) => ({ ...current, [key]: true }))}
                      aria-invalid={Boolean(showPasswordError(key))}
                    />
                    {showPasswordError(key) && <small className="portal-profile__error" role="alert">{showPasswordError(key)}</small>}
                  </label>
                ))}

                <p className="portal-profile__hint">Use at least 8 characters with uppercase, lowercase, and a number.</p>
                <button className="portal-profile__button portal-profile__button--primary" type="submit">
                  Update password
                </button>
              </form>
            </section>

            <section className="portal-profile__card portal-profile__links">
              <h2 className="portal-profile__card-title">Admin shortcuts</h2>
              <Link to="/admin/settings" className="portal-profile__row">Shop settings <span aria-hidden="true">›</span></Link>
              <Link to="/admin/audit-log" className="portal-profile__row">Audit log <span aria-hidden="true">›</span></Link>
            </section>
          </aside>
        </div>
      </section>
      {toastEl}
    </AdminPage>
  );
}
