import { Icon } from './PortalIcon.jsx';
import { peso } from '../../services/adminService.js';

const ADD_ON_PRESENTATION = [
  {
    match: /conditioner|downy|softener/i,
    title: 'Fabric conditioner / Downy',
    description: 'Softens fabrics and leaves a fresh, lasting scent.',
    icon: 'wind',
    image: '/images/refreshener.jpg',
    imageFit: 'contain',
  },
  {
    match: /extra.?rinse|rinse/i,
    title: 'Extra rinse',
    description: 'Thorough second rinse for sensitive skin or heavy loads.',
    icon: 'waves',
    image: '/images/extra%20rinse.jpg',
    imageFit: 'cover',
  },
  {
    match: /stain/i,
    title: 'Stain treatment',
    description: 'Targeted pre-wash spot treatment for tough stains.',
    icon: 'shield-check',
    image: '/images/stain%20treatment.jpg',
    imageFit: 'cover',
  },
];

function getPresentation(addOn) {
  const searchText = `${addOn.name || ''} ${addOn.code || ''}`;
  return ADD_ON_PRESENTATION.find(item => item.match.test(searchText)) || {
    title: addOn.name,
    description: 'An optional extra for your laundry order.',
    icon: 'sparkles',
    image: '',
    imageFit: 'cover',
  };
}

export default function AddOnCards({ items = [] }) {
  return (
    <div className="laundry-addon-grid">
      {items.map(addOn => {
        const presentation = getPresentation(addOn);
        return (
          <article className="laundry-addon-card" key={addOn.id}>
            <div className="laundry-addon-card-media">
              {presentation.image && (
                <img
                  className={`laundry-addon-card-image is-${presentation.imageFit}`}
                  src={presentation.image}
                  alt=""
                  loading="lazy"
                  onError={event => event.currentTarget.remove()}
                />
              )}
            </div>
            <div className="laundry-addon-card-body">
              <div className="laundry-addon-card-heading">
                <span className="laundry-addon-card-icon" aria-hidden="true">
                  <Icon name={presentation.icon} size={21} scale={1} />
                </span>
                <div className="laundry-addon-card-copy">
                  <h4>{presentation.title}</h4>
                  <p>{presentation.description}</p>
                </div>
              </div>
              <span className="laundry-addon-card-status">Active</span>
            </div>
            <div className="laundry-addon-card-price">
              <strong>{peso(addOn.pricePerLoad)}</strong>
              <span>/load</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
