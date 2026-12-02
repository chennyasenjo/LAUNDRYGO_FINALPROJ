import { useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import { getServicePicture } from "../admin/AdminUI.jsx";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { peso } from "../../services/adminService.js";
import { resolveApiUrl } from "../../services/api.js";
import useCustomerCatalog from "../../hooks/useCustomerCatalog.js";
import useCustomerSession from "../../hooks/useCustomerSession.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import "./ServicesNew.css";

const ICON_MAP = {
  "wash-dry-fold": "fold",
  "wash-dry-press": "press",
  "heavy-laundry": "heavy",
  "comforter-curtains": "blanket",
};

const PROCESS_STEPS = [
  { label: "Book", icon: "calendar" },
  { label: "We pick up and weigh", icon: "scale" },
  { label: "We clean", icon: "wash-machine" },
  { label: "Pick up or delivery", icon: "package" },
];

function defaultServiceIcon(service) {
  const name = service.name.toLowerCase();
  if (name.includes("comforter") || name.includes("curtain")) return "blanket";
  if (name.includes("heavy")) return "heavy";
  if (name.includes("press")) return "press";
  return ICON_MAP[service.id] || "fold";
}

function ServiceCard({ service, index, navigate }) {
  return (
    <motion.article
      className="service-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
    >
      <div className="service-card__media">
        <div className="service-card__image-fallback" aria-hidden="true">
          <PictureIcon name={service.icon} size={48} />
        </div>
        {service.photo && (
          <img
            className="service-card__image"
            src={service.photo}
            alt=""
            loading="lazy"
            onError={(event) => event.currentTarget.remove()}
          />
        )}

        {service.badge && (
          <span className="service-card__badge">{service.badge}</span>
        )}
      </div>

      <div className="service-card__body">
        <div className="service-card__heading">
          <h2>{service.name}</h2>
          <p title={service.description}>{service.description}</p>
        </div>

        <div className="service-card__price-row">
          <div>
            <p className="service-card__price">{service.priceLabel}</p>
            <p className="service-card__minimum">
              Minimum {service.minWeight} kg
            </p>
          </div>
          <span className="service-card__turnaround">
            <PictureIcon name="clock" size={15} />
            {service.turnaround}
          </span>
        </div>

        <div className="service-card__included">
          <h3>Included</h3>
          <ul>
            {service.included.map((item) => (
              <li key={item}>
                <PictureIcon name="check" size={16} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          className="service-card__book"
          onClick={() =>
            navigate("/book", { state: { serviceId: service.id } })
          }
        >
          <span>Book this service</span>
          <PictureIcon name="arrowright" size={17} />
        </button>
      </div>
    </motion.article>
  );
}

export default function ServicesNew() {
  const navigate = useNavigate();
  const {
    services: serviceRecords,
    loading: catalogLoading,
    error: catalogError,
  } = useCustomerCatalog();
  const { customer } = useCustomerSession();
  const { settings: shopSettings } = usePublicShopSettings();
  const minimumWeight = Number(shopSettings?.bookingRules?.minimumOrderKg || 0.5);
  const services = useMemo(() => serviceRecords.map(service => {
    const record = {
      ...service,
      id: service.code,
      pricePerKg: Number(service.pricePerKg),
      est: service.turnaroundHours ? `${service.turnaroundHours} hours` : "",
    };
    const icon = defaultServiceIcon(record);
    const photo = service.photoUrl
      ? resolveApiUrl(service.photoUrl)
      : getServicePicture(service.name).photo;
    return {
      ...record,
      icon,
      photo,
      price: service.pricePerKg,
      priceLabel: `${peso(service.pricePerKg)}/kg`,
      minWeight: minimumWeight,
      turnaround: record.est || "Turnaround varies",
      included: [service.description].filter(Boolean),
    };
  }), [minimumWeight, serviceRecords]);

  return (
    <CustomerLayout>
      <div className="services-page">
        <CustomerPageHeader
          title="Our services"
          subtitle={[
            "Clear pricing for every kind of laundry",
            shopSettings?.address || shopSettings?.location,
          ].filter(Boolean).join(" · ")}
          userName={customer?.name || ""}
          showBookNow={false}
        />

        <main className="services-page__content">
          {catalogError && <p className="services-catalog-error" role="alert">{catalogError}</p>}
          {catalogLoading && services.length === 0 && (
            <p className="services-catalog-loading" role="status">Loading available services…</p>
          )}
          <section className="services-grid" aria-label="Laundry services">
            {services.map((service, index) => (
              <ServiceCard
                key={service.id}
                service={service}
                index={index}
                navigate={navigate}
              />
            ))}
          </section>

          <p className="services-pricing-note">
            Final price is based on the weighed laundry. Estimated totals may
            change after weighing.
          </p>

          <section
            className="services-process"
            aria-labelledby="services-process-title"
          >
            <h2 id="services-process-title">How it works</h2>
            <ol>
              {PROCESS_STEPS.map(({ label, icon }) => (
                <li key={label}>
                  <PictureIcon name={icon} size={18} className="services-process__icon" />
                  <span>{label}</span>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
    </CustomerLayout>
  );
}
