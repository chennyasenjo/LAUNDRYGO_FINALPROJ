import React, { useMemo, useState } from 'react';
import Queue from '../pages/staff/Queue';
import OrderManage from '../pages/staff/OrderManage';
import WalkInBooking from '../pages/staff/WalkInBooking';
import { PanelHeading, StatusPill, PageHeading, SearchBox } from '../pages/staff/StaffUi';
import '../styles/staff.css';

const initialOrders = [
  { id: 'LG-1001', name: 'Maria Santos', service: 'Wash, Dry & Fold', weight: '4.5 kg (est.)', total: 135, status: 'Pending', stage: 'Received', time: 'Today, 9:42 AM', pay: 'GCash' },
  { id: 'LG-1002', name: 'Juan Dela Cruz', service: 'Heavy Laundry', weight: '6 kg (est.)', total: 240, status: 'Accepted', stage: 'Washing', time: 'Today, 9:18 AM', pay: 'Cash' },
  { id: 'LG-1003', name: 'Ana Reyes', service: 'Wash, Dry & Fold', weight: '3 kg', total: 90, status: 'Processing', stage: 'Drying', time: 'Today, 8:55 AM', pay: 'GCash' },
  { id: 'LG-1004', name: 'Carlo Mendoza', service: 'Comforter & Curtains', weight: '2 items', total: 350, status: 'Ready', stage: 'Ready for Pickup', time: 'Yesterday, 4:30 PM', pay: 'Unpaid' },
  { id: 'LG-1005', name: 'Liza Ramos', service: 'Wash, Dry & Press', weight: '5 kg', total: 250, status: 'Completed', stage: 'Released', time: 'Yesterday, 1:12 PM', pay: 'Paid' },
];

const nav = [
  { key: 'dashboard', label: 'Dashboard', icon: '▦' }, { key: 'orders', label: 'Orders', icon: '▤' },
  { key: 'customers', label: 'Customers', icon: '♙' }, { key: 'services', label: 'Services', icon: '◈' },
  { key: 'reports', label: 'Reports', icon: '▥' }, { key: 'more', label: 'More', icon: '•••' },
];

export default function StaffLayout() {
  const [section, setSection] = useState('dashboard');
  const [orders, setOrders] = useState(initialOrders);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [services, setServices] = useState([
    { name: 'Wash, Dry & Fold', description: 'Everyday clothes washed, dried, and neatly folded.', price: 30, active: true, color: 'aqua' },
    { name: 'Wash, Dry & Press', description: 'Washed, dried, then pressed for a ready-to-wear finish.', price: 50, active: true, color: 'blue' },
    { name: 'Heavy Laundry', description: 'For bed sheets, towels, and other household laundry.', price: 40, active: true, color: 'purple' },
    { name: 'Comforter & Curtains', description: 'Special care for bulky bedding and curtains.', price: 70, active: true, color: 'orange' },
  ]);
  const filtered = useMemo(() => orders.filter(order => `${order.id} ${order.name} ${order.service}`.toLowerCase().includes(query.toLowerCase())), [orders, query]);
  const updateOrder = (id, changes) => setOrders(current => current.map(order => order.id === id ? { ...order, ...changes } : order));
  const flash = message => { setNotice(message); window.setTimeout(() => setNotice(''), 2600); };

  const go = key => { setSection(key); setSelected(null); };
  const title = section === 'dashboard' ? 'Laundry Shop Owner' : ({ orders: 'Laundry Orders', customers: 'Customers', services: 'Services & Pricing', reports: 'Reports & Analytics', more: 'Shop Settings' }[section] || 'LaundryGo');

  return <div className="staff-app">
    <aside className="staff-sidebar">
      <div className="staff-brand"><span className="brand-mark">▣</span><span><b>LaundryGo</b><small>Shop Management</small></span></div>
      <div className="shop-switch"><span className="shop-avatar">LG</span><span><b>Laundry Shop</b><small>Open · Ceby City</small></span><span className="switch-caret">⌄</span></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">{nav.map(item => <button key={item.key} className={section === item.key ? 'active' : ''} onClick={() => go(item.key)}><span className="nav-icon">{item.icon}</span>{item.label}{item.key === 'orders' && <i className="nav-count">4</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span>✦</span><b>Need a hand?</b><small>Visit the help center</small></div><button className="profile-row"><span className="profile-avatar">MS</span><span><b>Maria Santos</b><small>Shop owner</small></span><span className="switch-caret">•••</span></button></div>
    </aside>
    <main className="staff-main">
      <header className="staff-topbar"><div className="mobile-brand"><span className="brand-mark">▣</span><b>LaundryGo</b></div><div className="breadcrumb">Shop Management <span>/</span> <b>{title}</b></div><div className="top-actions"><button className="icon-button" aria-label="Help">?</button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => flash('You’re all caught up!')}>♧<i /></button><button className="top-profile"><span className="profile-avatar">MS</span><span><b>Maria Santos</b><small>Owner</small></span><span>⌄</span></button></div></header>
      <div className="staff-content">
        {section === 'dashboard' && <Dashboard orders={orders} go={go} setSelected={setSelected} openWalkIn={() => setShowWalkIn(true)} />}
        {section === 'orders' && <Queue orders={filtered} query={query} setQuery={setQuery} setSelected={setSelected} openWalkIn={() => setShowWalkIn(true)} />}
        {section === 'customers' && <Customers orders={orders} query={query} setQuery={setQuery} />}
        {section === 'services' && <Services services={services} setServices={setServices} flash={flash} />}
        {section === 'reports' && <Reports orders={orders} />}
        {section === 'more' && <Settings flash={flash} />}
      </div>
      <nav className="mobile-nav">{nav.slice(0, 5).map(item => <button key={item.key} className={section === item.key ? 'active' : ''} onClick={() => go(item.key)}><span>{item.icon}</span>{item.label}</button>)}</nav>
    </main>
    {selected && <OrderManage order={selected} onClose={() => setSelected(null)} onUpdate={changes => { updateOrder(selected.id, changes); setSelected({ ...selected, ...changes }); }} flash={flash} />}
    {showWalkIn && <WalkInBooking onClose={() => setShowWalkIn(false)} onCreate={order => { setOrders(current => [{ ...order, id: `LG-${1006 + current.length}`, status: 'Accepted', stage: 'Received', time: 'Just now', pay: 'Cash' }, ...current]); setShowWalkIn(false); flash('Walk-in order created successfully.'); go('orders'); }} />}
    {notice && <div className="staff-toast">✓ &nbsp;{notice}</div>}
  </div>;
}

function Dashboard({ orders, go, setSelected, openWalkIn }) {
  const pending = orders.filter(o => o.status === 'Pending').length;
  const active = orders.filter(o => ['Accepted', 'Processing'].includes(o.status)).length;
  const done = orders.filter(o => o.status === 'Completed').length;
  return <>
    <div className="welcome-banner"><div><div className="eyebrow light">WEDNESDAY, JUNE 12, 2024</div><h1>Good morning, Maria <span>☀</span></h1><p>Here’s what’s happening at your shop today.</p></div><button className="button button-white" onClick={openWalkIn}>＋ &nbsp;New Walk-in Order</button><div className="banner-bubble bubble-one"/><div className="banner-bubble bubble-two"/></div>
    <div className="metric-grid"><Metric icon="▤" tone="blue" label="Total Orders" value={orders.length + 19} note="↑ 12% from last week" /><Metric icon="◷" tone="orange" label="Pending Orders" value={pending + 3} note="Needs your attention" /><Metric icon="◉" tone="purple" label="In Progress" value={active + 8} note="Being processed now" /><Metric icon="₱" tone="green" label="Today’s Revenue" value="₱2,340" note="↑ 8% from yesterday" /></div>
    <div className="dashboard-columns"><section className="panel recent-panel"><PanelHeading title="Recent Orders" subtitle="Keep track of your latest bookings" action="View all orders" onAction={() => go('orders')} /><div className="order-list">{orders.slice(0, 4).map(order => <button className="recent-order" key={order.id} onClick={() => setSelected(order)}><span className={`service-thumb ${order.status === 'Ready' ? 'thumb-linen' : ''}`}>{order.status === 'Ready' ? '▧' : '◈'}</span><span className="recent-info"><b>{order.name}</b><small>{order.id} · {order.service}</small></span><span className="recent-total"><b>₱{order.total}</b><small>{order.time.replace('Today, ', '')}</small></span><StatusPill status={order.status} /></button>)}</div></section><section className="panel activity-panel"><PanelHeading title="Order Status" subtitle="Live overview of today’s workload" /><div className="status-chart"><div className="donut"><div><b>{orders.length + 15}</b><small>Total orders</small></div></div><div className="chart-legend"><Legend color="orange" label="Pending" count={pending + 3} /><Legend color="blue" label="In progress" count={active + 8} /><Legend color="green" label="Completed" count={done + 4} /><Legend color="purple" label="Ready for pickup" count="3" /></div></div><button className="text-link full-link" onClick={() => go('reports')}>See full report <span>→</span></button></section></div>
    <div className="section-title-row"><div><h2>Quick actions</h2><p>Common tasks to keep your shop moving</p></div></div><div className="quick-grid"><QuickAction icon="＋" label="Create walk-in order" tone="aqua" onClick={openWalkIn} /><QuickAction icon="▤" label="Manage orders" tone="blue" onClick={() => go('orders')} /><QuickAction icon="◈" label="Edit services" tone="purple" onClick={() => go('services')} /><QuickAction icon="▥" label="View reports" tone="orange" onClick={() => go('reports')} /></div>
  </>;
}

function Metric({ icon, tone, label, value, note }) { return <div className="metric-card"><span className={`metric-icon ${tone}`}>{icon}</span><span className="metric-label">{label}</span><strong>{value}</strong><small className={note.startsWith('↑') ? 'positive-note' : ''}>{note}</small></div>; }
function Legend({ color, label, count }) { return <div className="legend-row"><i className={color}/><span>{label}</span><b>{count}</b></div>; }
function QuickAction({ icon, label, tone, onClick }) { return <button className="quick-action" onClick={onClick}><span className={`quick-icon ${tone}`}>{icon}</span><b>{label}</b><span className="quick-arrow">↗</span></button>; }

function Customers({ orders, query, setQuery }) {
  const people = [...new Map(orders.map(o => [o.name, o])).values()].filter(o => o.name.toLowerCase().includes(query.toLowerCase()));
  return <><PageHeading eyebrow="RELATIONSHIPS" title="Customers" subtitle="Get to know the people who keep your shop moving." /><div className="metric-grid customer-metrics"><Metric icon="♙" tone="blue" label="Total Customers" value="248" note="↑ 18 new this month" /><Metric icon="↻" tone="purple" label="Repeat Customers" value="72%" note="↑ 4% from last month" /><Metric icon="₱" tone="green" label="Average Spend" value="₱485" note="Per customer" /><Metric icon="★" tone="orange" label="Top Customers" value="12" note="Visited 5+ times" /></div><section className="panel table-panel"><PanelHeading title="Customer directory" subtitle="Customer activity from your latest orders" /><SearchBox value={query} onChange={setQuery} placeholder="Search customers..." /><div className="customer-list">{people.map((p, i) => <div className="customer-row" key={p.name}><span className={`customer-avatar avatar-${i % 5}`}>{p.name.split(' ').map(n => n[0]).slice(0,2).join('')}</span><span><b>{p.name}</b><small>{p.id} · Recent order</small></span><span><small>Orders</small><b>{i + 2}</b></span><span><small>Total spent</small><b>₱{p.total * (i + 2)}</b></span><StatusPill status={i ? 'Completed' : 'Active'} /></div>)}</div></section></>;
}
function Services({ services, setServices, flash }) {
  const toggle = name => setServices(current => current.map(s => s.name === name ? { ...s, active: !s.active } : s));
  return <><PageHeading eyebrow="YOUR OFFERINGS" title="Services & Pricing" subtitle="Manage the services and prices customers see when they book." action={<button className="button button-primary" onClick={() => { setServices(s => [...s, { name: 'New Laundry Service', description: 'A new service for your customers.', price: 35, active: true, color: 'blue' }]); flash('New service added. Update its details when ready.'); }}>＋ &nbsp;Add New Service</button>} /><div className="service-summary"><span className="summary-icon">◈</span><span><b>{services.filter(s => s.active).length} active services</b><small>Your services are visible to customers</small></span><span className="summary-right">Last updated today <i>●</i></span></div><div className="service-grid">{services.map((s, i) => <article className="panel service-card" key={`${s.name}-${i}`}><div className={`service-cover ${s.color}`}><div className="laundry-stack"><span/><span/><span/></div><span className="service-photo-icon">◈</span></div><div className="service-card-body"><div className="service-name-row"><h2>{s.name}</h2><span className={`availability ${s.active ? '' : 'inactive'}`}><i/>{s.active ? 'Active' : 'Inactive'}</span></div><p>{s.description}</p><div className="service-price"><span>Price per kg</span><b>₱{s.price}<small>/kg</small></b></div><div className="service-card-actions"><button className="button button-secondary" onClick={() => flash(`Editing ${s.name} is ready.`)}>Edit service</button><button className={`button ${s.active ? 'button-muted' : 'button-primary'}`} onClick={() => toggle(s.name)}>{s.active ? 'Deactivate' : 'Activate'}</button></div></div></article>)}</div></>;
}
function Reports({ orders }) { return <><PageHeading eyebrow="SHOP PERFORMANCE" title="Reports & Analytics" subtitle="A clear picture of how your laundry shop is doing." /><div className="report-period"><button className="selected">Daily</button><button>Weekly</button><button>Monthly</button><span>June 12, 2024 &nbsp;⌄</span></div><div className="metric-grid report-metrics"><Metric icon="₱" tone="blue" label="Total Sales" value="₱8,450" note="↑ 12.5% vs last period" /><Metric icon="▤" tone="green" label="Orders Received" value={orders.length + 19} note="↑ 8.2% vs last period" /><Metric icon="◈" tone="purple" label="Net Profit" value="₱2,300" note="↑ 6.4% vs last period" /><Metric icon="♙" tone="orange" label="New Customers" value="24" note="↑ 10.1% vs last period" /></div><div className="dashboard-columns"><section className="panel chart-panel"><PanelHeading title="Sales overview" subtitle="Revenue performance this week" action="Download report" /><div className="sales-chart"><div className="chart-y"><span>₱3,000</span><span>₱2,000</span><span>₱1,000</span><span>₱0</span></div><div className="chart-plot"><div className="gridline g1"/><div className="gridline g2"/><div className="gridline g3"/><div className="bars">{[42, 68, 51, 83, 60, 96, 72].map((height, i) => <div key={i}><i style={{height: `${height}%`}}/><small>{['M','T','W','T','F','S','S'][i]}</small></div>)}</div></div></div></section><section className="panel"><PanelHeading title="Popular services" subtitle="By order volume" />{['Wash, Dry & Fold','Wash, Dry & Press','Heavy Laundry','Comforter & Curtains'].map((x,i)=><div className="popular-row" key={x}><span className={`popular-dot tone-${i}`}>{i+1}</span><b>{x}</b><span>{[52,27,14,7][i]}%</span><div className="popular-track"><i style={{width:`${[52,27,14,7][i]}%`}}/></div></div>)}</section></div></>; }
function Settings({ flash }) { return <><PageHeading eyebrow="SHOP PREFERENCES" title="More" subtitle="Manage your shop account and preferences." /><div className="settings-grid">{[['⌂','Business information','Shop name, address, and opening hours'],['♧','Notifications','Choose how you receive order updates'],['▣','Account security','Password and sign-in settings'],['ⓘ','Help & support','Get help with LaundryGo']].map(([icon,name,desc])=><button className="panel settings-row" key={name} onClick={() => flash(`${name} settings opened.`)}><span className="metric-icon blue">{icon}</span><span><b>{name}</b><small>{desc}</small></span><span className="quick-arrow">→</span></button>)}</div></>; }
