import { Link, useNavigate } from "react-router-dom";

const features = [
  {
    label: "Easy Booking",
    text: "Schedule online and pick a drop-off time that fits your day.",
    icon: (
      <>
        <path d="M8 2v4M16 2v4" />
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M3 10h18M9 16l2 2 4-4" />
      </>
    ),
  },
  {
    label: "Live Tracking",
    text: "Follow every order from drop-off to pickup with clear updates.",
    icon: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0116 0z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),
  },
  {
    label: "Fresh & Ready",
    text: "Get clean, neatly folded clothes and a notification when ready.",
    icon: (
      <path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10a2 2 0 002 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z" />
    ),
  },
];

const steps = [
  { title: "Book online", text: "Create an account and schedule your request." },
  { title: "Drop off", text: "Bring your clothes to our counter on time." },
  { title: "Track progress", text: "Monitor washing, drying and folding live." },
  { title: "Pick up", text: "Collect your order once you are notified." },
];

const stats = [
  {
    value: "5,000+",
    label: "Orders Completed",
    icon: (
      <>
        <path d="M22 7l-8.5 8.5-5-5L2 17" />
        <path d="M16 7h6v6" />
      </>
    ),
  },
  {
    value: "1,200+",
    label: "Happy Customers",
    icon: (
      <>
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </>
    ),
  },
  {
    value: "4.9",
    star: true,
    label: "Average Rating",
    icon: (
      <>
        <circle cx="12" cy="8" r="6" />
        <path d="M15.48 12.89L17 22l-5-3-5 3 1.52-9.11" />
      </>
    ),
  },
];

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

:root {
  --navy: #0d1b4a;
  --deep: #071a33;
  --teal: #36b4c8;
  --cyan: #3fd0e6;
  --blue: #2f6fd6;
  --yellow: #fbcf33;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: "Inter", sans-serif;
  background: var(--deep);
  color: #fff;
  -webkit-font-smoothing: antialiased;
}

/* ============ PAGE + BLENDED VIDEO BACKGROUND ============ */
.page {
  position: relative;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  isolation: isolate;
  background: var(--deep);
  color: #fff;
}

.bg-video {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

/* navy -> teal gradient so the video blends with the brand colors */
.bg-overlay {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    linear-gradient(0deg, rgba(7, 26, 51, 0.75) 0%, rgba(7, 26, 51, 0) 38%),
    linear-gradient(100deg, rgba(7, 26, 51, 0.94) 0%, rgba(9, 50, 78, 0.82) 46%, rgba(12, 92, 112, 0.55) 100%);
}

.layer {
  position: relative;
  z-index: 2;
}

.glass {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.28);
}

/* ============ HEADER ============ */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo {
  width: 36px;
  height: 36px;
  color: #fff;
  flex-shrink: 0;
}

.brand-name {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.2;
}

.brand-tag {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 2px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 22px;
}

.sign-in {
  font-size: 14.5px;
  font-weight: 600;
  color: #fff;
  text-decoration: none;
}

.sign-in:hover {
  text-decoration: underline;
}

.nav-cta {
  display: none;
  background: #f1fbfa;
  color: #0b4f66;
  font-weight: 700;
  font-size: 14.5px;
  padding: 11px 22px;
  border-radius: 10px;
  text-decoration: none;
}

/* ============ STAGE (intro + panel) ============ */
.stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;
  align-items: center;
  padding: 36px 20px 28px;
}

.badge {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 16px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.3);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-radius: 999px;
}

h1 {
  margin-top: 18px;
  font-size: 38px;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.lead {
  margin-top: 16px;
  max-width: 540px;
  font-size: 15px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.88);
}

.hero-buttons {
  margin-top: 26px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cta {
  height: 52px;
  padding: 0 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--yellow);
  color: #1a1a1a;
  border: 0;
  border-radius: 999px;
  font-family: inherit;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.cta:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 26px rgba(0, 0, 0, 0.35);
}

.cta-ghost {
  height: 52px;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  border-radius: 999px;
  color: #fff;
  font-size: 14.5px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.15s ease;
}

.cta-ghost:hover {
  background: rgba(255, 255, 255, 0.12);
}

.new-here {
  margin-top: 16px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.new-here a {
  font-weight: 700;
  color: #fff;
  text-decoration: underline;
}

/* ============ RIGHT PANEL (how it works + stats) ============ */
.panel {
  border-radius: 22px;
  padding: 22px;
}

.panel-head h2 {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.panel-head p {
  margin-top: 4px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.72);
}

.steps {
  list-style: none;
  margin-top: 18px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.step-num {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
  background: linear-gradient(135deg, var(--cyan), var(--blue));
  box-shadow: 0 6px 14px rgba(47, 111, 214, 0.45);
}

.step h3 {
  font-size: 14.5px;
  font-weight: 700;
}

.step p {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.72);
}

.stats {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.stat + .stat {
  border-left: 1px solid rgba(255, 255, 255, 0.16);
}

.stat-icon,
.feature-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: linear-gradient(135deg, var(--cyan), var(--blue));
  box-shadow: 0 8px 20px rgba(47, 111, 214, 0.4);
  color: #fff;
}

.stat-icon {
  width: 36px;
  height: 36px;
  border-radius: 11px;
}

.stat-value {
  font-size: 20px;
  font-weight: 800;
  line-height: 1.1;
}

.stat-value .star {
  color: var(--yellow);
}

.stat-label {
  margin-top: 2px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.72);
}

/* ============ DOCK (features row) ============ */
.dock {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  padding: 0 20px 18px;
}

.feature {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 16px;
  border-top: 3px solid var(--cyan);
}

.feature-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
}

.feature h3 {
  font-size: 15px;
  font-weight: 700;
}

.feature p {
  margin-top: 3px;
  font-size: 12.5px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.74);
}

/* ============ FOOTER ============ */
.footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 20px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
  text-align: center;
}

/* ============ DESKTOP: everything fits in ONE screen ============ */
@media (min-width: 960px) {
  .page {
    height: 100dvh;
  }

  .header {
    padding: 16px 6%;
  }

  .nav-cta {
    display: inline-block;
  }

  .sign-in {
    display: none;
  }

  .stage {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 56px;
    padding: 0 6%;
  }

  h1 {
    font-size: clamp(34px, min(4.4vw, 7.4vh), 64px);
  }

  .lead {
    font-size: clamp(14px, 2vh, 17px);
  }

  .hero-buttons {
    flex-direction: row;
  }

  .panel {
    padding: 24px 26px;
    max-width: 560px;
    justify-self: end;
    width: 100%;
  }

  .steps {
    grid-template-columns: 1fr 1fr;
    gap: 16px 20px;
  }

  .dock {
    grid-template-columns: repeat(3, 1fr);
    gap: 18px;
    padding: 0 6% 14px;
  }

  .footer {
    flex-direction: row;
    justify-content: space-between;
    padding: 12px 6% 14px;
  }
}

/* shorter laptop screens: tighten spacing so nothing scrolls */
@media (min-width: 960px) and (max-height: 780px) {
  .header { padding: 12px 6%; }
  .badge { height: 26px; font-size: 10.5px; }
  h1 { margin-top: 12px; }
  .lead { margin-top: 10px; }
  .hero-buttons { margin-top: 18px; }
  .cta, .cta-ghost { height: 46px; }
  .new-here { margin-top: 12px; }
  .panel { padding: 18px 22px; }
  .steps { margin-top: 12px; gap: 12px 18px; }
  .stats { margin-top: 14px; padding-top: 12px; }
  .stat-icon { width: 30px; height: 30px; }
  .feature { padding: 12px 16px; }
  .feature-icon { width: 38px; height: 38px; }
  .footer { padding: 8px 6% 10px; }
}

@media (min-width: 960px) and (max-height: 660px) {
  .lead,
  .step p,
  .panel-head p { display: none; }
}
`;

export default function LaundryGo() {
  const navigate = useNavigate();

  return (
    <>
      <style>{css}</style>

      <main className="page">
        {/* Full-screen video blended with the brand gradient */}
        <video
          className="bg-video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-label="LaundryGo background video"
        >
          <source src="/videos/Laundrygo-Hero.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        <div className="bg-overlay" />

        {/* HEADER */}
        <header className="layer header">
          <div className="brand">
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
              <div className="brand-name">LaundryGo</div>
              <div className="brand-tag">Fresh Clothes. Easy Tracking.</div>
            </div>
          </div>

          <div className="header-actions">
            <Link to="/login" className="sign-in">
              Sign in
            </Link>
            <Link to="/login" className="nav-cta">
              Get Started
            </Link>
          </div>
        </header>

        {/* STAGE: intro (left) + how it works & stats (right) */}
        <section className="layer stage">
          <div className="intro">
            <span className="badge">Professional laundry service</span>

            <h1>
              Reliable laundry care,
              <br />
              tracked every step.
            </h1>

            <p className="lead">
              Professional wash, dry and fold service with real-time order
              tracking. Book online, drop off at our counter, and get notified
              when your laundry is ready.
            </p>

            <div className="hero-buttons">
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

              <Link to="/login" className="cta-ghost">
                Sign In
              </Link>
            </div>

            <p className="new-here">
              New here? <Link to="/register">Create a free account</Link>
            </p>
          </div>

          <aside className="panel glass">
            <div className="panel-head">
              <h2>How it works</h2>
              <p>Four simple steps from booking to pickup.</p>
            </div>

            <ol className="steps">
              {steps.map(({ title, text }, i) => (
                <li className="step" key={title}>
                  <span className="step-num">{i + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="stats">
              {stats.map(({ value, label, icon, star }) => (
                <div className="stat" key={label}>
                  <div className="stat-icon">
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
                  <div>
                    <div className="stat-value">
                      {value}
                      {star && <span className="star"> ★</span>}
                    </div>
                    <div className="stat-label">{label}</div>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </section>

        {/* DOCK: features row */}
        <section className="layer dock">
          {features.map(({ label, text, icon }) => (
            <div className="feature glass" key={label}>
              <div className="feature-icon">
                <svg
                  width="22"
                  height="22"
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
              <div>
                <h3>{label}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </section>

        {/* FOOTER */}
        <footer className="layer footer">
          <span>© 2026 LaundryGo. All rights reserved.</span>
          <span>Fresh Clothes. Easy Tracking.</span>
        </footer>
      </main>
    </>
  );
}