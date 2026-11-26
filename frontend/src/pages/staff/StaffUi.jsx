import React from 'react';

export function StatusPill({ status }) { return <span className={`status-pill ${status.toLowerCase().replaceAll(' ', '-')}`}><i />{status}</span>; }
export function PanelHeading({ title, subtitle, action, onAction }) { return <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <button className="text-link" onClick={onAction}>{action} &nbsp;→</button>}</div>; }
export function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>; }
export function SearchBox({ value, onChange, placeholder = 'Search by order ID or customer name...' }) { return <label className="search-box"><span>⌕</span><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}/><kbd>⌘ K</kbd></label>; }
export function Metric({ icon, tone, label, value, note }) { return <div className="metric-card"><span className={`metric-icon ${tone}`}>{icon}</span><span className="metric-label">{label}</span><strong>{value}</strong><small className={note.startsWith('↑') ? 'positive-note' : ''}>{note}</small></div>; }
export function Legend({ color, label, count }) { return <div className="legend-row"><i className={color}/><span>{label}</span><b>{count}</b></div>; }
export function QuickAction({ icon, label, tone, onClick }) { return <button className="quick-action" onClick={onClick}><span className={`quick-icon ${tone}`}>{icon}</span><b>{label}</b><span className="quick-arrow">↗</span></button>; }
