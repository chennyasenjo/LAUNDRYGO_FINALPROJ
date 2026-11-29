import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  CalendarCheck2,
  Check,
  Clock3,
  PackageCheck,
  Scale,
  Shirt,
  Sparkles,
  WashingMachine,
} from "lucide-react";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import AnimatedIcon from "../../components/AnimatedIcon.jsx";
import { getServices, peso } from "../../services/adminService.js";
import { useStore } from "../admin/AdminUI.jsx";
import "./ServicesNew.css";

const ICON_MAP = {
  "wash-dry-fold": Sparkles,
  "wash-dry-press": Shirt,
  "heavy-laundry": BedDouble,
  "comforter-curtains": BedDouble,
};

const PROCESS_STEPS = [
  { label: "Book", icon: CalendarCheck2 },
  { label: "We pick up and weigh", icon: Scale },
  { label: "We clean", icon: WashingMachine },
  { label: "Pick up or delivery", icon: PackageCheck },
];

function ServiceCard({ service, index, navigate }) {
  const [failedImage, setFailedImage] = useState(null);
  const imageFailed = failedImage === service.image;
  const Icon = service.icon;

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
            <AnimatedIcon
              icon={Icon}
              variant="default"
              size="w-12 h-12"
              containerClass="w-auto h-auto bg-transparent border-0 text-current"
              strokeWidth={1.5}
            />
          </div>
        ) : (
          <img
            className="service-card__image"
            src={service.image}
            alt={service.imageAlt}
            loading="lazy"
            decoding="async"
            onError={() => setFailedImage(service.image)}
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
            <Clock3 size={15} aria-hidden="true" />
            {service.turnaround}
          </span>
        </div>

        <div className="service-card__included">
          <h3>Included</h3>
          <ul>
            {service.included.map((item) => (
              <li key={item}>
                <Check size={16} aria-hidden="true" />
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
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
}

export default function ServicesNew() {
  const navigate = useNavigate();
  const serviceRecords = useStore(getServices);
  const services = useMemo(() => serviceRecords.filter(service => service.active).map(service => {
    const name = service.name.toLowerCase();
    const icon = name.includes("heavy") || name.includes("comforter")
      ? BedDouble
      : name.includes("press") ? Shirt : ICON_MAP[service.id] || Sparkles;
    return {
      ...service,
      icon,
      price: service.pricePerKg,
      priceLabel: `${peso(service.pricePerKg)}/kg`,
      minWeight: 0.5,
      turnaround: service.est || "Turnaround varies",
      included: [service.description].filter(Boolean),
      image: service.photo || "",
      imageAlt: `${service.name} service`,
    };
  }), [serviceRecords]);

  return (
    <CustomerLayout>
      <div className="services-page">
        <header className="services-header">
          <div className="services-header__inner">
            <div>
              <h1>Our services</h1>
              <p>Clear pricing for every kind of laundry</p>
            </div>
            <button
              type="button"
              className="services-header__book"
              onClick={() => navigate("/book")}
            >
              Book now
            </button>
          </div>
        </header>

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
              {PROCESS_STEPS.map(({ label, icon: StepIcon }) => (
                <li key={label}>
                  <AnimatedIcon
                    icon={StepIcon}
                    variant="default"
                    size="w-4.5 h-4.5"
                    containerClass="services-process__icon"
                    strokeWidth={1.75}
                  />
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
