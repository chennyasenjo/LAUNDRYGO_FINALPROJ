/**
 * PickupNew.jsx  –  Staff pickup / scan page
 *
 * Fixes:
 * - Manual QR/order-ID entry with real validation.
 * - "Mark as Picked Up" calls advanceOrder via updateOrder (not a stub).
 * - Scan history shows last 10 results.
 * - deliveries tab shows Released orders.
 */

import { useState } from 'react';
import { advanceOrder } from '../../services/adminService.js';

const QR_RE = /^[A-Za-z0-9_-]{3,30}$/;

export default function PickupNew({ orders = [], updateOrder, flash }) {
  const [activeTab,   setActiveTab]   = useState('pickups');
  const [scanInput,   setScanInput]   = useState('');
  const [scanResult,  setScanResult]  = useState(null);   // { ok, message, order? }
  const [scanHistory, setScanHistory] = useState([]);
  const [scanning,    setScanning]    = useState(false);

  const pickupOrders    = orders.filter(o => o.status === 'Ready for Pickup');
  const deliveredOrders = orders.filter(o => o.status === 'Released');

  /* ── Validate and release by order ID / QR code ── */
  function handleScan(raw = scanInput) {
    const code = raw.trim().replace(/^#/, '');
    setScanResult(null);

    if (!code) { setScanResult({ ok: false, message: 'Enter an order ID or scan a QR code.' }); return; }
    if (!QR_RE.test(code)) { setScanResult({ ok: false, message: 'Invalid format. Use letters and numbers only.' }); return; }

    const order = orders.find(o => o.id.toLowerCase() === code.toLowerCase());
    let entry;

    if (!order) {
      entry = { id: code, result: 'not_found', message: `Order #${code} not found.`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      setScanResult({ ok: false, message: entry.message });
    } else if (order.status === 'Released') {
      entry = { id: code, result: 'used', message: `#${code} was already released.`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      setScanResult({ ok: false, message: entry.message, order });
    } else if (order.status !== 'Ready for Pickup') {
      entry = { id: code, result: 'not_ready', message: `#${code} is currently "${order.status}". Cannot release yet.`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      setScanResult({ ok: false, message: entry.message, order });
    } else if (order.payment?.state !== 'paid') {
      entry = { id: code, result: 'unpaid', message: `#${code} has unpaid balance. Collect payment first.`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      setScanResult({ ok: false, message: entry.message, order });
    } else {
      /* Release the order */
      const r = updateOrder(order.id, { advanceIt: true });
      if (r?.ok === false) {
        entry = { id: code, result: 'error', message: r.error || 'Could not release order.', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setScanResult({ ok: false, message: entry.message });
      } else {
        entry = { id: code, result: 'released', message: `Released #${code} to ${order.customer}.`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setScanResult({ ok: true, message: entry.message, order });
        flash && flash(`Order #${code} released.`);
        setScanInput('');
      }
    }

    setScanHistory(h => [entry, ...h].slice(0, 10));
  }

  /* ── Release from table row ── */
  function releaseOrder(e, order) {
    e.stopPropagation();
    const r = updateOrder(order.id, { advanceIt: true });
    if (r?.ok !== false) flash && flash(`Order #${order.id} released.`);
  }

  /* ── Status pill ── */
  function pill(status) {
    if (status === 'Ready for Pickup') return { bg: '#EDE9FE', fg: '#5B21B6' };
    if (status === 'Released')         return { bg: '#D1FAE5', fg: '#065F46' };
    return { bg: '#F3F4F6', fg: '#374151' };
  }

  /* ── Render ── */
  return (
    <div className="st-pickup-page">
      <div className="st-page-head">
        <div>
          <h1 className="st-page-title">Pickup</h1>
          <p className="st-page-sub">Scan QR code or enter order ID to release orders</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="st-pickup-cards">
        <div className="st-pickup-card">
          <div className="st-pickup-card-label">Waiting for Pickup</div>
          <div className="st-pickup-card-value">{pickupOrders.length}</div>
        </div>
        <div className="st-pickup-card">
          <div className="st-pickup-card-label">Released Today</div>
          <div className="st-pickup-card-value">
            {deliveredOrders.filter(o => {
              const d = new Date(o.releasedAt || o.updatedAt);
              return d.toDateString() === new Date().toDateString();
            }).length}
          </div>
        </div>
        <div className="st-pickup-card">
          <div className="st-pickup-card-label">Total Released</div>
          <div className="st-pickup-card-value">{deliveredOrders.length}</div>
        </div>
      </div>

      {/* Scan area */}
      <div className="st-scan-box">
        <div className="st-scan-header">
          <QrIcon />
          <div>
            <div className="st-scan-title">Scan or Enter Order ID</div>
            <div className="st-scan-sub">Type the order ID or use a barcode scanner</div>
          </div>
        </div>

        <div className="st-scan-input-row">
          <input
            type="text"
            className="st-scan-input"
            placeholder="e.g. WI-LX3K9A or LG-2001"
            value={scanInput}
            onChange={e => { setScanInput(e.target.value); setScanResult(null); }}
            onKeyDown={e => e.key === 'Enter' && handleScan()}
            aria-label="Order ID"
            maxLength={40}
            autoComplete="off"
          />
          <button
            type="button"
            className="st-btn-primary"
            disabled={!scanInput.trim() || scanning}
            onClick={() => handleScan()}
          >
            Release
          </button>
        </div>

        {scanResult && (
          <div className={`st-scan-result${scanResult.ok ? ' st-scan-result--ok' : ' st-scan-result--err'}`} role="alert">
            {scanResult.ok ? <TickIcon /> : <WarnIcon />}
            {scanResult.message}
          </div>
        )}
      </div>

      {/* Scan history */}
      {scanHistory.length > 0 && (
        <div className="st-scan-history">
          <div className="st-scan-history-title">Recent scans</div>
          {scanHistory.map((h, i) => (
            <div key={i} className={`st-scan-history-row${h.result === 'released' ? ' st-scan-history-row--ok' : ' st-scan-history-row--err'}`}>
              <span className="st-scan-history-id">#{h.id}</span>
              <span className="st-scan-history-msg">{h.message}</span>
              <span className="st-scan-history-time">{h.time}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="st-tabs" role="tablist" aria-label="Pickup view">
        {[
          { key: 'pickups',   label: `Waiting (${pickupOrders.length})` },
          { key: 'delivered', label: `Released (${deliveredOrders.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`st-tab${activeTab === tab.key ? ' st-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {(activeTab === 'pickups' ? pickupOrders : deliveredOrders).length === 0 ? (
        <div className="st-empty">
          <QrIcon style={{ opacity: 0.3, width: 48, height: 48 }} />
          <p>No orders in this list</p>
        </div>
      ) : (
        <div className="st-table-wrap">
          <table className="st-table" aria-label="Pickup list">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Contact</th>
                <th>Status</th>
                {activeTab === 'pickups' && <th className="st-th-act">Action</th>}
              </tr>
            </thead>
            <tbody>
              {(activeTab === 'pickups' ? pickupOrders : deliveredOrders).map(o => {
                const p = pill(o.status);
                return (
                  <tr key={o.id} className="st-tr">
                    <td className="st-td-id">{o.id}</td>
                    <td>{o.customer}</td>
                    <td className="st-td-muted">{o.phone || '—'}</td>
                    <td>
                      <span className="st-pill" style={{ background: p.bg, color: p.fg }}>{o.status}</span>
                    </td>
                    {activeTab === 'pickups' && (
                      <td className="st-td-act">
                        <button type="button" className="st-btn-primary-sm" onClick={e => releaseOrder(e, o)}>
                          Release
                        </button>
                      </td>
                    )}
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

/* ── Icons ── */
const QrIcon   = ({ style }) => <svg style={style} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>;
const TickIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>;
const WarnIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
