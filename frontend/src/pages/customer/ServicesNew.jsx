import { useState } from "react";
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
import "./ServicesNew.css";

const SERVICES = [
  {
    id: "wash-dry-fold",
    icon: Sparkles,
    name: "Wash, dry & fold",
    price: 30,
    priceLabel: "₱30/kg",
    desc: "Everyday clothes washed, dried, and neatly folded.",
    turnaround: "24 hours",
    minWeight: 3,
    image:
      "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Freshly folded laundry ready for pickup",
    badge: "Most popular",
    included: [
      "Washing and drying",
      "Neat folding",
      "Detergent and fabric softener",
      "Packed and ready for pickup",
    ],
  },
  {
    id: "wash-dry-press",
    icon: Shirt,
    name: "Wash, dry & press",
    price: 50,
    priceLabel: "₱50/kg",
    desc: "Clothes washed, dried, and pressed for a ready-to-wear finish.",
    turnaround: "24–48 hours",
    minWeight: 3,
    image:
      "https://images.unsplash.com/photo-1489274495757-95c7c837b101?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A freshly pressed shirt on a hanger",
    included: [
      "Washing and drying",
      "Professional pressing",
      "Detergent and fabric softener",
      "Pressed and packed for pickup",
    ],
  },
  {
    id: "heavy-laundry",
    icon: BedDouble,
    name: "Heavy laundry",
    price: 40,
    priceLabel: "₱40/kg",
    desc: "For bedsheets, towels, tablecloths, and other heavier household laundry.",
    turnaround: "24–48 hours",
    minWeight: 3,
    image: "/images/how-collection.jpg",
    imageAlt: "Fresh towels and linens being prepared for laundry",
    included: [
      "Care for bulky linens",
      "Washing and drying",
      "Towels and bedding handled separately",
      "Folded and packed for pickup",
    ],
  },
  {
    id: "comforter-curtains",
    icon: BedDouble,
    name: "Comforters & curtains",
    price: 70,
    priceLabel: "₱70/kg",
    desc: "Special care for bulky bedding and curtains.",
    turnaround: "Confirm at booking",
    minWeight: 3,
    image: "/images/hero-commercial-laundry.jpg",
    imageAlt: "Staff handling bulky laundry in a commercial washer",
    included: [
      "Special care for bulky bedding",
      "Washing and drying",
      "Comforters and curtains handled separately",
      "Folded and packed for pickup",
    ],
  },
];

const PROCESS_STEPS = [
  { label: "Book", icon: CalendarCheck2 },
  { label: "We pick up and weigh", icon: Scale },
  { label: "We clean", icon: WashingMachine },
  { label: "Pick up or delivery", icon: PackageCheck },
];

function ServiceCard({ service, index, navigate }) {
  const [imageFailed, setImageFailed] = useState(false);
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
            <Icon aria-hidden="true" />
          </div>
        ) : (
          <img
            className="service-card__image"
            src={service.image}
            alt={service.imageAlt}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        )}

        {service.badge && (
          <span className="service-card__badge">{service.badge}</span>
        )}
      </div>

      <div className="service-card__body">
        <div className="service-card__heading">
          <h2>{service.name}</h2>
          <p title={service.desc}>{service.desc}</p>
        </div>

        <div className="service-card__price-row">
          <div>
            <p className="service-card__price">₱{service.price} / kg</p>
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
            {SERVICES.map((service, index) => (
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
                  <span className="services-process__icon">
                    <StepIcon size={18} aria-hidden="true" />
                  </span>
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
