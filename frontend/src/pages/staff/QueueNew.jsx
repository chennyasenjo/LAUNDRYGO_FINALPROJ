/**
 * QueueNew.jsx  –  Staff orders list
 *
 * Fix: Accept / Release / View buttons now call updateOrder() instead of console.log.
 */

import { useState } from 'react';
import { colors, typography } from '../../theme/tokens';

export default function QueueNew({ orders = [], setSelected, updateOrder, flash, openWalkIn }) {
  const [activeTab,    setActiveTab]    = useState('all');
  const [searchQuery,  setSearchQuery]  = useState('');

  /* ── Tabs ── */
  const tabs = [
    { key: 'all',       label: 'All',         filter: () => true },
    { key: 'pending',   label: 'Pending',     filter: o => o.status === 'Pending Approval' },
    { key: 'active',    label: 'In Progress', filter: o => ['Received','Weighed','Paid','Washing','Drying','Folding'].includes(o.status) },
    { key: 'ready',     label: 'Ready',       filter: o => o.status === 'Ready for Pickup' },
    { key: 'delivered', label: 'Delivered',   filter: o => o.status === 'Released' },
    { key: 'rejected',  label: 'Rejected',    filter: o => o.status === 'Rejected' },
  ];

  const currentTab   = tabs.find(t => t.key === activeTab) || tabs[0];
  const q            = searchQuery.trim().toLowerCase();

  const filtered = orders
    .filter(currentTab.filter)
    .filter(o => !q || o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || (o.phone || '').includes(q));

  /* ── Quick accept from row ── */
  function quickAccept(e, order) {
    e.stopPropagation();
    const r = updateOrder(order.id, { acceptIt: true });
    if (r?.ok !== false) flash && flash('Booking accepted.');
  }

  /* ── Release (advance from Ready for Pickup) ── */
  function quickRelease(e, order) {
    e.stopPropagation();
    const r = updateOrder(order.id, { advanceIt: true });
    if (r?.ok !== false) flash && flash('Order released.');
  }

  /* ── Status pill colours ── */
  const pillStyle = status => {
    const map = {
      'Pending Approval': { bg: '#FEF3C7', fg: '#92400E' },
      'Received':         { bg: '#E0F2FE', fg: '#075985' },
      'Weighed':          { bg: '#E0F2FE', fg: '#075985' },
      'Paid':             { bg: '#D1FAE5', fg: '#065F46' },
      'Washing':          { bg: '#CFF0F7', fg: '#0E4F6B' },
      'Drying':           { bg: '#CFF0F7', fg: '#0E4F6B' },
      'Folding':          { bg: '#CFF0F7', fg: '#0E4F6B' },
      'Ready for Pickup': { bg: '#CCFBF1', fg: '#115E59' },
      'Released':         { bg: '#D1FAE5', fg: '#065F46' },
      'Rejected':         { bg: '#FEE2E2', fg: '#991B1B' },
    };
    return map[status] || { bg: '#F3F4F6', fg: '#374151' };
  };

  /* ── Render ── */
  return (
    <div className="st-queue-page">
      {/* Page header */}
      <div className="st-page-head">
        <div>
          <h1 className="st-page-title">Orders</h1>
          <p className="st-page-sub">Manage all laundry orders</p>
        </div>
        {openWalkIn && (
          <button type="button" className="st-btn-primary" onClick={() => openWalkIn()}>
            + Walk-in
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="st-tabs" role="tablist" aria-label="Order status filter">
        {tabs.map(tab => {
          const count = orders.filter(tab.filter).length;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`st-tab${activeTab === tab.key ? ' st-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
              {count > 0 && (
                <span className={`st-tab-count${activeTab === tab.key ? ' st-tab-count--active' : ''}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="st-queue-toolbar">
        <input
          type="search"
          placeholder="Search order ID, customer, phone…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="st-search"
          aria-label="Search orders"
          maxLength={60}
        />
        <span className="st-queue-count">{filtered.length} orders</span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="st-empty">
          <EmptyIcon />
          <p>No orders match your filter.</p>
        </div>
      ) : (
        <div className="st-table-wrap">
          <table className="st-table" aria-label="Order list">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Service</th>
                <th className="st-th-num">Weight</th>
                <th className="st-th-num">Total</th>
                <th>Status</th>
                <th>Created</th>
                <th className="st-th-act">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(o => {
                const pill = pillStyle(o.status);
                return (
                  <tr key={o.id} className="st-tr" onClick={() => setSelected(o)}>
                    <td className="st-td-id">{o.id}</td>
                    <td>{o.customer}</td>
                    <td>{o.service}</td>
                    <td className="st-td-num">{o.weight ? `${o.weight} kg` : o.estWeight ? `~${o.estWeight} kg` : '—'}</td>
                    <td className="st-td-num">₱{Number(o.total || 0).toFixed(2)}</td>
                    <td>
                      <span className="st-pill" style={{ background: pill.bg, color: pill.fg }}>
                        {o.status}
                      </span>
                    </td>
                    <td className="st-td-muted">{fmtDate(o.createdAt)}</td>
                    <td className="st-td-act" onClick={e => e.stopPropagation()}>
                      <button type="button" className="st-btn-ghost-sm" onClick={() => setSelected(o)}>
                        View
                      </button>
                      {o.status === 'Pending Approval' && (
                        <button type="button" className="st-btn-primary-sm" onClick={e => quickAccept(e, o)}>
                          Accept
                        </button>
                      )}
                      {o.status === 'Ready for Pickup' && (
                        <button type="button" className="st-btn-primary-sm" onClick={e => quickRelease(e, o)}>
                          Release
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function EmptyIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ opacity: 0.3, margin: '0 auto 12px', display: 'block' }}>
      <path d="M6 2h9l5 5v14a1 1 0 01-1 1H6a1 1 0 01-1-1V3a1 1 0 011-1z"/>
      <path d="M14 2v5h5M9 12h7M9 16h5"/>
    </svg>
  );
}
