import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { getServices, peso } from "../../services/adminService.js";
import { useStore } from "../admin/AdminUI.jsx";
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

function defaultServicePhoto(service) {
  const name = service.name.toLowerCase();
  if (name.includes("comforter") || name.includes("curtain")) {
    return "/images/service-comforters-curtains.jpg";
  }
  if (name.includes("heavy")) return "/images/service-heavy-laundry.jpg";
  if (name.includes("press")) return "/images/service-wash-press.jpg";
  return "/images/service-wash-fold.jpg";
}

function defaultServiceIcon(service) {
  const name = service.name.toLowerCase();
  if (name.includes("comforter") || name.includes("curtain")) return "blanket";
  if (name.includes("heavy")) return "heavy";
  if (name.includes("press")) return "press";
  return ICON_MAP[service.id] || "fold";
}

function ServiceCard({ service, index, navigate }) {
  const [imageFailed, setImageFailed] = useState(false);
  const fallbackImage = defaultServicePhoto(service);

  return (
    <motion.article
      className="service-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
    >
      <div className="service-card__media">
        {imageFailed ? (
          <div
            className="service-card__image-fallback"
            role="img"
            aria-label={`${service.name} photo placeholder`}
          >
            <PictureIcon name={service.icon} size={48} />
          </div>
        ) : (
          <img
            className="service-card__image"
            src={service.image}
            alt={service.imageAlt}
            loading="lazy"
            decoding="async"
            onError={(event) => {
              if (!event.currentTarget.dataset.fallbackApplied && service.image !== fallbackImage) {
                event.currentTarget.dataset.fallbackApplied = "true";
                event.currentTarget.src = fallbackImage;
                return;
              }
              setImageFailed(true);
            }}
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
  const serviceRecords = useStore(getServices);
  const services = useMemo(() => serviceRecords.filter(service => service.active).map(service => {
    const icon = defaultServiceIcon(service);
    return {
      ...service,
      icon,
      price: service.pricePerKg,
      priceLabel: `${peso(service.pricePerKg)}/kg`,
      minWeight: 0.5,
      turnaround: service.est || "Turnaround varies",
      included: [service.description].filter(Boolean),
      image: service.photo || defaultServicePhoto(service),
      imageAlt: `${service.name} service`,
    };
  }), [serviceRecords]);

  return (
    <CustomerLayout>
      <div className="services-page">
        <CustomerPageHeader
          title="Our services"
          subtitle="Clear pricing for every kind of laundry"
        />

        <main className="services-page__content">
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
