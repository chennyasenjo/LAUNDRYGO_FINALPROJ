import React, { useState } from 'react';
import { PageHeading, PanelHeading, SearchBox, StatusPill } from './StaffUi';

const tabs = ['All', 'Pending', 'Accepted', 'Processing', 'Ready', 'Completed', 'Rejected'];
export default function Queue({ orders, query, setQuery, setSelected, openWalkIn }) {
  const [tab, setTab] = useState('All');
  const rows = tab === 'All' ? orders : orders.filter(order => order.status === tab);
  return <>
    <PageHeading eyebrow="ORDER WORKSPACE" title="Laundry Orders" subtitle="Review bookings and keep every order moving." action={<button className="button button-primary" onClick={openWalkIn}>＋ &nbsp;New Walk-in Order</button>} />
    <div className="order-stats"><div><span className="stat-dot orange"/><b>4</b><small>Pending</small></div><div><span className="stat-dot blue"/><b>8</b><small>In progress</small></div><div><span className="stat-dot purple"/><b>3</b><small>Ready for pickup</small></div><div><span className="stat-dot green"/><b>24</b><small>Completed today</small></div></div>
    <section className="panel queue-panel"><PanelHeading title="All orders" subtitle="Manage incoming bookings and track laundry progress" /><div className="queue-tools"><SearchBox value={query} onChange={setQuery}/><button className="button button-secondary filter-button">☷ &nbsp;Filter</button></div><div className="order-tabs">{tabs.map(name => <button className={tab === name ? 'selected' : ''} key={name} onClick={() => setTab(name)}>{name}{name === 'Pending' && <i>4</i>}</button>)}</div><div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>SERVICE</th><th>AMOUNT</th><th>STATUS</th><th>DATE & TIME</th><th/></tr></thead><tbody>{rows.map(order => <tr key={order.id} onClick={() => setSelected(order)}><td><b className="order-id">{order.id}</b><small>{order.pay}</small></td><td><b>{order.name}</b><small>Customer</small></td><td>{order.service}<small>{order.weight}</small></td><td><b>₱{order.total}</b></td><td><StatusPill status={order.status}/></td><td>{order.time}</td><td><button className="row-menu" aria-label="View order">•••</button></td></tr>)}</tbody></table>{rows.length === 0 && <div className="empty-state"><span>⌕</span><b>No orders found</b><p>Try a different search or status filter.</p></div>}</div><div className="table-footer"><span>Showing <b>{rows.length}</b> of <b>{orders.length}</b> orders</span><div><button disabled>←</button><button className="current-page">1</button><button>2</button><button>3</button><button>→</button></div></div></section>
  </>;
}
