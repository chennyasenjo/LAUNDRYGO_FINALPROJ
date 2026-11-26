import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const features = [
  {
    label: "Easy Booking",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
  },
  {
    label: "Live Tracking",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    label: "Fresh & Ready",
    icon: <path d="M5 13l4 4L19 7" />,
  },
];

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

:root {
  --teal: #36b4c8;        /* button */
  --teal-dark: #2394a8;   /* text accents */
  --teal-soft: #d9f2f7;   /* badge background */
  --icon-bg: #d5f0f5;     /* feature icon box */
  --navy: #0d1b4a;        /* headings */
  --text: #66758f;        /* body text */
  --bg-soft: #f3fbfd;     /* "Why" section background */
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: "Inter", sans-serif;
  background: #fff;
  color: var(--navy);
  -webkit-font-smoothing: antialiased;
}

.page {
  width: 100%;
  min-height: 100vh;
}

/* ================= PHONE (default) ================= */

/* Header */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 0;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
.logo {
  width: 34px;
  height: 34px;
  color: var(--teal);
  flex-shrink: 0;
}
.brand-name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--navy);
  line-height: 1.2;
}
.brand-name span {
  color: var(--teal-dark);
}
.brand-tag {
  font-size: 11px;
  color: var(--text);
  margin-top: 2px;
}
.sign-in {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--teal-dark);
  text-decoration: none;
}
.sign-in:hover {
  text-decoration: underline;
}

/* Hero: image on top, text below */
.hero {
  display: flex;
  flex-direction: column;
}

.hero-image {
  position: relative;
  margin: 24px 20px 0;
  height: 255px;
  border-radius: 28px;
  overflow: hidden;
  background: linear-gradient(180deg, #f3eee7 0%, #ece7e0 55%, #b7d2d6 100%);
}
.hero-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.floating-card {
  position: absolute;
  left: 16px;
  bottom: 16px;
  background: #fff;
  border-radius: 12px;
  padding: 10px 14px;
  box-shadow: 0 6px 18px rgba(13, 27, 74, 0.12);
}
.floating-card strong {
  display: block;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--teal-dark);
}
.floating-card span {
  display: block;
  margin-top: 2px;
  font-size: 10px;
  color: var(--text);
}

.hero-text {
  padding: 30px 20px 0;
}

.badge {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 16px;
  background: var(--teal-soft);
  color: var(--teal-dark);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-radius: 999px;
}

h1 {
  margin-top: 18px;
  font-size: 32px;
  line-height: 1.17;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--navy);
}
h1 .accent {
  color: var(--teal-dark);
}

.lead {
  margin-top: 16px;
  font-size: 15px;
  line-height: 1.75;
  color: var(--text);
}

.cta {
  margin-top: 28px;
  width: 100%;
  height: 51px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--teal);
  color: #fff;
  border: 0;
  border-radius: 16px;
  font-family: inherit;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 10px 22px rgba(54, 180, 200, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.cta:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 26px rgba(54, 180, 200, 0.42);
}
.cta:active {
  transform: translateY(0);
}

/* Why section */
.why {
  margin-top: 32px;
  background: var(--bg-soft);
  padding: 36px 20px 40px;
}
.why h2 {
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--teal-dark);
}
.features {
  margin-top: 22px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.feature {
  background: #fff;
  border-radius: 16px;
  padding: 16px 6px 14px;
  text-align: center;
  box-shadow: 0 3px 12px rgba(13, 27, 74, 0.06);
}
.feature .icon {
  width: 38px;
  height: 38px;
  margin: 0 auto 12px;
  border-radius: 11px;
  background: var(--icon-bg);
  color: var(--teal-dark);
  display: grid;
  place-items: center;
}
.feature p {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--navy);
}

/* ================= TABLET (600px and up) ================= */
@media (min-width: 600px) {
  .header {
    padding: 24px 40px 0;
  }
  .hero-image {
    margin: 28px 40px 0;
    height: 380px;
  }
  .hero-text {
    padding: 36px 40px 0;
  }
  h1 {
    font-size: 46px;
  }
  .lead {
    font-size: 17px;
    max-width: 540px;
  }
  .cta {
    width: auto;
    padding: 0 44px;
    height: 56px;
    font-size: 16px;
  }
  .why {
    margin-top: 48px;
    padding: 48px 40px 56px;
  }
  .features {
    gap: 18px;
  }
  .feature {
    padding: 26px 12px 22px;
    border-radius: 20px;
  }
  .feature .icon {
    width: 46px;
    height: 46px;
    border-radius: 13px;
  }
  .feature p {
    font-size: 14px;
  }
}

/* ================= DESKTOP (960px and up) ================= */
@media (min-width: 960px) {
  .header {
    max-width: 1200px;
    margin: 0 auto;
    padding: 28px 48px 0;
  }
  .logo {
    width: 42px;
    height: 42px;
  }
  .brand-name {
    font-size: 22px;
  }
  .brand-tag {
    font-size: 12px;
  }
  .sign-in {
    font-size: 16px;
  }

  /* Two columns: text on the left, image on the right */
  .hero {
    max-width: 1200px;
    margin: 0 auto;
    padding: 40px 48px 0;
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 72px;
    align-items: center;
  }
  .hero-text {
    order: 1;
    padding: 0;
  }
  .hero-image {
    order: 2;
    margin: 0;
    height: 520px;
    border-radius: 36px;
  }
  .floating-card {
    left: 24px;
    bottom: 24px;
    padding: 14px 20px;
    border-radius: 16px;
  }
  .floating-card strong {
    font-size: 14px;
  }
  .floating-card span {
    font-size: 12.5px;
    margin-top: 3px;
  }

  .badge {
    height: 32px;
    padding: 0 20px;
    font-size: 12px;
  }
  h1 {
    font-size: 62px;
    line-height: 1.1;
    margin-top: 24px;
  }
  .lead {
    font-size: 18px;
    margin-top: 22px;
    max-width: 480px;
  }
  .cta {
    margin-top: 36px;
    height: 60px;
    padding: 0 48px;
    font-size: 17px;
    border-radius: 18px;
  }

  .why {
    margin-top: 88px;
    padding: 80px 48px 96px;
  }
  .why h2 {
    font-size: 14px;
  }
  .features {
    max-width: 1000px;
    margin: 36px auto 0;
    gap: 28px;
  }
  .feature {
    padding: 38px 24px 32px;
    border-radius: 24px;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .feature:hover {
    transform: translateY(-4px);
    box-shadow: 0 14px 30px rgba(13, 27, 74, 0.1);
  }
  .feature .icon {
    width: 58px;
    height: 58px;
    border-radius: 16px;
    margin-bottom: 18px;
  }
  .feature .icon svg {
    width: 28px;
    height: 28px;
  }
  .feature p {
    font-size: 17px;
  }
}
`;

export default function LaundryGo() {
  const navigate = useNavigate();
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <>
      <style>{css}</style>

      <main className="page">
        {/* Header */}
        <header className="header">
          <div className="brand">
            {/* Washing machine style logo */}
            <svg
              className="logo"
              viewBox="0 0 40 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="16" />
              <circle cx="20" cy="20" r="9" />
              <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" strokeWidth="2" />
              <circle cx="12" cy="9.5" r="1" fill="currentColor" stroke="none" />
              <circle cx="16" cy="9.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            <div>
              <div className="brand-name">
                Laundry<span>Go</span>
              </div>
              <div className="brand-tag">Fresh Clothes. Easy Tracking.</div>
            </div>
          </div>
          <Link to="/login" className="sign-in">
            Sign in
          </Link>
        </header>

        {/* Hero */}
        <section className="hero">
          <div className="hero-image">
            {/* Put your own photo at public/images/laundry.jpg */}
            {!imageFailed && (
              <img
                src="/images/laundry.jpg"
                alt="Washing machine in a bright room"
                onError={() => setImageFailed(true)}
              />
            )}
            <div className="floating-card">
              <strong>Easy booking</strong>
              <span>Track every order in one place</span>
            </div>
          </div>

          <div className="hero-text">
            <span className="badge">Student-friendly laundry</span>

            <h1>
              Fresh clothes,
              <br />
              <span className="accent">without the hassle.</span>
            </h1>

            <p className="lead">
              Book your laundry, choose a convenient drop-off time, and track
              your order until it is ready.
            </p>

            <button
              className="cta"
              type="button"
              onClick={() => navigate("/login")}
            >
              Get Started
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </section>

        {/* Why LaundryGo */}
        <section className="why">
          <h2>Why LaundryGo?</h2>
          <div className="features">
            {features.map(({ label, icon }) => (
              <div className="feature" key={label}>
                <div className="icon">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {icon}
                  </svg>
                </div>
                <p>{label}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}