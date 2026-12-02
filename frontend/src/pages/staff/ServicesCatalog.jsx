import { useEffect, useState } from 'react';
import { apiRequest, resolveApiUrl } from '../../services/api.js';
import { peso } from '../../services/adminService.js';
import { getServicePicture } from '../admin/AdminUI.jsx';
import Icon from './Icon.jsx';

export default function ServicesCatalog() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadServices = async () => {
      try {
        const catalog = await apiRequest('/api/services', { cache: 'no-store' });
        if (active) {
          setServices(catalog);
          setError('');
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Services could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadServices();
    window.addEventListener('focus', loadServices);
    window.addEventListener('lg-catalog-updated', loadServices);
    return () => {
      active = false;
      window.removeEventListener('focus', loadServices);
      window.removeEventListener('lg-catalog-updated', loadServices);
    };
  }, []);

  return (
    <section className="st-page st-services-page">
      <div className="st-services-heading">
        <div>
          <p className="st-eyebrow">CUSTOMER CATALOG</p>
          <h2>Services &amp; Pricing</h2>
          <p className="st-muted">These active services are available for customer bookings.</p>
        </div>
        <span className="st-services-count">{services.length} available</span>
      </div>

      {error && <p className="st-inline-error" role="alert">{error}</p>}
      {loading ? (
        <p className="st-card st-empty-message" role="status">Loading services…</p>
      ) : services.length === 0 && !error ? (
        <p className="st-card st-empty-message">There are no active services right now.</p>
      ) : (
        <div className="st-services-grid">
          {services.map(service => {
            const photo = service.photoUrl
              ? resolveApiUrl(service.photoUrl)
              : getServicePicture(service.name).photo;
            return (
              <article className="st-service-card" key={service.id}>
                <div className="st-service-photo" aria-hidden="true">
                  <Icon name="services" size={30} />
                  {photo && (
                    <img
                      src={photo}
                      alt=""
                      loading="lazy"
                      onError={event => event.currentTarget.remove()}
                    />
                  )}
                </div>
                <div className="st-service-info">
                  <div className="st-service-title">
                    <h3>{service.name}</h3>
                    <strong>{peso(service.pricePerKg)}<small>/kg</small></strong>
                  </div>
                  <p>{service.description || 'No description available.'}</p>
                  <span className="st-service-turnaround">
                    <Icon name="clock" size={15} />
                    {service.turnaroundHours ? `${service.turnaroundHours} hours` : 'Turnaround varies'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

    </section>
  );
}
