import React, { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Dashboard from './Dashboard';
import Queue from './Queue';
import Customers from './Customers';
import StaffProfile from './Profile';
import OrderManage from './OrderManage';
import WalkInBooking from './WalkInBooking';
import Pickup from './Pickup';
import Notifications from './Notifications';
import Icon from './Icon';
import '../../styles/staff.css';

const pages = { dashboard: Dashboard, orders: Queue, pickup: Pickup, customers: Customers, more: StaffProfile, notifications: Notifications };
const pageTitles = { dashboard: 'Staff Dashboard', orders: 'Laundry Orders', pickup: 'Pickup', customers: 'Customers', more: 'My Profile', notifications: 'Notifications' };
const initialCustomers = [];
const initialServices = [
  { id: 'service-fold', name: 'Wash, Dry & Fold', description: 'Everyday clothes washed, dried, and neatly folded.', price: 30, photo: 'https://images.unsplash.com/photo-1604176354204-9268737828e4?auto=format&fit=crop&w=760&q=85', active: true },
  { id: 'service-press', name: 'Wash, Dry & Press', description: 'Clothes washed, dried, and pressed for a ready-to-wear finish.', price: 50, photo: 'https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=760&q=85', active: true },
  { id: 'service-heavy', name: 'Heavy Laundry', description: 'For bed sheets, towels, and other household laundry.', price: 40, photo: 'https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=760&q=85', active: true },
  { id: 'service-bedding', name: 'Comforter & Curtains', description: 'Special care for bulky bedding and curtains.', price: 70, photo: 'https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?auto=format&fit=crop&w=760&q=85', active: true },
];
const staffNav = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'orders', label: 'Orders', icon: 'orders' },
  { key: 'pickup', label: 'Pickup', icon: 'pickup' },
  { key: 'customers', label: 'Customers', icon: 'customers' },
  { key: 'more', label: 'More', icon: 'more' },
];

export default function StaffLayout() {
  const navigate = useNavigate();
  const { section: routeSection } = useParams();
  const section = pages[routeSection] ? routeSection : 'dashboard';
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState(initialServices);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [scanHistory, setScanHistory] = useState([]);
  const [rewards, setRewards] = useState({});
  const [walkInCustomer, setWalkInCustomer] = useState(null);
  const [signedOut, setSignedOut] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const Page = pages[section];
  const go = key => { setSelected(null); navigate(`/staff/${key}`); };
  const flash = message => { setNotice(message); window.setTimeout(() => setNotice(''), 2600); };
  const updateOrder = (id, changes) => setOrders(current => current.map(order => order.id === id ? { ...order, ...changes } : order));
  const openWalkIn = customer => { setWalkInCustomer(customer || null); setShowWalkIn(true); };

  if (!pages[routeSection]) return <Navigate to="/staff/dashboard" replace />;

  if (signedOut) return <StaffSignIn onSignIn={() => setSignedOut(false)} />;

  const appClass = ['customers', 'orders', 'pickup', 'notifications'].includes(section) ? 'staff-area-active' : section === 'more' ? 'staff-profile-active' : section === 'dashboard' ? 'staff-dashboard-active' : '';
  return <div className={`staff-app ${appClass}`}>
    <aside className="staff-sidebar">
      <div className="staff-brand"><span className="brand-mark"><Icon name="brand" size={19}/></span><span><b>LaundryGo</b><small>Shop Management</small></span></div>
      <div className="shop-switch"><span className="shop-avatar">LG</span><span><b>Laundry Shop</b><small>Staff workspace</small></span><span className="switch-caret"><Icon name="chevron" size={14}/></span></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">{staffNav.map(item => <button key={item.key} className={section === item.key ? 'active' : ''} onClick={() => go(item.key)}><span className="nav-icon"><Icon name={item.icon}/></span>{item.label}{item.key === 'orders' && orders.filter(order => order.status === 'Pending').length > 0 && <i className="nav-count">{orders.filter(order => order.status === 'Pending').length}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="help-card" onClick={() => go('more')}><span><Icon name="sparkle" size={17}/></span><b>Need a hand?</b><small>Visit the help center</small></button><button className="profile-row" onClick={() => go('more')}><span className="profile-avatar"><Icon name="user" size={17}/></span><span><b>Staff account</b><small>Counter staff</small></span><span className="switch-caret"><Icon name="more" size={16}/></span></button></div>
    </aside>
    <main className="staff-main">
      <header className="staff-topbar"><div className="mobile-brand"><span className="brand-mark"><Icon name="brand" size={19}/></span><b>LaundryGo</b></div><div className="breadcrumb">Shop Management <span>/</span> <b>{pageTitles[section]}</b></div><div className="top-actions"><button className="icon-button" aria-label="Help" onClick={() => go("more")}><Icon name="help"/></button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => go('notifications')}><Icon name="bell"/></button><button className="top-profile" onClick={() => go("more")}><span className="profile-avatar"><Icon name="user" size={17}/></span><span><b>Staff account</b><small>Counter Staff</small></span><span><Icon name="chevron" size={15}/></span></button></div></header>
      <div className="staff-content"><Page orders={orders} customers={initialCustomers} query={query} setQuery={setQuery} setSelected={setSelected} go={go} openWalkIn={openWalkIn} services={services} setServices={setServices} flash={flash} updateOrder={updateOrder} scanHistory={scanHistory} onScan={(code, paymentMethod, confirmPayment = false) => { const normalized = code.trim().replace(/^#/, '').replace(/\/$/, '').split('/').pop().toLowerCase(); const match = orders.find(order => order.id.toLowerCase() === normalized); let outcome; if (!match) outcome = { result: 'invalid', message: 'This QR code is not linked to a LaundryGo order.' }; else if (match.status === 'Completed') outcome = { result: 'used', order: match, message: 'This pickup QR has already been used to release the order.' }; else if (match.status !== 'Ready') outcome = { result: 'not_ready', order: match, message: `Order ${match.id} is currently ${match.status}.` }; else if (match.pay === 'Unpaid' && !confirmPayment) outcome = { result: 'payment_required', order: match, message: `Collect ₱${match.total} before releasing this order.` }; else { updateOrder(match.id, { status: 'Completed', stage: 'Released', ...(match.pay === 'Unpaid' ? { pay: paymentMethod } : {}) }); outcome = { result: 'valid', order: match, message: `${match.id} released to ${match.name}.` }; } const entry = { id: `${Date.now()}`, orderId: match?.id, name: match?.name || 'Unknown QR', time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), result: outcome.result }; setScanHistory(current => [entry, ...current]); return outcome; }} onNewOrderForCustomer={customer => { setWalkInCustomer(customer); setShowWalkIn(true); }} rewards={rewards} onClaimReward={id => setRewards(current => ({ ...current, [id]: true }))} onSignOut={() => setSignedOut(true)} onNotifications={() => go('notifications')} onProfile={() => go("more")} notifications={notifications} onMarkNotificationRead={id => setNotifications(current => current.map(item => item.id === id ? { ...item, unread: false } : item))} onMarkAllNotificationsRead={() => setNotifications(current => current.map(item => ({ ...item, unread: false })))} /></div>
      <nav className="mobile-nav">{staffNav.map(item => <button key={item.key} className={section === item.key ? 'active' : ''} onClick={() => go(item.key)}><span><Icon name={item.icon} size={17}/></span>{item.label}</button>)}</nav>
    </main>
    {selected && <OrderManage order={selected} onClose={() => setSelected(null)} onUpdate={changes => { updateOrder(selected.id, changes); setSelected({ ...selected, ...changes }); }} flash={flash} />}
    {showWalkIn && <WalkInBooking initialCustomer={walkInCustomer} onClose={() => { setShowWalkIn(false); setWalkInCustomer(null); }} onCreate={order => { setOrders(current => [{ ...order, id: `LG-${Date.now().toString().slice(-6)}`, status: 'Accepted', stage: 'Received', time: 'Just now' }, ...current]); setShowWalkIn(false); setWalkInCustomer(null); flash('Walk-in order created successfully.'); go('orders'); }} />}
    {notice && <div className="staff-toast">✓ &nbsp;{notice}</div>}
  </div>;
}

function StaffSignIn({ onSignIn }) {
  return <main className="staff-signin-screen"><section className="staff-signin-card"><span className="brand-mark"><Icon name="brand" size={19}/></span><h1>Signed out</h1><p>Sign in again to continue to the LaundryGo staff workspace.</p><form onSubmit={event => { event.preventDefault(); onSignIn(); }}><label>Work email or staff ID<input autoComplete="username" placeholder="Enter your work email or staff ID" required /></label><label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" required /></label><button className="button button-primary">SIGN IN</button></form></section></main>;
}
