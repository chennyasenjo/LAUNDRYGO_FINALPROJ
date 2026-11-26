import React, { useMemo, useState } from 'react';
import Dashboard from './Dashboard';
import Queue from './Queue';
import Customers from './Customers';
import Services from './Services';
import Reports from './Reports';
import Settings from './Settings';
import OrderManage from './OrderManage';
import WalkInBooking from './WalkInBooking';
import { initialOrders, initialServices, staffNav } from './staffData';
import '../../styles/staff.css';

const pages = { dashboard: Dashboard, orders: Queue, customers: Customers, services: Services, reports: Reports, more: Settings };
const pageTitles = { dashboard: 'Laundry Shop Owner', orders: 'Laundry Orders', customers: 'Customers', services: 'Services & Pricing', reports: 'Reports & Analytics', more: 'Shop Settings' };

export default function StaffLayout() {
  const [section, setSection] = useState('dashboard');
  const [orders, setOrders] = useState(initialOrders);
  const [services, setServices] = useState(initialServices);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const Page = pages[section];
  const visibleOrders = useMemo(() => orders.filter(order => `${order.id} ${order.name} ${order.service}`.toLowerCase().includes(query.toLowerCase())), [orders, query]);

  const go = key => { setSection(key); setSelected(null); };
  const flash = message => { setNotice(message); window.setTimeout(() => setNotice(''), 2600); };
  const updateOrder = (id, changes) => setOrders(current => current.map(order => order.id === id ? { ...order, ...changes } : order));
  const openWalkIn = () => setShowWalkIn(true);

  return <div className="staff-app">
    <aside className="staff-sidebar">
      <div className="staff-brand"><span className="brand-mark">▣</span><span><b>LaundryGo</b><small>Shop Management</small></span></div>
      <div className="shop-switch"><span className="shop-avatar">LG</span><span><b>Laundry Shop</b><small>Open · Cebu City</small></span><span className="switch-caret">⌄</span></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">{staffNav.map(item => <button key={item.key} className={section === item.key ? 'active' : ''} onClick={() => go(item.key)}><span className="nav-icon">{item.icon}</span>{item.label}{item.key === 'orders' && <i className="nav-count">4</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span>✦</span><b>Need a hand?</b><small>Visit the help center</small></div><button className="profile-row"><span className="profile-avatar">MS</span><span><b>Maria Santos</b><small>Shop owner</small></span><span className="switch-caret">•••</span></button></div>
    </aside>
    <main className="staff-main">
      <header className="staff-topbar"><div className="mobile-brand"><span className="brand-mark">▣</span><b>LaundryGo</b></div><div className="breadcrumb">Shop Management <span>/</span> <b>{pageTitles[section]}</b></div><div className="top-actions"><button className="icon-button" aria-label="Help">?</button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => flash('You are all caught up!')}>♧<i /></button><button className="top-profile"><span className="profile-avatar">MS</span><span><b>Maria Santos</b><small>Owner</small></span><span>⌄</span></button></div></header>
      <div className="staff-content"><Page orders={section === 'orders' ? visibleOrders : orders} query={query} setQuery={setQuery} setSelected={setSelected} go={go} openWalkIn={openWalkIn} services={services} setServices={setServices} flash={flash} /></div>
      <nav className="mobile-nav">{staffNav.slice(0, 5).map(item => <button key={item.key} className={section === item.key ? 'active' : ''} onClick={() => go(item.key)}><span>{item.icon}</span>{item.label}</button>)}</nav>
    </main>
    {selected && <OrderManage order={selected} onClose={() => setSelected(null)} onUpdate={changes => { updateOrder(selected.id, changes); setSelected({ ...selected, ...changes }); }} flash={flash} />}
    {showWalkIn && <WalkInBooking onClose={() => setShowWalkIn(false)} onCreate={order => { setOrders(current => [{ ...order, id: `LG-${1006 + current.length}`, status: 'Accepted', stage: 'Received', time: 'Just now', pay: 'Cash' }, ...current]); setShowWalkIn(false); flash('Walk-in order created successfully.'); go('orders'); }} />}
    {notice && <div className="staff-toast">✓ &nbsp;{notice}</div>}
  </div>;
}
