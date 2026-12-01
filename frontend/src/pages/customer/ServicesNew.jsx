import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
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
  { label: "Book", description: "Choose a service and schedule.", icon: "calendar" },
  { label: "We pick up and weigh", description: "We weigh your laundry together.", icon: "scale" },
  { label: "We clean", description: "We wash and care for your clothes.", icon: "wash-machine" },
  { label: "Pick up or delivery", description: "Pick up or request delivery.", icon: "package" },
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

function ServiceCard({ service, index }) {
  const [imageFailed, setImageFailed] = useState(false);
  const fallbackImage = defaultServicePhoto(service);

  return (
    <Link
      className="service-card__link"
      to="/book"
      state={{ serviceId: service.id }}
      aria-label={`Book ${service.name}`}
    >
      <motion.article
        className="service-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: index * 0.06 }}
      >
      <div className={`service-card__media${service.id === "comforter-curtains" ? " service-card__media--landscape" : ""}`}>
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

      </div>
      </motion.article>
    </Link>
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
          title="Our Services"
          subtitle="Browse our laundry services & pricing"
          showBookNow={false}
        />

        <div className="services-page__content">
          <p className="services-browse-note">
            <span className="services-browse-note__icon" aria-hidden="true">
              <PictureIcon name="alert-circle" size={20} />
            </span>
            <span className="services-browse-note__copy">
              <strong>Browse only — no booking here</strong>
              <span>
                This page shows our services and prices. To place an order, use the Book Now button on the home screen.
              </span>
            </span>
          </p>
          <h2 className="services-section-label">Services &amp; Pricing</h2>
          <section className="services-grid" aria-label="Laundry services">
            {services.map((service, index) => (
              <ServiceCard
                key={service.id}
                service={service}
                index={index}
              />
            ))}
          </section>
          <button
            type="button"
            className="services-page__book-cta"
            onClick={() => navigate("/book")}
          >
            BOOK LAUNDRY NOW
          </button>

          <p className="services-pricing-note">
            Final price is based on the weighed laundry. Estimated totals may
            change after weighing.
          </p>

         <section
            className="services-process"
            aria-labelledby="services-process-title"
            style={{
              display: "block",
              width: "100%",
              maxWidth: "100%",
              overflow: "visible",
            }}
          >
            <div
              className="services-process__header"
              style={{ display: "block", width: "100%", marginBottom: "12px" }}
            >
              <span className="services-process__eyebrow">SIMPLE 4-STEP PROCESS</span>
              <h2 id="services-process-title">How it works</h2>
            </div>

            <ol
              className="services-process__list"
              style={{
                display: "flex",
                flexDirection: "column",
                width: "100%",
                padding: 0,
                margin: 0,
                listStyle: "none",
              }}
            >
              {PROCESS_STEPS.map(({ label, description, icon }, index) => (
                <li
                  key={label}
                  className="services-process__item"
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    width: "100%",
                    minWidth: 0,
                  }}
                >
                  <span className="services-process__number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="services-process__icon-wrap">
                    <PictureIcon name={icon} size={18} className="services-process__icon" />
                  </span>
                  <div
                    className="services-process__copy"
                    style={{
                      flex: "1 1 auto",
                      minWidth: 0,
                      width: "100%",
                      overflow: "visible",
                    }}
                  >
                    <strong>{label}</strong>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </CustomerLayout>
  );
}