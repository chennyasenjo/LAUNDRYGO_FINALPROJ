import AddOnCards from "../../components/shared/AddOnCards.jsx";
import useCustomerCatalog from "../../hooks/useCustomerCatalog.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import { peso } from "../../services/adminService.js";
import { resolveApiUrl } from "../../services/api.js";
import { getServicePicture, Icon, Pill } from "../admin/AdminUI.jsx";

export default function ServicesCatalog() {
  const { services, addOns, loading, error } = useCustomerCatalog();
  const {
    settings,
    loading: settingsLoading,
    error: settingsError,
  } = usePublicShopSettings();
  const minimumWeightKg = settings?.bookingRules?.minimumOrderKg;

  return (
    <section className="st-page st-services-page" aria-label="Services and pricing">
      <div className="ad st-services-admin-context">
        <div className="ad-page admin-services-page">
          <section aria-labelledby="staff-services-heading">
            <div className="ad-addon-section-heading">
              <div>
                <h2 id="staff-services-heading">Services &amp; Pricing</h2>
                <p>Active services available for customer bookings.</p>
              </div>
            </div>

            {error && <p className="ad-notice error" role="alert">{error}</p>}
            {settingsError && (
              <p className="ad-notice error" role="alert">
                Minimum weight could not be loaded: {settingsError}
              </p>
            )}
            {loading ? (
              <p className="ad-notice" role="status">Loading services…</p>
            ) : services.length ? (
              <div className="ad-services">
                {services.map(service => {
                  const servicePresentation = getServicePicture(service.name);
                  const image = service.photoUrl
                    ? resolveApiUrl(service.photoUrl)
                    : servicePresentation.photo;
                  return (
                    <article className="ad-card ad-service" key={service.id}>
                      <div className="ad-service-photo" aria-hidden="true">
                        <Icon name={servicePresentation.icon || "shirt"} size={32} />
                        {image && (
                          <img
                            src={image}
                            alt=""
                            loading="lazy"
                            onError={event => event.currentTarget.remove()}
                          />
                        )}
                      </div>
                      <div className="ad-service-body">
                        <div className="ad-service-top">
                          <h3>{service.name}</h3>
                          <div className="ad-service-status">
                            <Pill tone={service.isActive ? "green" : "gray"}>
                              {service.isActive ? "Active" : "Inactive"}
                            </Pill>
                          </div>
                        </div>
                        <p className="ad-service-description">
                          {service.description || "No description available."}
                        </p>
                        <div className="ad-service-price-row">
                          <div>
                            <span className="ad-service-price">{peso(service.pricePerKg)}/kg</span>
                            <span className="ad-service-minimum">
                              {settingsLoading
                                ? "Loading minimum weight…"
                                : minimumWeightKg != null
                                  ? `Minimum ${Number(minimumWeightKg)} kg`
                                  : "Minimum weight not configured"}
                            </span>
                          </div>
                        </div>
                        <div className="ad-service-included">
                          <h4>Included</h4>
                          <div>
                            <Icon name="check" size={15} />
                            <span>{service.description || "No service details provided."}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : error ? null : (
              <p className="ad-notice">There are no active services right now.</p>
            )}
          </section>

          <section className="ad-addon-section" aria-labelledby="staff-addons-heading">
            <div className="ad-addon-section-heading">
              <div>
                <h2 id="staff-addons-heading">Add-ons</h2>
                <p>Optional laundry extras and their per-load prices.</p>
              </div>
            </div>
            {loading ? (
              <p className="ad-notice" role="status">Loading add-ons…</p>
            ) : addOns.length ? (
              <AddOnCards items={addOns} />
            ) : error ? null : (
              <p className="ad-notice">There are no active add-ons right now.</p>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
