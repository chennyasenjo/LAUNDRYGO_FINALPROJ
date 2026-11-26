import React from 'react';

export function StatusPill({ status }) { return <span className={`status-pill ${status.toLowerCase().replaceAll(' ', '-')}`}><i />{status}</span>; }
export function PanelHeading({ title, subtitle, action, onAction }) { return <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <button className="text-link" onClick={onAction}>{action} &nbsp;→</button>}</div>; }
export function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>; }
export function SearchBox({ value, onChange, placeholder = 'Search by order ID or customer name...' }) { return <label className="search-box"><span>⌕</span><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}/><kbd>⌘ K</kbd></label>; }
