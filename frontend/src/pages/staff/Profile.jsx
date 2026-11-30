import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { PageHeading } from './StaffUi';
import Icon from './Icon';
import {
  changeOwnPassword,
  currentAccount,
  updateProfile,
  validatePasswordChange,
  validateProfile,
} from '../../services/adminService.js';

/**
 * StaffProfile — reads the real logged-in account from adminService.
 * Password changes and profile edits are persisted via adminService.
 */
export default function StaffProfile({ orders = [], go, flash, onSignOut, onNotifications, onProfile }) {
  const me = currentAccount();

  const [draft,  setDraft]  = useState({ name: me?.name || '', phone: me?.phone || '' });
  const [dialog, setDialog] = useState('');
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [notifications, setNotifications] = useState({ newOrders: true, payments: true, ready: true, reminders: false });

  const today        = new Date().toDateString();
  const todayCount   = orders.filter(o => new Date(o.createdAt).toDateString() === today).length;
  const activeCount  = orders.filter(o => !['Released', 'Rejected'].includes(o.status)).length;
  const customersHelped = useMemo(() => new Set(orders.map(o => o.customer)).size, [orders]);

  const openDialog  = name => { setDraft({ name: me?.name || '', phone: me?.phone || '' }); setFieldErrors({}); setDialog(name); };
  const closeDialog = () => { setDialog(''); setFieldErrors({}); };

  /* ── Save profile ── */
  function saveProfile(e) {
    e.preventDefault();
    const errs = validateProfile(draft);
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }
    const result = updateProfile(draft);
    if (!result.ok) { flash(result.error || 'Could not save profile.', 'error'); return; }
    closeDialog();
    flash('Staff information saved.');
  }

  /* ── Change password ── */
  async function changePassword(e) {
    e.preventDefault();
    const errs = validatePasswordChange(passwords);
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }
    const result = await changeOwnPassword(passwords.current, passwords.next);
    if (!result.ok) { setFieldErrors({ current: result.error || 'Could not update password.' }); flash(result.error || 'Could not update password.', 'error'); return; }
    setPasswords({ current: '', next: '', confirm: '' });
    closeDialog();
    flash('Password updated successfully.');
  }

  const toggleNotification = key => setNotifications(c => ({ ...c, [key]: !c[key] }));

  const displayName = me?.name || 'Staff account';
  const initials    = displayName.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="staff-profile-page">
      <div className="staff-profile-desktop-heading">
        <PageHeading
          eyebrow="YOUR ACCOUNT"
          title="My Profile"
          subtitle="Your staff details, shift activity, and account preferences."
        />
      </div>

      <section className="staff-profile-hero">
        <div className="profile-online"><i />Staff workspace</div>
        <div className="profile-halo halo-left" />
        <div className="profile-halo halo-right" />
      </section>

      <section className="staff-profile-overview" aria-label="Staff profile overview">
        <div className="staff-profile-stats">
          <div>
            <span className="profile-stat-icon aqua"><Icon name="orders" size={16} /></span>
            <b>{todayCount}</b>
            <small>Orders Today</small>
          </div>
          <div>
            <span className="profile-stat-icon green"><Icon name="clock" size={16} /></span>
            <b>{activeCount}</b>
            <small>Active Orders</small>
          </div>
          <div>
            <span className="profile-stat-icon violet"><Icon name="customers" size={16} /></span>
            <b>{customersHelped}</b>
            <small>Customers Helped</small>
          </div>
        </div>

        <div className="profile-intro">
          <div className="staff-profile-avatar">
            <span>{initials || <Icon name="user" size={24} />}</span>
            <button aria-label="Edit staff information" onClick={() => openDialog('Staff information')}>
              <Icon name="edit" size={13} />
            </button>
          </div>
          <div>
            <small>Staff profile</small>
            <h1>{displayName}</h1>
            <span className="staff-role-badge">
              {me?.role === 'owner' ? 'Owner' : 'Counter Staff'}
            </span>
            {me?.staffId && <p><Icon name="user" size={13} /> &nbsp;ID: {me.staffId}</p>}
          </div>
        </div>

        <section className="staff-profile-actions">
          <h2>Quick actions</h2>
          <div>
            <button onClick={() => go('orders')}>
              <span className="profile-action-icon aqua"><Icon name="orders" size={17} /></span>
              <b>Orders</b><small>Open order queue</small>
            </button>
            <button onClick={() => go('customers')}>
              <span className="profile-action-icon green"><Icon name="customers" size={17} /></span>
              <b>Customers</b><small>Find a customer</small>
            </button>
            <button onClick={() => go('pickup')}>
              <span className="profile-action-icon violet"><Icon name="pickup" size={17} /></span>
              <b>Pickup</b><small>Scan QR code</small>
            </button>
          </div>
        </section>
      </section>

      <section className="staff-profile-account">
        <h2>Account &amp; preferences</h2>
        <div>
          <button onClick={() => openDialog('Staff information')}>
            <span className="profile-account-icon aqua"><Icon name="user" size={16} /></span>
            <span><b>Staff information</b><small>Name and contact details</small></span>
            <i><Icon name="arrow" size={15} /></i>
          </button>
          <button onClick={() => openDialog('Account security')}>
            <span className="profile-account-icon green"><Icon name="shield" size={16} /></span>
            <span><b>Account security</b><small>Update your password</small></span>
            <i><Icon name="arrow" size={15} /></i>
          </button>
          <button onClick={() => openDialog('Notification settings')}>
            <span className="profile-account-icon violet"><Icon name="bell" size={16} /></span>
            <span><b>Notification settings</b><small>Order, payment, and pickup alerts</small></span>
            <i><Icon name="arrow" size={15} /></i>
          </button>
          <button onClick={() => openDialog('Help & support')}>
            <span className="profile-account-icon aqua"><Icon name="help" size={16} /></span>
            <span><b>Help &amp; support</b><small>Get help with your shift</small></span>
            <i><Icon name="arrow" size={15} /></i>
          </button>
        </div>
        <button className="staff-signout" onClick={() => openDialog('Sign out')}>
          <Icon name="logout" size={16} /> Sign out of staff account
        </button>
      </section>

      {/* ── Dialogs ── */}
      {dialog && createPortal(
        <div
          className="staff-profile-dialog-backdrop"
          onMouseDown={e => e.target === e.currentTarget && closeDialog()}
        >
          <section
            className="staff-profile-dialog staff-profile-dialog-enhanced"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-dialog-title"
          >
            <button type="button" className="release-close" onClick={closeDialog} aria-label="Close profile dialog">×</button>
            <span className="eyebrow">STAFF ACCOUNT</span>
            <h2 id="profile-dialog-title">{dialog}</h2>

            {/* Staff information */}
            {dialog === 'Staff information' && (
              <form className="profile-edit-form" onSubmit={saveProfile}>
                <label>
                  Full name *
                  <input
                    required
                    value={draft.name}
                    onChange={e => { setDraft(d => ({ ...d, name: e.target.value })); setFieldErrors(x => ({ ...x, name: '' })); }}
                    className={fieldErrors.name ? 'has-error' : ''}
                    maxLength={60}
                  />
                  {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
                </label>
                <label>
                  Work email
                  <input type="email" value={me?.email || ''} readOnly />
                </label>
                <label>
                  Mobile number
                  <input
                    value={draft.phone}
                    onChange={e => { setDraft(d => ({ ...d, phone: e.target.value })); setFieldErrors(x => ({ ...x, phone: '' })); }}
                    placeholder="09XX XXX XXXX"
                    className={fieldErrors.phone ? 'has-error' : ''}
                  />
                  {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}
                </label>
                <label>
                  Staff ID
                  <input value={me?.staffId || '—'} readOnly />
                </label>
                <label>
                  Role
                  <input value={me?.role === 'owner' ? 'Owner' : 'Counter Staff'} readOnly />
                </label>
                <button className="button button-primary" type="submit">SAVE CHANGES</button>
              </form>
            )}

            {/* Account security */}
            {dialog === 'Account security' && (
              <form className="profile-edit-form" onSubmit={changePassword}>
                <p className="profile-dialog-copy">
                  Choose a strong password with at least 8 characters, an uppercase letter,
                  a lowercase letter, and a number.
                </p>
                <label>
                  Current password
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={passwords.current}
                    onChange={e => { setPasswords(p => ({ ...p, current: e.target.value })); setFieldErrors(x => ({ ...x, current: '' })); }}
                    className={fieldErrors.current ? 'has-error' : ''}
                  />
                  {fieldErrors.current && <p className="field-error">{fieldErrors.current}</p>}
                </label>
                <label>
                  New password
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    minLength="8"
                    value={passwords.next}
                    onChange={e => { setPasswords(p => ({ ...p, next: e.target.value })); setFieldErrors(x => ({ ...x, next: '' })); }}
                    className={fieldErrors.next ? 'has-error' : ''}
                  />
                  {fieldErrors.next && <p className="field-error">{fieldErrors.next}</p>}
                </label>
                <label>
                  Confirm new password
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={passwords.confirm}
                    onChange={e => { setPasswords(p => ({ ...p, confirm: e.target.value })); setFieldErrors(x => ({ ...x, confirm: '' })); }}
                    className={fieldErrors.confirm ? 'has-error' : ''}
                  />
                  {fieldErrors.confirm && <p className="field-error">{fieldErrors.confirm}</p>}
                </label>
                <button className="button button-primary" type="submit">UPDATE PASSWORD</button>
              </form>
            )}

            {/* Notification settings */}
            {dialog === 'Notification settings' && (
              <div className="profile-notification-list">
                {[
                  ['newOrders', 'New order received',      'Alert me when a booking needs review'],
                  ['payments',  'Payment received',         'Alert me when a customer payment is recorded'],
                  ['ready',     'Order ready for pickup',   'Alert me when laundry is ready'],
                  ['reminders', 'Shift reminders',          'Remind me about pending work'],
                ].map(([key, title, description]) => (
                  <label className="profile-toggle-row" key={key}>
                    <span><b>{title}</b><small>{description}</small></span>
                    <input type="checkbox" checked={notifications[key]} onChange={() => toggleNotification(key)} />
                    <i />
                  </label>
                ))}
                <button type="button" className="button button-primary" onClick={() => { closeDialog(); flash('Notification preferences saved.'); }}>
                  DONE
                </button>
              </div>
            )}

            {/* Help & support */}
            {dialog === 'Help & support' && (
              <div className="profile-help-content">
                <p>Need help with an order or your shift? Contact the shop supervisor.</p>
                <div className="profile-info-line"><span>Shop</span><b>LaundryGo Laundry Shop</b></div>
                <div className="profile-info-line"><span>Support hours</span><b>8 AM – 7 PM</b></div>
                <button type="button" className="button button-primary" onClick={closeDialog}>DONE</button>
              </div>
            )}

            {/* Sign out */}
            {dialog === 'Sign out' && (
              <div className="profile-signout-content">
                <p>Are you sure you want to sign out from this staff device?</p>
                <button type="button" className="button button-danger-ghost" onClick={() => { closeDialog(); onSignOut?.(); }}>
                  SIGN OUT
                </button>
                <button type="button" className="release-cancel" onClick={closeDialog}>Stay signed in</button>
              </div>
            )}
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}
