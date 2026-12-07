import { Icon } from './PortalIcon.jsx';
import { peso } from '../../services/adminService.js';
import '../../styles/addon-cards.css';

const ADD_ON_PRESENTATION = [
  {
    match: /conditioner|downy|softener/i,
    description: 'Softens fabrics and leaves a fresh, lasting scent.',
    icon: 'wind',
  },
  {
    match: /extra.?rinse|rinse/i,
    description: 'Thorough second rinse for sensitive skin or heavy loads.',
    icon: 'waves',
  },
  {
    match: /stain/i,
    description: 'Targeted pre-wash spot treatment for tough stains.',
    icon: 'shield-check',
  },
];

function getPresentation(addOn) {
  const searchText = `${addOn.name || ''} ${addOn.code || ''}`;
  return ADD_ON_PRESENTATION.find(item => item.match.test(searchText)) || {
    description: 'An optional extra for your laundry order.',
    icon: 'sparkles',
  };
}

export default function AddOnCards({ items = [], onEdit, onToggle, onDelete }) {
  const canManage = typeof onEdit === 'function'
    && typeof onToggle === 'function'
    && typeof onDelete === 'function';

  return (
    <div className="laundry-addon-grid">
      {items.map(addOn => {
        const presentation = getPresentation(addOn);
        const isActive = addOn.isActive !== false;
        return (
          <article className={`laundry-addon-card${isActive ? '' : ' is-inactive'}`} key={addOn.id}>
            <div className="laundry-addon-card-heading">
              <span className="laundry-addon-card-icon" aria-hidden="true">
                <Icon name={presentation.icon} size={21} scale={1} />
              </span>
              <div className="laundry-addon-card-copy">
                <h4>{addOn.name}</h4>
                <p>{addOn.description || presentation.description}</p>
              </div>
              <span className={`laundry-addon-card-status${isActive ? ' is-active' : ''}`}>
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="laundry-addon-card-footer">
              <div className="laundry-addon-card-price">
                <strong>{peso(addOn.pricePerLoad)}</strong>
                <span>/{addOn.unit || 'load'}</span>
              </div>
              {canManage && (
                <div className="laundry-addon-card-actions">
                  <button type="button" className="laundry-addon-action" onClick={() => onEdit(addOn)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className={`laundry-addon-action${isActive ? ' is-danger' : ' is-primary'}`}
                    onClick={() => onToggle(addOn, !isActive)}
                  >
                    {isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    className="laundry-addon-action is-danger"
                    onClick={() => onDelete(addOn)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
