import React from 'react';
import { PageHeading } from './StaffUi';

const preferences = [['⌂','Business information','Shop name, address, and opening hours'],['♧','Notifications','Choose how you receive order updates'],['▣','Account security','Password and sign-in settings'],['ⓘ','Help & support','Get help with LaundryGo']];
export default function Settings({ flash }) {
  return <><PageHeading eyebrow="SHOP PREFERENCES" title="More" subtitle="Manage your shop account and preferences." /><div className="settings-grid">{preferences.map(([icon,name,desc])=><button className="panel settings-row" key={name} onClick={() => flash(`${name} settings opened.`)}><span className="metric-icon blue">{icon}</span><span><b>{name}</b><small>{desc}</small></span><span className="quick-arrow">→</span></button>)}</div></>;
}
