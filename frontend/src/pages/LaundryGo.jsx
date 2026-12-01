import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../components/shared/PortalIcon.jsx";

const stats = [
  {
    display: "5,000+",
    label: "Orders Completed",
    icon: (
      <>
        <path d="M22 7l-8.5 8.5-5-5L2 17" />
        <path d="M16 7h6v6" />
      </>
    ),
  },
  {
    display: "1,200+",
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
    display: "4.9",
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

/* Odometer: every digit is a reel that spins and lands on its number */
function Odometer({ value, duration = 1800 }) {
  const [go, setGo] = useState(false);

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (reduceMotion) {
      setGo(true);
      return undefined;
    }
    const id = setTimeout(() => setGo(true), 250);
    return () => clearTimeout(id);
  }, [reduceMotion]);

  const REEL = 30; // 0-9 repeated 3 times so it can spin 2 full turns

  return (
    <span className="odo" aria-label={value} role="text">
      {value.split("").map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span className="odo-sym" key={i} aria-hidden="true">
              {ch}
            </span>
          );
        }

        const target = 20 + Number(ch); // two full spins, then the final digit
        const shift = go ? -(target / REEL) * 100 : 0;

        return (
          <span className="odo-col" key={i} aria-hidden="true">
            <span
              className="odo-strip"
              style={{
                transform: `translateY(${shift}%)`,
                transitionDuration: reduceMotion
                  ? "0ms"
                  : `${duration + i * 260}ms`,
              }}
            >
              {Array.from({ length: REEL }, (_, n) => (
                <span key={n}>{n % 10}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

:root {
  --muted: #68798b;
}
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

/* ============ PAGE + BACKGROUND VIDEO ============ */
.page {
  position: relative;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow-x: hidden;
  overflow-y: auto;
  isolation: isolate;
  background: var(--deep);
  color: #fff;
}

/* FIX: merged into one rule, object-fit is "cover" (was "fill") */
.bg-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  object-fit: cover;
  object-position: center;
}

.bg-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  background:
    linear-gradient(90deg, rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.08) 65%, rgba(0, 0, 0, 0.03) 100%),
    rgba(0, 0, 0, 0.04);
}

.layer {
  position: relative;
  z-index: 2;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.5);
}

.glass {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.35);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

/* ============ HEADER ============ */
.header {
  position: relative;
  z-index: 3;
  height: var(--header-height, 76px);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6%;
  background: rgba(5, 28, 43, 0.48);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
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
  color: rgba(255, 255, 255, 0.85);
  margin-top: 2px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 22px;
}

.main-nav {
  display: flex;
  align-items: center;
  gap: clamp(12px, 1.8vw, 24px);
}

.main-nav a {
  padding: 10px 4px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.18s ease, text-shadow 0.18s ease;
}

.main-nav a:hover {
  color: #8cecf8;
  text-shadow: 0 0 14px rgba(63, 208, 230, 0.65);
}

.sign-in {
  padding: 9px 18px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 600;
  color: #fff;
  text-decoration: none;
}

.sign-in:hover {
  background: rgba(255, 255, 255, 0.25);
  text-decoration: none;
}

.nav-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #f1fbfa;
  color: #0b4f66;
  font-weight: 700;
  font-size: 14.5px;
  padding: 11px 22px;
  border-radius: 10px;
  text-decoration: none;
  text-shadow: none;
}

.nav-cta:hover {
  background: var(--yellow);
  color: #1a1a1a;
  transform: translateY(-2px);
  box-shadow: 0 0 0 4px rgba(251, 207, 51, 0.38), 0 12px 24px rgba(0, 0, 0, 0.35);
}

/* ============ STAGE (intro + panel) ============ */
/* FIX: hero takes the video's shape. No max-height, so nothing gets cropped.
   Change 16 / 9 to your video's real ratio if it is different. */
.stage {
  flex: none;
  aspect-ratio: 16 / 9;
  min-height: 520px;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-columns: 1fr;
  align-items: center;
  padding: 48px 8.3% 32px;
}

.intro {
  position: relative;
  z-index: 3;
  max-width: 660px;
}

.badge {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 16px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.35);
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
  color: rgba(255, 255, 255, 0.92);
}

.hero-buttons {
  margin-top: 26px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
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
  text-shadow: none;
  cursor: pointer;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.3);
}

.cta:hover {
  background: #ffe066;
  transform: translateY(-3px) scale(1.04);
  box-shadow: 0 0 0 5px rgba(251, 207, 51, 0.4), 0 16px 32px rgba(0, 0, 0, 0.4);
}

.cta:active {
  transform: translateY(0) scale(0.98);
}

.cta-ghost {
  height: 52px;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid rgba(255, 255, 255, 0.6);
  border-radius: 999px;
  color: #fff;
  font-size: 14.5px;
  font-weight: 600;
  text-decoration: none;
  text-shadow: none;
}

.cta-ghost:hover {
  background: #fff;
  color: #0b2a3a;
  border-color: #fff;
  transform: translateY(-3px) scale(1.04);
  box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.28), 0 14px 30px rgba(0, 0, 0, 0.4);
}

.cta-ghost:active {
  transform: translateY(0) scale(0.98);
}

.new-here {
  margin-top: 16px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.9);
}

.new-here a {
  font-weight: 700;
  color: #fff;
  text-decoration: underline;
}

.new-here a:hover {
  color: var(--yellow);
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
  color: rgba(255, 255, 255, 0.8);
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
}

.step h3 {
  font-size: 14.5px;
  font-weight: 700;
}

.step p {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.82);
}

.stats {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.25);
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.stats-strip {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  margin: 0;
  padding: 20px 6%;
  background: #f2fffc;
  text-shadow: none;
}

.stats-strip::before {
  display: none;
}

.stats-strip .stat {
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: left;
}

.stats-strip .stat + .stat {
  border-left: 1px solid #d5eeea;
}

.stats-strip .stat-icon {
  background: #d9f4ef;
  border: 0;
  box-shadow: none;
  color: #359f91;
}

.stats-strip .odo {
  text-shadow: none;
}

.stats-strip .stat-value {
  font-size: clamp(20px, 2.4vw, 30px);
}

.stats-strip .stat-label {
  font-size: 12px;
  color: #62787a;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.stat + .stat {
  border-left: 1px solid rgba(255, 255, 255, 0.25);
}

.stat-icon,
.feature-icon,
.step-num {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.4);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
  color: #fff;
}

.stat-icon {
  width: 36px;
  height: 36px;
  border-radius: 11px;
}

.stat-value {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.1;
  color: #0c3033;
}

.stat-value .star {
  color: #d08b13;
  margin-left: 6px;
}

.stat-label {
  margin-top: 2px;
  font-size: 11px;
  color: #62787a;
}

/* ============ FOOTER ============ */
.footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 20px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  text-align: center;
}

/* ============ SMOOTH TRANSITIONS ============ */
.cta,
.cta-ghost,
.nav-cta,
.sign-in,
.new-here a,
.feature {
  transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease,
    color 0.18s ease, border-color 0.18s ease;
}

/* ============ KEYBOARD FOCUS ============ */
.cta:focus-visible,
.cta-ghost:focus-visible,
.nav-cta:focus-visible,
.sign-in:focus-visible,
.new-here a:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}

/* ============ DESKTOP ============ */
@media (min-width: 960px) {
  .page {
    min-height: 100dvh;
  }

  .main-nav {
    display: flex;
  }

  .header {
    padding: 0 6%;
  }

  .stage {
    padding-top: 56px;
    padding-bottom: 44px;
  }

  h1 {
    font-size: clamp(42px, min(5vw, 8.5vh), 64px);
  }

  .lead {
    font-size: clamp(14px, 2vh, 17px);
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

  .footer {
    flex-direction: row;
    justify-content: space-between;
    padding: 12px 6% 14px;
  }
}

/* shorter laptop screens: tighten spacing */
@media (min-width: 960px) and (max-height: 780px) {
  .header { padding: 0 6%; }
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

@media (max-width: 820px) {
  .main-nav {
    display: none;
  }
}

@media (max-width: 520px) {
  .stage {
    padding: 40px 9% 28px;
  }

  h1 {
    font-size: clamp(34px, 10vw, 46px);
  }

  .hero-buttons {
    flex-direction: column;
    align-items: flex-start;
  }

  .stats-strip {
    padding: 14px 10px;
  }

  .stats-strip .stat-icon {
    width: 30px;
    height: 30px;
  }

  .stats-strip .stat-label {
    font-size: 10px;
  }

  .stats-strip .stat {
    gap: 7px;
  }

  .stats-strip .stat-value {
    font-size: 19px;
  }
}

@media (min-width: 960px) and (max-height: 660px) {
  .lead,
  .step p,
  .panel-head p { display: none; }
}

/* ============ BLUE-THEMED PANEL ============ */
.panel.glass {
  position: relative;
  border: 0;
  background:
    linear-gradient(160deg, rgba(47, 111, 214, 0.16) 0%, rgba(255, 255, 255, 0.07) 55%, rgba(63, 208, 230, 0.1) 100%);
  box-shadow:
    0 0 38px rgba(47, 111, 214, 0.3),
    0 20px 50px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.panel .step-num,
.panel .stat-icon {
  background: rgba(63, 208, 230, 0.2);
  border: 1px solid rgba(120, 200, 255, 0.55);
  box-shadow: 0 0 14px rgba(47, 111, 214, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.panel .stats {
  border-top-color: rgba(120, 190, 255, 0.35);
}

.panel .stat + .stat {
  border-left-color: rgba(120, 190, 255, 0.3);
}

/* ============ SPINNING NUMBERS (ODOMETER) ============ */
.stat-value {
  font-variant-numeric: tabular-nums;
}

.odo {
  display: inline-flex;
  align-items: flex-start;
  text-shadow: 0 0 18px rgba(63, 208, 230, 0.45);
}

.odo-col {
  display: inline-block;
  height: 1.1em;
  overflow: hidden;
  line-height: 1.1;
}

.odo-strip {
  display: flex;
  flex-direction: column;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.12, 0.75, 0.2, 1);
  will-change: transform;
}

.odo-strip span {
  display: block;
  height: 1.1em;
  line-height: 1.1em;
  text-align: center;
}

.odo-sym {
  display: inline-block;
  height: 1.1em;
  line-height: 1.1em;
}

/* ============ SAME BLUE GRADIENT BORDER ON EVERY BOX ============ */
.badge {
  position: relative;
  border: 0;
}

.panel.glass::before,
.badge::before {
  content: "";
  position: absolute;
  inset: 0;
  padding: 1.5px;
  border-radius: inherit;
  background: linear-gradient(135deg, rgba(63, 208, 230, 0.95) 0%, rgba(47, 111, 214, 0.8) 45%, rgba(255, 255, 255, 0.35) 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  pointer-events: none;
  transition: background 0.18s ease;
}

.badge {
  background: rgba(47, 111, 214, 0.2);
}

.header {
  border-bottom: 1px solid #fff;
  border-image: none;
  background: #fff;
  color: #0b4f66;
}

.brand-tag,
.main-nav a {
  color: #0b4f66;
}

.header .logo {
  color: #0b4f66;
}

.main-nav a:hover {
  color: #14756d;
  text-shadow: none;
}

.footer {
  border-top: 1px solid;
  border-image: linear-gradient(90deg, rgba(63, 208, 230, 0.6), rgba(47, 111, 214, 0.35) 55%, rgba(255, 255, 255, 0.08)) 1;
}

.cta-ghost {
  border: 1.5px solid rgba(255, 255, 255, 0.6);
}

.cta-ghost::before {
  display: none;
}
`;

export default function LaundryGo() {
  const navigate = useNavigate();

  return (
    <>
      <style>{css}</style>

      <main className="page">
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

          <nav className="main-nav" aria-label="Main navigation">
            <a href="#results">Features</a>
            <a href="#results">How It Works</a>
            <Link to="/services">Pricing</Link>
            <a href="#results">Testimonials</a>
            <Link to="/about">FAQ</Link>
          </nav>
          <Link className="nav-cta" to="/login">Get Started</Link>
        </header>

        {/* HERO */}
        <section className="layer stage">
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
          <div className="intro">
            <h1>
              Timeless care for
              <br />
              every thread!
            </h1>

            <p className="lead">
              Professional wash, dry &amp; fold service with real-time tracking.
              <br />
              Drop off at our counter, get notified when ready.
            </p>

            <div className="hero-buttons">
              <button
                className="cta"
                type="button"
                onClick={() => navigate("/login")}
              >
                Get Started
              </button>

              <a href="#results" className="cta-ghost">
                See How It Works
              </a>
            </div>
          </div>
        </section>

        <section className="layer stats-strip" id="results" aria-label="LaundryGo results">
          {stats.map(({ display, label, icon, star }) => (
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
                  aria-hidden="true"
                >
                  {icon}
                </svg>
              </div>
              <div>
                <div className="stat-value">
                  <Odometer value={display} />
                  {star && <span className="star"><Icon name="star" size={18} /></span>}
                </div>
                <div className="stat-label">{label}</div>
              </div>
            </div>
          ))}
        </section>

      </main>
    </>
  );
}