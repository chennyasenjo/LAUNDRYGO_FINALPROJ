import { useMemo, useState } from 'react';
import { peso } from '../../services/adminService.js';
import AddOnCards from '../../components/shared/AddOnCards.jsx';
import useCustomerCatalog from '../../hooks/useCustomerCatalog.js';
import usePublicShopSettings from '../../hooks/usePublicShopSettings.js';
import { getServicePicture, Icon, Pill } from '../admin/AdminUI.jsx';

export default function ServicesPrices({ services: localServices = [], me }) {
  const { services: serverServices, addOns, loading, error } = useCustomerCatalog();
  const { settings, loading: settingsLoading, error: settingsError } = usePublicShopSettings();
  const [query, setQuery] = useState('');
  const search = query.trim().toLocaleLowerCase();
  const activeServices = me?.serverAuth
    ? serverServices
    : localServices.filter(service => service.active);
  const visibleServices = useMemo(() => activeServices.filter(service =>
    `${service.name} ${service.description || ''}`.toLocaleLowerCase().includes(search)
  ), [activeServices, search]);
  const visibleAddOns = useMemo(() => addOns.filter(addOn =>
    `${addOn.name} ${addOn.code || ''}`.toLocaleLowerCase().includes(search)
  ), [addOns, search]);
  const minimumWeightKg = settings?.bookingRules?.minimumOrderKg;

  return (
    <section className="st-page st-services-page" aria-label="Services and prices">
      <div className="st-services-toolbar">
        <div>
          <p className="st-eyebrow">CURRENT RATE SHEET</p>
          <h2>Active services and add-ons</h2>
          <p>Check current rates and turnaround estimates for counter inquiries.</p>
        </div>
        <span className="st-services-view-only"><Icon name="eye" size={15} />View only</span>
      </div>

      <label className="st-search st-services-search">
        <span className="st-sr-only">Search services and add-ons</span>
        <Icon name="search" size={18} />
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Search services or add-ons"
        />
      </label>

      {error && <p className="st-inline-error" role="alert">{error}</p>}
      {settingsError && <p className="st-inline-error" role="alert">Minimum weight could not be loaded: {settingsError}</p>}
      {loading && <p className="st-card st-empty-message" role="status">Loading current services and add-ons…</p>}

      {!loading && (
        <div className="laundry-catalog-layout">
          <section className="st-services-section laundry-catalog-services" aria-labelledby="st-services-heading">
            <div className="st-services-section-heading">
              <div>
                <h3 id="st-services-heading">Laundry services</h3>
                <p>{visibleServices.length} active {visibleServices.length === 1 ? 'service' : 'services'}</p>
              </div>
              <span className="st-services-live"><i aria-hidden="true" />Live rates</span>
            </div>

            {visibleServices.length ? (
              <div className="ad st-services-admin-context">
                <div className="ad-page admin-services-page">
                  <div className="ad-services">
                    {visibleServices.map(service => (
                      <article className={`ad-card ad-service${service.active === false ? ' is-off' : ''}`} key={service.id}>
                        <ServicePhoto name={service.name} photo={service.photo || ''} />
                        <div className="ad-service-body">
                          <div className="ad-service-top">
                            <h3>{service.name}</h3>
                            <div className="ad-service-status"><Pill tone="green">Active</Pill></div>
                          </div>
                          <div className="ad-service-price-row">
                            <span className="ad-service-price">{peso(service.pricePerKg)}/kg</span>
                            <span className="ad-service-minimum">
                              Min {settingsLoading ? '…' : minimumWeightKg ?? 0.5} kg · {(service.est || (service.turnaroundHours != null ? `${service.turnaroundHours} hours` : 'Turnaround varies')).replace(/\s*hours?/i, 'h').replace(/\s*days?/i, 'd')}
                            </span>
                          </div>
                          <p className="ad-service-description">{service.description}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="st-card st-empty-message">
                {search ? 'No services match your search.' : 'No active services are available right now.'}
              </p>
            )}
          </section>

          <section className="st-services-section laundry-catalog-addons" aria-labelledby="st-addons-heading">
            <div className="st-services-section-heading">
              <div>
                <h3 id="st-addons-heading">Available add-ons</h3>
                <p>Optional extras priced per load.</p>
              </div>
            </div>
            {visibleAddOns.length ? (
              <AddOnCards items={visibleAddOns} />
            ) : (
              <p className="st-card st-empty-message">
                {search ? 'No add-ons match your search.' : 'No active add-ons are available right now.'}
              </p>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function ServicePhoto({ name = '', photo = '' }) {
  const { icon, photo: defaultPhoto } = getServicePicture(name);
  const image = photo || defaultPhoto;
  return (
    <div className={`ad-service-photo${image ? '' : ' ad-service-photo-empty'}`} aria-hidden="true">
      <Icon name={icon || 'shirt'} size={32} scale={1} />
      {image && <img src={image} alt="" loading="lazy" onError={event => event.currentTarget.remove()} />}
    </div>
  );
}
