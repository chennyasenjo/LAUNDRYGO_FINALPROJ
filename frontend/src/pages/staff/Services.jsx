import React, { useState } from 'react';
import ServiceForm from './ServiceForm';
import { Icon as PictureIcon } from '../../components/shared/PortalIcon.jsx';

export default function Services({ services, setServices, flash }) {
  const [formService, setFormService] = useState(undefined);
  const toggle = name => setServices(current => current.map(service => service.name === name ? { ...service, active: !service.active } : service));
  const save = service => {
    setServices(current => service.id
      ? current.map(item => item.id === service.id ? service : item)
      : [...current, { ...service, id: `service-${Date.now()}`, active: true, color: 'blue' }]);
    setFormService(undefined);
    flash(service.id ? 'Service updated successfully.' : 'Service added successfully.');
  };

  return <div className="services-page">
    <header className="services-appbar"><div className="services-appbar-top"><div className="services-brand"><PictureIcon name="brand" size={23} /><b>LaundryGo</b></div><div className="services-appbar-actions"><button onClick={() => setFormService(null)}><PictureIcon name="plus" size={17} /> Add</button><button aria-label="Notifications"><PictureIcon name="bell" size={18} /></button><button className="services-owner">ST</button></div></div><div className="services-heading-mobile"><b>Services & Pricing</b><small>{services.filter(service => service.active).length} active services</small></div></header>
    <div className="services-heading-desktop"><div><span className="eyebrow">YOUR OFFERINGS</span><h1>Services & Pricing</h1><p>Manage the services and prices customers see when they book.</p></div><button className="button button-primary" onClick={() => setFormService(null)}><PictureIcon name="plus" size={17} /> Add New Service</button></div>
    <div className="service-list">{services.map((service, index) => <article className={`service-row ${service.active ? '' : 'service-row-inactive'}`} key={service.id || `${service.name}-${index}`}>
      <div className="service-row-photo" role="img" aria-label={`${service.name} service icon`}><PictureIcon name="shirt" size={24} /></div>
      <div className="service-row-content"><div className="service-row-title"><h2>{service.name}</h2><b className="service-row-price">₱{service.price}<small>/kg</small></b></div><p>{service.description}</p><div className="service-row-actions"><button className="service-edit-button" onClick={() => setFormService(service)}>EDIT</button><button className="service-deactivate-button" onClick={() => toggle(service.name)}>{service.active ? 'DEACTIVATE' : 'ACTIVATE'}</button></div></div>
    </article>)}</div>
    {formService !== undefined && <ServiceForm service={formService} onClose={() => setFormService(undefined)} onSave={save} />}
  </div>;
}
