/**
 * MoreNew.jsx  –  Staff "More" page
 *
 * Fixes:
 * - Profile save calls updateProfile() from adminService.
 * - Password change calls changeOwnPassword() (async PBKDF2 hash).
 * - Full validation on both forms (blur + submit).
 * - Loading state while hashing.
 */

import { useMemo, useState } from 'react';
import {
  changeOwnPassword, updateProfile,
} from '../../services/adminService.js';

const PHONE_RE  = /^09\d{9}$/;
const NAME_RE   = /^[\p{L}\s.'-]+$/u;

function normalizePhone(v) {
  const d = v.replace(/[\s()-]/g, '');
  return d.startsWith('+63') ? '0' + d.slice(3) : d;
}

export default function MoreNew({ me, flash }) {
  const [section, setSection] = useState('profile');

  /* ── Profile form ── */
  const [profileForm,     setProfileForm]     = useState({ name: me?.name || '', phone: me?.phone || '' });
  const [profileTouched,  setProfileTouched]  = useState({});
  const [profileSubmitted,setProfileSubmitted]= useState(false);
  const [profileSaving,   setProfileSaving]   = useState(false);

  const profileErrors = useMemo(() => {
    const e = {};
    const name = profileForm.name.trim();
    if (!name)                             e.name  = 'Enter your name.';
    else if (name.length < 2)              e.name  = 'Name is too short.';
    else if (!NAME_RE.test(name))          e.name  = 'Use letters only.';
    const ph = normalizePhone(profileForm.phone);
    if (profileForm.phone.trim() && !PHONE_RE.test(ph)) e.phone = 'Enter a valid number (09XXXXXXXXX).';
    return e;
  }, [profileForm]);

  const showProfile = f => ((profileTouched[f] || profileSubmitted) && profileErrors[f]) || '';

  async function saveProfile(e) {
    e.preventDefault();
    setProfileSubmitted(true);
    if (Object.keys(profileErrors).length) return;
    setProfileSaving(true);
    let r;
    try {
      r = await updateProfile({ name: profileForm.name.trim(), phone: profileForm.phone.trim() });
    } catch {
      r = { ok: false, error: 'Could not update your profile. Please try again.' };
    }
    setProfileSaving(false);
    if (r?.ok === false) { flash && flash(r.error || 'Could not save.'); }
    else { flash && flash('Profile updated.'); setProfileSubmitted(false); setProfileTouched({}); }
  }

  /* ── Password form ── */
  const [pwForm,     setPwForm]     = useState({ current: '', next: '', confirm: '' });
  const [pwTouched,  setPwTouched]  = useState({});
  const [pwSubmitted,setPwSubmitted]= useState(false);
  const [pwSaving,   setPwSaving]   = useState(false);

  const pwErrors = (() => {
    const e = {};
    if (!pwForm.current)                e.current  = 'Enter your current password.';
    if (!pwForm.next)                   e.next     = 'Enter a new password.';
    else if (pwForm.next.length < 8)    e.next     = 'Must be at least 8 characters.';
    else if (!/[a-z]/.test(pwForm.next) || !/[A-Z]/.test(pwForm.next) || !/\d/.test(pwForm.next))
                                        e.next     = 'Use upper case, lower case and a number.';
    else if (pwForm.next === pwForm.current) e.next = 'New password must be different.';
    if (!pwForm.confirm)                e.confirm  = 'Confirm the new password.';
    else if (pwForm.confirm !== pwForm.next) e.confirm = 'Passwords do not match.';
    return e;
  })();

  const showPw = f => ((pwTouched[f] || pwSubmitted) && pwErrors[f]) || '';

  async function changePassword(e) {
    e.preventDefault();
    setPwSubmitted(true);
    if (Object.keys(pwErrors).length) return;
    setPwSaving(true);
    const r = await changeOwnPassword(pwForm.current, pwForm.next);
    setPwSaving(false);
    if (r?.ok === false) { flash && flash(r.error || 'Could not update password.'); }
    else {
      flash && flash('Password changed.');
      setPwForm({ current: '', next: '', confirm: '' });
      setPwSubmitted(false); setPwTouched({});
    }
  }

  /* ── Menu items ── */
  const MENU = [
    { key: 'profile',  Icon: ProfileIcon,  title: 'Profile',         desc: 'Update your name and phone' },
    { key: 'password', Icon: LockIcon,     title: 'Change Password', desc: 'Update your credentials' },
    { key: 'help',     Icon: HelpIcon,     title: 'Help & Support',  desc: 'Contact the administrator' },
    { key: 'terms',    Icon: DocIcon,      title: 'Terms & Privacy', desc: 'View policies' },
  ];

  /* ── Render ── */
  return (
    <div className="st-more-page">
      <div className="st-page-head">
        <div>
          <h1 className="st-page-title">More</h1>
          <p className="st-page-sub">Account settings and preferences</p>
        </div>
      </div>

      {/* Staff info card */}
      {me && (
        <div className="st-more-id-card">
          <div className="st-more-avatar">{initials(me.name)}</div>
          <div>
            <div className="st-more-name">{me.name}</div>
            <div className="st-more-role">{me.role} · {me.staffId}</div>
            {me.email && <div className="st-more-email">{me.email}</div>}
          </div>
        </div>
      )}

      {/* Menu grid */}
      <div className="st-more-grid">
        {MENU.map(item => {
          const IcCmp = item.Icon;
          return (
            <button
              key={item.key}
              type="button"
              className={`st-more-card${section === item.key ? ' st-more-card--active' : ''}`}
              onClick={() => setSection(item.key)}
            >
              <span className="st-more-card-icon"><IcCmp /></span>
              <div>
                <div className="st-more-card-title">{item.title}</div>
                <div className="st-more-card-desc">{item.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Profile form ── */}
      {section === 'profile' && (
        <div className="st-more-form-box">
          <div className="st-more-form-title">Profile</div>
          <form onSubmit={saveProfile} noValidate>
            <div className="st-field">
              <label htmlFor="pf-name">Full name</label>
              <input
                id="pf-name"
                type="text"
                value={profileForm.name}
                maxLength={60}
                className={showProfile('name') ? 'st-input-err' : ''}
                onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                onBlur={() => setProfileTouched(t => ({ ...t, name: true }))}
              />
              {showProfile('name') && <p className="st-field-err">{showProfile('name')}</p>}
            </div>
            <div className="st-field">
              <label htmlFor="pf-phone">Mobile number</label>
              <input
                id="pf-phone"
                type="tel"
                value={profileForm.phone}
                maxLength={16}
                placeholder="09XX XXX XXXX"
                className={showProfile('phone') ? 'st-input-err' : ''}
                onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value.replace(/[^\d+\s()-]/g, '') }))}
                onBlur={() => setProfileTouched(t => ({ ...t, phone: true }))}
              />
              {showProfile('phone') && <p className="st-field-err">{showProfile('phone')}</p>}
            </div>
            <div className="st-form-actions">
              <button type="submit" className="st-btn-primary" disabled={profileSaving}>
                {profileSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Password form ── */}
      {section === 'password' && (
        <div className="st-more-form-box">
          <div className="st-more-form-title">Change Password</div>
          <form onSubmit={changePassword} noValidate>
            {[
              { id: 'pw-cur', field: 'current', label: 'Current password',      ac: 'current-password' },
              { id: 'pw-new', field: 'next',    label: 'New password',           ac: 'new-password' },
              { id: 'pw-con', field: 'confirm', label: 'Confirm new password',   ac: 'new-password' },
            ].map(({ id, field, label, ac }) => (
              <div className="st-field" key={field}>
                <label htmlFor={id}>{label}</label>
                <input
                  id={id}
                  type="password"
                  value={pwForm[field]}
                  maxLength={64}
                  autoComplete={ac}
                  className={showPw(field) ? 'st-input-err' : ''}
                  onChange={e => setPwForm(f => ({ ...f, [field]: e.target.value }))}
                  onBlur={() => setPwTouched(t => ({ ...t, [field]: true }))}
                />
                {showPw(field) && <p className="st-field-err">{showPw(field)}</p>}
                {field === 'next' && !pwErrors.next && pwForm.next && (
                  <p className="st-field-hint">At least 8 characters, upper + lower + number.</p>
                )}
              </div>
            ))}
            <div className="st-form-actions">
              <button type="submit" className="st-btn-primary" disabled={pwSaving}>
                {pwSaving ? 'Updating…' : 'Update password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Help ── */}
      {section === 'help' && (
        <div className="st-more-form-box">
          <div className="st-more-form-title">Help & Support</div>
          <p className="st-more-static-text">
            For technical issues or questions about the system, contact your shop administrator or owner.
            You can also reach out via the shop's contact number listed in Shop Settings.
          </p>
        </div>
      )}

      {/* ── Terms ── */}
      {section === 'terms' && (
        <div className="st-more-form-box">
          <div className="st-more-form-title">Terms & Privacy</div>
          <p className="st-more-static-text">
            All order and customer data processed through LaundryGo is stored locally and is accessible
            only to authorized staff and owners. Data is never shared with third parties.
          </p>
        </div>
      )}
    </div>
  );
}

function initials(name = '') {
  const w = name.trim().split(/\s+/);
  if (w.length >= 2) return (w[0][0] + w[1][0]).toUpperCase();
  return (w[0]?.[0] ?? '?').toUpperCase();
}

/* ── Icons ── */
const ProfileIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>;
const LockIcon    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>;
const HelpIcon    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 2-3 2.5-3 4.5M12 17.5h.01"/></svg>;
const DocIcon     = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h9l5 5v14a1 1 0 01-1 1H6a1 1 0 01-1-1V3a1 1 0 011-1z"/><path d="M14 2v5h5M9 12h7M9 16h5"/></svg>;
