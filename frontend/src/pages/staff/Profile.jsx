import { useState } from 'react';
import {
  changeOwnPassword,
  updateProfile,
  validatePasswordChange,
  validateProfile,
} from '../../services/adminService.js';
import Icon from './Icon.jsx';

const SECTIONS = [
  ['profile', 'My profile', 'user'],
  ['password', 'Change password', 'shield'],
  ['help', 'Help & support', 'help'],
  ['terms', 'Terms & privacy', 'check'],
];

export default function StaffProfile({ me, flash, onSignOut }) {
  const [profile, setProfile] = useState({ name: me?.name || '', phone: me?.phone || '' });
  const [savedProfile, setSavedProfile] = useState({ name: me?.name || '', phone: me?.phone || '' });
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' });
  const [active, setActive] = useState('profile');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  const profileErrors = validateProfile(profile);
  const passwordErrors = validatePasswordChange(password);
  const profileDirty = profile.name !== savedProfile.name || profile.phone !== savedProfile.phone;
  const showError = (key, error) => ((touched[key] || submitted) && error) || errors[key] || '';
  const passwordStrength = password.next.length >= 8
    && /[a-z]/.test(password.next)
    && /[A-Z]/.test(password.next)
    && /\d/.test(password.next);

  function selectSection(section) {
    setActive(section);
    setTouched({});
    setSubmitted(false);
    setErrors({});
  }

  function cancelProfile() {
    setProfile(savedProfile);
    setTouched({});
    setSubmitted(false);
    setErrors({});
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(profileErrors).length) return;
    let result;
    try {
      result = await updateProfile(profile);
    } catch {
      setErrors({ name: 'Could not update your profile. Please try again.' });
      return;
    }
    if (!result.ok) {
      setErrors(result.errors || { name: result.error });
      return;
    }
    const updated = { name: profile.name.trim(), phone: profile.phone.trim() };
    setProfile(updated);
    setSavedProfile(updated);
    setSubmitted(false);
    flash('Profile updated.');
  }

  async function savePassword(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(passwordErrors).length) return;
    let result;
    try {
      result = await changeOwnPassword(password.current, password.next);
    } catch (error) {
      setErrors({ current: error instanceof Error && error.message === 'no-crypto'
        ? 'Password encryption is unavailable in this browser.'
        : 'Could not change your password. Please try again.' });
      return;
    }
    if (!result.ok) {
      setErrors({ current: result.error });
      return;
    }
    setPassword({ current: '', next: '', confirm: '' });
    setErrors({});
    setSubmitted(false);
    flash('Password changed successfully.');
  }

  return (
    <section className="st-page st-account-page portal-profile portal-profile--staff">
      <header className="st-page-heading">
        <div><p className="st-eyebrow">STAFF ACCOUNT</p><h1>More</h1><p className="st-muted">Manage your profile, account security and support.</p></div>
      </header>

      <div className="st-account-layout portal-profile__layout">
        <aside className="st-account-sidebar">
          <section className="st-card st-account-summary portal-profile__hero">
            <span className="st-account-avatar portal-profile__avatar">{me?.name?.trim().charAt(0).toUpperCase() || '?'}</span>
            <h2 className="portal-profile__name">{me?.name || 'Staff member'}</h2>
            <p>{me?.role === 'owner' ? 'Owner' : 'Counter staff'}{me?.staffId ? ` · ${me.staffId}` : ''}</p>
            {me?.email && <small>{me.email}</small>}
            <span className="st-account-state portal-profile__badge"><i aria-hidden="true" />Signed in</span>
          </section>

          <nav className="st-account-nav portal-profile__nav" aria-label="Staff account options">
            {SECTIONS.map(([key, label, icon]) => (
              <button type="button" key={key} className={`portal-profile__nav-item${active === key ? ' is-active' : ''}`} aria-current={active === key ? 'page' : undefined} onClick={() => selectSection(key)}>
                <Icon name={icon} size={16} /><span>{label}</span><Icon name="chevron" size={14} />
              </button>
            ))}
          </nav>
          <button type="button" className="st-button st-button--danger st-account-logout" onClick={onSignOut}>Log out</button>
        </aside>

        <div className="st-account-main">
          {active === 'profile' && (
            <section className="st-card st-more-content st-account-panel portal-profile__card">
              <h2 className="portal-profile__card-title">My profile</h2>
              <form onSubmit={saveProfile} noValidate>
                <label className="st-field">Full name
                  <input value={profile.name} maxLength={60} onChange={event => { setProfile(value => ({ ...value, name: event.target.value })); setErrors({}); }} onBlur={() => setTouched(value => ({ ...value, name: true }))} />
                  {showError('name', profileErrors.name) && <small className="st-error">{showError('name', profileErrors.name)}</small>}
                </label>
                <label className="st-field">Phone
                  <input type="tel" inputMode="numeric" placeholder="09XXXXXXXXX" value={profile.phone} maxLength={11} onChange={event => { setProfile(value => ({ ...value, phone: event.target.value.replace(/\D/g, '').slice(0, 11) })); setErrors({}); }} onBlur={() => setTouched(value => ({ ...value, phone: true }))} />
                  {showError('phone', profileErrors.phone) && <small className="st-error">{showError('phone', profileErrors.phone)}</small>}
                </label>
                <div className="st-account-fields">
                  <label className="st-field">Work email (locked)
                    <input value={me?.email || ''} readOnly aria-readonly="true" />
                    <small>Ask the administrator to change your email.</small>
                  </label>
                  <label className="st-field">Staff ID (locked)
                    <input value={me?.staffId || ''} readOnly aria-readonly="true" />
                    <small>Your staff ID cannot be changed here.</small>
                  </label>
                </div>
                <div className="st-account-form-actions">
                  <button type="submit" className="st-button st-button--primary" disabled={!profileDirty}>Save changes</button>
                  <button type="button" className="st-button" disabled={!profileDirty} onClick={cancelProfile}>Cancel</button>
                </div>
              </form>

              <div className="st-password-preview">
                <b>Change password preview</b>
                <span>Password strength: {password.next ? (passwordStrength ? 'Good' : 'Needs improvement') : 'Not set'}</span>
                <small>Use 8+ characters with uppercase, lowercase, and a number.</small>
                <button type="button" className="st-link-button" onClick={() => selectSection('password')}>Change password</button>
              </div>
            </section>
          )}

          {active === 'password' && (
            <section className="st-card st-more-content st-account-panel portal-profile__card">
              <h2 className="portal-profile__card-title">Change password</h2>
              <p className="st-muted">Your new password must have at least 8 characters, an uppercase letter, a lowercase letter, and a number.</p>
              <form onSubmit={savePassword} noValidate>
                {[
                  ['current', 'Current password', 'current-password'],
                  ['next', 'New password', 'new-password'],
                  ['confirm', 'Confirm new password', 'new-password'],
                ].map(([key, label, autocomplete]) => (
                  <label className="st-field" key={key}>{label}
                    <input type="password" autoComplete={autocomplete} maxLength={64} value={password[key]} onChange={event => { setPassword(value => ({ ...value, [key]: event.target.value })); setErrors({}); }} onBlur={() => setTouched(value => ({ ...value, [key]: true }))} />
                    {showError(key, passwordErrors[key]) && <small className="st-error">{showError(key, passwordErrors[key])}</small>}
                  </label>
                ))}
                <div className="st-account-form-actions">
                  <button type="submit" className="st-button st-button--primary">Update password</button>
                  <button type="button" className="st-button" onClick={() => { setPassword({ current: '', next: '', confirm: '' }); setTouched({}); setSubmitted(false); setErrors({}); }}>Cancel</button>
                </div>
              </form>
            </section>
          )}

          {active === 'help' && (
            <section className="st-card st-more-content st-account-panel portal-profile__card">
              <h2 className="portal-profile__card-title">Help &amp; support</h2>
              <p>For order or account support, contact the shop supervisor or administrator during shop hours.</p>
              <p className="st-muted">Please include the order ID when asking for help with a booking.</p>
            </section>
          )}

          {active === 'terms' && (
            <section className="st-card st-more-content st-account-panel portal-profile__card">
              <h2 className="portal-profile__card-title">Terms &amp; privacy</h2>
              <p>Use customer information only to process LaundryGo services. Order and account information is available to authorized staff and owners in this browser.</p>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
