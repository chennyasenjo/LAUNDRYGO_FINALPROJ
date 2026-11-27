import React, { useMemo, useState } from 'react';
import { PageHeading } from './StaffUi';
import Icon from './Icon';

const initialStaff = { name: '', phone: '', email: '', location: '' };

export default function StaffProfile({ orders = [], go, flash, onSignOut, onNotifications, onProfile }) {
  const [staff, setStaff] = useState(initialStaff);
  const [draft, setDraft] = useState(initialStaff);
  const [dialog, setDialog] = useState('');
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [notifications, setNotifications] = useState({ newOrders: true, payments: true, ready: true, reminders: false });
  const todayCount = orders.filter(order => order.time.startsWith('Today')).length;
  const activeCount = orders.filter(order => ['Accepted', 'Processing', 'Ready'].includes(order.status)).length;
  const customersHelped = useMemo(() => new Set(orders.map(order => order.name)).size, [orders]);
  const openDialog = name => { setDraft(staff); setDialog(name); };
  const closeDialog = () => setDialog('');
  const saveStaff = event => { event.preventDefault(); setStaff(draft); closeDialog(); flash('Staff information saved.'); };
  const changePassword = event => {
    event.preventDefault();
    if (passwords.next.length < 8) { flash('Use at least 8 characters for the new password.'); return; }
    if (passwords.next !== passwords.confirm) { flash('The new passwords do not match.'); return; }
    setPasswords({ current: '', next: '', confirm: '' }); closeDialog(); flash('Password updated for this preview.');
  };
  const toggleNotification = key => setNotifications(current => ({ ...current, [key]: !current[key] }));

  return <div className="staff-profile-page">
    <div className="staff-profile-desktop-heading"><PageHeading eyebrow="YOUR ACCOUNT" title="My Profile" subtitle="Your staff details, shift activity, and account preferences." /></div>
    <section className="staff-profile-hero">
      <div className="profile-online"><i />Staff workspace</div>
      <div className="profile-intro">
        <div className="staff-profile-avatar"><span>{staff.name ? staff.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() : <Icon name="user" size={24}/>}</span><button aria-label="Edit staff information" onClick={() => openDialog('Staff information')}><Icon name="edit" size={13}/></button></div>
        <div><small>Staff profile</small><h1>{staff.name || 'Staff account'}</h1><span className="staff-role-badge">Counter Staff</span>{staff.location&&<p><Icon name="location" size={13}/> &nbsp;{staff.location}</p>}</div>
      </div>
      <div className="profile-halo halo-left" /><div className="profile-halo halo-right" />
    </section>
    <div className="staff-profile-stats">
      <div><span className="profile-stat-icon aqua"><Icon name="orders" size={16}/></span><b>{todayCount}</b><small>Orders Today</small></div>
      <div><span className="profile-stat-icon green"><Icon name="clock" size={16}/></span><b>{activeCount}</b><small>Active Orders</small></div>
      <div><span className="profile-stat-icon violet"><Icon name="customers" size={16}/></span><b>{customersHelped}</b><small>Customers Helped</small></div>
    </div>
    <section className="staff-profile-actions"><h2>Quick actions</h2><div>
      <button onClick={() => go('orders')}><span className="profile-action-icon aqua"><Icon name="orders" size={17}/></span><b>Orders</b><small>Open order queue</small></button>
      <button onClick={() => go('customers')}><span className="profile-action-icon green"><Icon name="customers" size={17}/></span><b>Customers</b><small>Find a customer</small></button>
      <button onClick={() => go('pickup')}><span className="profile-action-icon violet"><Icon name="pickup" size={17}/></span><b>Pickup</b><small>Scan QR code</small></button>
    </div></section>
    <section className="staff-profile-account"><h2>Account & preferences</h2><div>
      <button onClick={() => openDialog('Staff information')}><span className="profile-account-icon aqua"><Icon name="user" size={16}/></span><span><b>Staff information</b><small>Contact details and assigned shop</small></span><i><Icon name="arrow" size={15}/></i></button>
      <button onClick={() => openDialog('Account security')}><span className="profile-account-icon green"><Icon name="shield" size={16}/></span><span><b>Account security</b><small>Update your password</small></span><i><Icon name="arrow" size={15}/></i></button>
      <button onClick={() => openDialog('Notification settings')}><span className="profile-account-icon violet"><Icon name="bell" size={16}/></span><span><b>Notification settings</b><small>Order, payment, and pickup alerts</small></span><i><Icon name="arrow" size={15}/></i></button>
      <button onClick={() => openDialog('Help & support')}><span className="profile-account-icon aqua"><Icon name="help" size={16}/></span><span><b>Help & support</b><small>Get help with your shift</small></span><i><Icon name="arrow" size={15}/></i></button>
      <button onClick={() => openDialog('Terms & privacy')}><span className="profile-account-icon green"><Icon name="shield" size={16}/></span><span><b>Terms & privacy</b><small>LaundryGo policies</small></span><i><Icon name="arrow" size={15}/></i></button>
    </div><button className="staff-signout" onClick={() => openDialog('Sign out')}><Icon name="logout" size={16}/> Sign out of staff account</button></section>

    {dialog && <div className="staff-profile-dialog-backdrop" onMouseDown={event => event.target === event.currentTarget && closeDialog()}><section className="staff-profile-dialog staff-profile-dialog-enhanced" role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title"><button className="release-close" onClick={closeDialog} aria-label="Close">×</button><span className="eyebrow">STAFF ACCOUNT</span><h2 id="profile-dialog-title">{dialog}</h2>
      {dialog === 'Staff information' && <form className="profile-edit-form" onSubmit={saveStaff}><label>Full name<input required value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} /></label><label>Work email<input type="email" value={draft.email} onChange={event => setDraft(current => ({ ...current, email: event.target.value }))} /></label><label>Contact number<input required value={draft.phone} onChange={event => setDraft(current => ({ ...current, phone: event.target.value }))} /></label><label>Assigned shop<input value="LaundryGo Laundry Shop" readOnly /></label><label>Location<input value={draft.location} onChange={event => setDraft(current => ({ ...current, location: event.target.value }))} /></label><button className="button button-primary" type="submit">SAVE CHANGES</button></form>}
      {dialog === 'Account security' && <form className="profile-edit-form" onSubmit={changePassword}><p className="profile-dialog-copy">Choose a strong password you do not use for another account.</p><label>Current password<input type="password" required value={passwords.current} onChange={event => setPasswords(current => ({ ...current, current: event.target.value }))} /></label><label>New password<input type="password" required minLength="8" value={passwords.next} onChange={event => setPasswords(current => ({ ...current, next: event.target.value }))} /></label><label>Confirm new password<input type="password" required value={passwords.confirm} onChange={event => setPasswords(current => ({ ...current, confirm: event.target.value }))} /></label><button className="button button-primary" type="submit">UPDATE PASSWORD</button></form>}
      {dialog === 'Notification settings' && <div className="profile-notification-list">{[['newOrders','New order received','Alert me when a booking needs review'],['payments','Payment received','Alert me when a customer payment is recorded'],['ready','Order ready for pickup','Alert me when laundry is ready'],['reminders','Shift reminders','Remind me about pending work']].map(([key,title,description])=><label className="profile-toggle-row" key={key}><span><b>{title}</b><small>{description}</small></span><input type="checkbox" checked={notifications[key]} onChange={() => toggleNotification(key)} /><i /></label>)}<button className="button button-primary" onClick={() => { closeDialog(); flash('Notification preferences saved.'); }}>DONE</button></div>}
      {dialog === 'Help & support' && <div className="profile-help-content"><p>Need help with an order or your shift? Contact the shop supervisor.</p><div className="profile-info-line"><span>Shop</span><b>LaundryGo Laundry Shop</b></div><div className="profile-info-line"><span>Supervisor</span><b>Shop supervisor</b></div><div className="profile-info-line"><span>Support hours</span><b>During shop hours · 8 AM–7 PM</b></div><button className="button button-primary" onClick={closeDialog}>DONE</button></div>}
      {dialog === 'Terms & privacy' && <div className="profile-help-content"><p>Use customer information only to manage laundry orders, send service updates, and support counter rewards. Keep account credentials private and sign out when leaving the staff device.</p><div className="profile-info-line"><span>Workspace</span><b>Staff counter operations</b></div><div className="profile-info-line"><span>Customer data</span><b>Order handling only</b></div><button className="button button-primary" onClick={closeDialog}>DONE</button></div>}
      {dialog === 'Sign out' && <div className="profile-signout-content"><p>Are you sure you want to sign out from this staff device?</p><button className="button button-danger-ghost" onClick={() => { closeDialog(); onSignOut?.(); }}>SIGN OUT</button><button className="release-cancel" onClick={closeDialog}>Stay signed in</button></div>}
    </section></div>}
  </div>;
}
