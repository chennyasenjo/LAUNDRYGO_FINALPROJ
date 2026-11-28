import React from 'react';
import Icon from './Icon';

/**
 * Map admin-service status strings to the CSS modifier classes
 * that staff.css already knows about.
 */
const STATUS_CLASS = {
  'Pending Approval': 'pending',
  'Received':         'accepted',
  'Weighed':          'processing',
  'Paid':             'processing',
  'Washing':          'processing',
  'Drying':           'processing',
  'Folding':          'processing',
  'Ready for Pickup': 'ready',
  'Released':         'completed',
  'Rejected':         'rejected',
};

/**
 * Human-readable short label shown inside the pill.
 * "Pending Approval" is abbreviated to "Pending" so it fits on small cards.
 */
const STATUS_LABEL = {
  'Pending Approval': 'Pending Approval',
  'Received':         'Received',
  'Weighed':          'Weighed',
  'Paid':             'Paid',
  'Washing':          'Washing',
  'Drying':           'Drying',
  'Folding':          'Folding',
  'Ready for Pickup': 'Ready for Pickup',
  'Released':         'Released',
  'Rejected':         'Rejected',
};

export function StatusPill({ status = '' }) {
  const cls   = STATUS_CLASS[status] ?? status.toLowerCase().replaceAll(' ', '-');
  const label = STATUS_LABEL[status] ?? status;
  return (
    <span className={`status-pill ${cls}`}>
      <i />
      {label}
    </span>
  );
}

export function PanelHeading({ title, subtitle, action, onAction }) {
  return (
    <div className="panel-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && (
        <button type="button" className="text-link" onClick={onAction}>
          {action}<Icon name="arrow" size={14} />
        </button>
      )}
    </div>
  );
}

export function PageHeading({ eyebrow, title, subtitle, action }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search by order ID or customer name...' }) {
  return (
    <label className="search-box" aria-label={placeholder}>
      <Icon name="search" size={16} />
      <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Metric({ icon, tone, label, value, note }) {
  return (
    <div className="metric-card" role="group" aria-label={`${label}: ${value}${note ? `. ${note}` : ''}`}>
      <span className={`metric-icon ${tone}`}><Icon name={icon} /></span>
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export function Legend({ color, label, count }) {
  return (
    <div className="legend-row">
      <i className={color} />
      <span>{label}</span>
      <b>{count}</b>
    </div>
  );
}

export function QuickAction({ icon, label, tone, onClick }) {
  return (
    <button type="button" className="quick-action" onClick={onClick}>
      <span className={`quick-icon ${tone}`}><Icon name={icon} /></span>
      <b>{label}</b>
      <Icon className="quick-arrow" name="arrow" size={15} />
    </button>
  );
}
