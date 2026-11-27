import React, { useState } from 'react';

const photos = [
  { label: 'Folded Laundry', url: 'https://images.unsplash.com/photo-1604176354204-9268737828e4?auto=format&fit=crop&w=760&q=85' },
  { label: 'Fresh Laundry', url: 'https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=760&q=85' },
  { label: 'Laundry Machines', url: 'https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=760&q=85' },
  { label: 'Folded Bedding', url: 'https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?auto=format&fit=crop&w=760&q=85' },
];

export default function ServiceForm({ service, onClose, onSave }) {
  const editing = Boolean(service);
  const [photoMode, setPhotoMode] = useState('choose');
  const [photo, setPhoto] = useState(service?.photo || photos[0].url);
  const [name, setName] = useState(service?.name || '');
  const [price, setPrice] = useState(service?.price ?? '');
  const [description, setDescription] = useState(service?.description || '');

  const submit = event => {
    event.preventDefault();
    onSave({ ...service, id: service?.id, name: name.trim(), price: Number(price), description: description.trim(), photo, active: service?.active ?? true });
  };

  return <div className="service-form-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><form className="service-form-modal" onSubmit={submit}>
    <div className="service-form-grab"/><button type="button" className="service-form-close" onClick={onClose} aria-label="Close">×</button>
    <h2>{editing ? 'Edit Service' : 'Add New Service'}</h2>
    <div className="service-photo-preview"><img src={photo || '/images/laundry.png'} alt="Service photo preview" onError={event => { event.currentTarget.src = '/images/laundry.png'; }} /><span>Photo Preview</span></div>
    <label className="service-field-label">SERVICE PHOTO</label>
    <div className="service-photo-tabs"><button type="button" className={photoMode === 'choose' ? 'selected' : ''} onClick={() => setPhotoMode('choose')}>Choose Photo</button><button type="button" className={photoMode === 'url' ? 'selected' : ''} onClick={() => setPhotoMode('url')}>Paste URL</button></div>
    {photoMode === 'choose' ? <div className="service-photo-options">{photos.map(option => <button type="button" className={photo === option.url ? 'selected' : ''} key={option.label} onClick={() => setPhoto(option.url)}><img src={option.url} alt="" onError={event => { event.currentTarget.src = '/images/laundry.png'; }} /><span>{option.label}</span>{photo === option.url && <i>✓</i>}</button>)}</div> : <input className="service-form-input service-photo-url" type="url" value={photo} onChange={event => setPhoto(event.target.value)} placeholder="Paste an image URL" />}
    <label className="service-field-label" htmlFor="service-name">SERVICE NAME</label><input className="service-form-input" id="service-name" required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Wash, Dry & Fold" />
    <label className="service-field-label" htmlFor="service-price">PRICE PER KG (₱)</label><input className="service-form-input" id="service-price" required type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} placeholder="e.g. 50" />
    <label className="service-field-label" htmlFor="service-description">DESCRIPTION</label><textarea className="service-form-input service-description" id="service-description" required value={description} onChange={event => setDescription(event.target.value)} placeholder="Describe this laundry service" rows="3" />
    <button className="button button-primary service-save-button" type="submit">SAVE SERVICE</button>
  </form></div>;
}
