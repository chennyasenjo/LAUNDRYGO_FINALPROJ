import React, { useState } from 'react';
import { Icon as PictureIcon } from '../../components/shared/PortalIcon.jsx';

const photos = [
  { label: 'Wash, dry & fold', url: '/images/service-wash-fold.jpg' },
  { label: 'Wash, dry & press', url: '/images/service-wash-press.jpg' },
  { label: 'Heavy laundry', url: '/images/service-heavy-laundry.jpg' },
  { label: 'Comforters & curtains', url: '/images/service-comforters-curtains.jpg' },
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
    <div className="service-form-grab"/><button type="button" className="service-form-close" onClick={onClose} aria-label="Close"><PictureIcon name="x" size={18} /></button>
    <h2>{editing ? 'Edit Service' : 'Add New Service'}</h2>
    <div className="service-photo-preview">{photo ? <><PictureIcon name="shirt" size={32} hidden /><img src={photo} alt="Service photo preview" onError={event => { event.currentTarget.hidden = true; event.currentTarget.previousElementSibling.hidden = false; }} /></> : <PictureIcon name="shirt" size={32} />}<span>Photo Preview</span></div>
    <label className="service-field-label">SERVICE PHOTO</label>
    <div className="service-photo-tabs"><button type="button" className={photoMode === 'choose' ? 'selected' : ''} onClick={() => setPhotoMode('choose')}>Choose Photo</button><button type="button" className={photoMode === 'url' ? 'selected' : ''} onClick={() => setPhotoMode('url')}>Paste URL</button></div>
    {photoMode === 'choose' ? <div className="service-photo-options">{photos.map(option => <button type="button" className={photo === option.url ? 'selected' : ''} key={option.label} onClick={() => setPhoto(option.url)}><img src={option.url} alt="" onError={event => { event.currentTarget.hidden = true; }} /><span>{option.label}</span>{photo === option.url && <PictureIcon name="check" size={14} />}</button>)}</div> : <input className="service-form-input service-photo-url" type="url" value={photo} onChange={event => setPhoto(event.target.value)} placeholder="Paste an image URL" />}
    <label className="service-field-label" htmlFor="service-name">SERVICE NAME</label><input className="service-form-input" id="service-name" required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Wash, Dry & Fold" />
    <label className="service-field-label" htmlFor="service-price">PRICE PER KG (₱)</label><input className="service-form-input" id="service-price" required type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} placeholder="e.g. 50" />
    <label className="service-field-label" htmlFor="service-description">DESCRIPTION</label><textarea className="service-form-input service-description" id="service-description" required value={description} onChange={event => setDescription(event.target.value)} placeholder="Describe this laundry service" rows="3" />
    <button className="button button-primary service-save-button" type="submit">SAVE SERVICE</button>
  </form></div>;
}
