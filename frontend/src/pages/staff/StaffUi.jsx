import React from 'react';
import Icon from './Icon';

export function StatusPill({ status }) { return <span className={`status-pill ${status.toLowerCase().replaceAll(' ', '-')}`}><i />{status}</span>; }
export function PanelHeading({ title, subtitle, action, onAction }) { return <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <button className="text-link" onClick={onAction}>{action}<Icon name="arrow" size={14}/></button>}</div>; }
export function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>; }
export function SearchBox({ value, onChange, placeholder = 'Search by order ID or customer name...' }) { return <label className="search-box"><Icon name="search" size={16}/><input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder}/></label>; }
export function Metric({ icon, tone, label, value, note }) { return <div className="metric-card"><span className={`metric-icon ${tone}`}><Icon name={icon}/></span><span className="metric-label">{label}</span><strong>{value}</strong><small>{note}</small></div>; }
export function Legend({ color, label, count }) { return <div className="legend-row"><i className={color}/><span>{label}</span><b>{count}</b></div>; }
export function QuickAction({ icon, label, tone, onClick }) { return <button className="quick-action" onClick={onClick}><span className={`quick-icon ${tone}`}><Icon name={icon}/></span><b>{label}</b><Icon className="quick-arrow" name="arrow" size={15}/></button>; }
