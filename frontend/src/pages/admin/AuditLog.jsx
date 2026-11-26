import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/* =====================================================================
   AuditLog.jsx  –  LaundryGo ADMIN "Audit Log"
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), tablet (640–1023px), desktop (1024px+)

   Route:  <Route path="/admin/audit-log" element={<AuditLog />} />

   Features: search, category + role filters, sort, pagination,
   expandable rows, CSV export of the filtered results.
   ===================================================================== */

/* ---- Sample data (replace with your API) ---- */
const LOGS = [
  { id: 14, time: "2026-09-07T09:42:10", actor: "Ana Reyes", role: "Admin", action: "Booking approved", category: "orders", target: "#LG-1001", status: "success", ip: "112.198.64.21", details: "Approved booking request. Customer notified." },
  { id: 13, time: "2026-09-07T09:15:44", actor: "Luis Tan", role: "Staff", action: "Order weighed", category: "orders", target: "#LG-2001", status: "success", ip: "112.198.64.30", details: "Estimated 6 kg, measured 6.2 kg. Total updated to ₱310." },
  { id: 12, time: "2026-09-07T09:02:31", actor: "Luis Tan", role: "Staff", action: "Payment recorded", category: "payments", target: "#LAU-2026-0158", status: "success", ip: "112.198.64.30", details: "Cash payment of ₱200 recorded. Remaining balance ₱100." },
  { id: 11, time: "2026-09-07T08:48:05", actor: "System", role: "System", action: "QR scan rejected", category: "pickup", target: "#LG-2004", status: "failed", ip: "—", details: "Scan rejected: this QR receipt was already used (one-time use)." },
  { id: 10, time: "2026-09-07T08:31:19", actor: "Luis Tan", role: "Staff", action: "Pickup confirmed", category: "pickup", target: "#LG-2003", status: "success", ip: "112.198.64.30", details: "QR verified. Collected by customer, order marked completed." },
  { id: 9, time: "2026-09-07T08:12:50", actor: "Unknown", role: "System", action: "Failed admin login", category: "security", target: "admin@laundrygo.ph", status: "failed", ip: "49.145.12.88", details: "3 incorrect password attempts within 2 minutes." },
  { id: 8, time: "2026-09-07T08:05:02", actor: "Ana Reyes", role: "Admin", action: "Admin login", category: "security", target: "Admin panel", status: "success", ip: "112.198.64.21", details: "Signed in successfully." },
  { id: 7, time: "2026-09-06T17:40:27", actor: "Ana Reyes", role: "Admin", action: "Service price updated", category: "settings", target: "Wash, Dry & Fold", status: "success", ip: "112.198.64.21", details: "Rate changed from ₱28/kg to ₱30/kg." },
  { id: 6, time: "2026-09-06T16:22:13", actor: "Luis Tan", role: "Staff", action: "Status changed", category: "orders", target: "#LG-2002", status: "success", ip: "112.198.64.30", details: "Status changed from Washing to Drying." },
  { id: 5, time: "2026-09-06T14:09:58", actor: "Ana Reyes", role: "Admin", action: "Booking declined", category: "orders", target: "#LG-1997", status: "warning", ip: "112.198.64.21", details: "Declined: requested time slot unavailable." },
  { id: 4, time: "2026-09-06T11:33:40", actor: "Luis Tan", role: "Staff", action: "Payment recorded", category: "payments", target: "#LAU-2026-0142", status: "success", ip: "112.198.64.30", details: "GCash payment of ₱240 recorded. Order fully paid." },
  { id: 3, time: "2026-09-05T15:50:21", actor: "Ana Reyes", role: "Admin", action: "Staff account created", category: "security", target: "Luis Tan", status: "success", ip: "112.198.64.21", details: "New staff account created with Staff permissions." },
  { id: 2, time: "2026-09-05T10:18:09", actor: "Ana Reyes", role: "Admin", action: "Order cancelled", category: "orders", target: "#LG-1998", status: "warning", ip: "112.198.64.21", details: "Cancelled at the customer's request before drop-off." },
  { id: 1, time: "2026-09-04T13:27:36", actor: "Luis Tan", role: "Staff", action: "Payment recorded", category: "payments", target: "#LAU-2026-0135", status: "success", ip: "112.198.64.30", details: "GCash payment of ₱250 recorded. Order fully paid." },
];

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "orders", label: "Orders" },
  { key: "payments", label: "Payments" },
  { key: "pickup", label: "Pickup" },
  { key: "security", label: "Security" },
  { key: "settings", label: "Settings" },
];

const PAGE_SIZE = 8;

const navItems = [
  { label: "Dashboard", icon: "dashboard", path: "/admin/dashboard" },
  { label: "Audit Log", icon: "audit", path: "/admin/audit-log" },
  { label: "Alerts", icon: "alerts", path: "/admin/notifications" },
];

const fmt = (iso) =>
  new Date(iso).toLocaleString("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

const NavIcon = ({ type, active }) => {
  const p = {
    width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
  };
  switch (type) {
    case "dashboard":
      return (<svg {...p}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>);
    case "audit":
      return (
        <svg {...p} fill={active ? "currentColor" : "none"}>
          <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
          <path d="M8 12h8M8 16h8M8 8h4" stroke={active ? "#fff" : "currentColor"} />
        </svg>
      );
    case "alerts":
      return (<svg {...p}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>);
    default:
      return null;
  }
};

const Logo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#2fb3c8" strokeWidth="1.8">
    <rect x="4" y="3" width="16" height="18" rx="3" />
    <circle cx="12" cy="13" r="4" />
    <circle cx="8" cy="6.5" r="0.8" fill="#2fb3c8" />
  </svg>
);

export default function AuditLog() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [role, setRole] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [toast, setToast] = useState("");

  // Back to page 1 whenever a filter changes
  useEffect(() => { setPage(1); setOpenId(null); }, [query, category, role, sort]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = LOGS.filter((l) => {
      if (category !== "all" && l.category !== category) return false;
      if (role !== "all" && l.role !== role) return false;
      if (!q) return true;
      return [l.actor, l.action, l.target, l.details, l.ip].some((v) => v.toLowerCase().includes(q));
    });
    return list.sort((a, b) =>
      sort === "newest" ? new Date(b.time) - new Date(a.time) : new Date(a.time) - new Date(b.time)
    );
  }, [query, category, role, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const failedCount = useMemo(() => LOGS.filter((l) => l.status === "failed").length, []);

  const exportCsv = () => {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Time", "Actor", "Role", "Action", "Target", "Status", "IP", "Details"],
      ...filtered.map((l) => [fmt(l.time), l.actor, l.role, l.action, l.target, l.status, l.ip, l.details]),
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laundrygo-audit-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${filtered.length} entries`);
  };

  const clearFilters = () => { setQuery(""); setCategory("all"); setRole("all"); setSort("newest"); };
  const filtersActive = query || category !== "all" || role !== "all" || sort !== "newest";

  const logout = () => {
    // TODO: clear your admin session here
    navigate("/admin/login");
  };

  return (
    <>
      <style>{css}</style>

      <div className="al-app">
        {/* Navigation: bottom bar on phone/tablet, left sidebar on desktop */}
        <nav className="al-nav" aria-label="Admin navigation">
          <div className="al-nav-brand">
            <div className="al-logo"><Logo /></div>
            <div>
              <span>LaundryGo</span>
              <small>Admin</small>
            </div>
          </div>
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`al-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <NavIcon type={item.icon} active={active} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button type="button" className="al-nav-logout" onClick={logout}>Log Out</button>
        </nav>

        <div className="al-main">
          {/* Header */}
          <header className="al-header">
            <div className="al-header-inner">
              <div className="al-header-top">
                <div className="al-brand">
                  <div className="al-logo"><Logo /></div>
                  <span className="al-brand-name">LaundryGo <em>Admin</em></span>
                </div>
                <button type="button" className="al-logout-sm" onClick={logout}>Log Out</button>
              </div>
              <div className="al-title-row">
                <div>
                  <h1 className="al-title">Audit Log</h1>
                  <p className="al-sub">{LOGS.length} recorded actions · {failedCount} failed</p>
                </div>
                <button type="button" className="al-export" onClick={exportCsv} disabled={filtered.length === 0}>
                  Export CSV
                </button>
              </div>
            </div>
          </header>

          <main className="al-content">
            {/* Toolbar */}
            <section className="al-toolbar" aria-label="Filters">
              <div className="al-search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a97a3" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  placeholder="Search actor, action, order, IP…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search audit log"
                />
              </div>
              <div className="al-selects">
                <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
                  <option value="all">All roles</option>
                  <option value="Admin">Admin</option>
                  <option value="Staff">Staff</option>
                  <option value="System">System</option>
                </select>
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </div>
            </section>

            <div className="al-chips" role="tablist" aria-label="Category">
              {CATEGORIES.map((c) => (
                <button
                  type="button" role="tab" key={c.key}
                  aria-selected={category === c.key}
                  className={`al-chip${category === c.key ? " active" : ""}`}
                  onClick={() => setCategory(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <p className="al-count">
              {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
              {filtersActive && <button type="button" className="al-clear" onClick={clearFilters}>Clear filters</button>}
            </p>

            {filtered.length === 0 ? (
              <p className="al-empty">No log entries match your filters.</p>
            ) : (
              <div className="al-table">
                <div className="al-thead" aria-hidden="true">
                  <span>Time</span><span>Actor</span><span>Action</span><span>Target</span><span>Status</span>
                </div>
                <ul>
                  {visible.map((l) => {
                    const open = openId === l.id;
                    return (
                      <li key={l.id} className={`al-row${open ? " open" : ""}`}>
                        <button
                          type="button" className="al-row-btn"
                          aria-expanded={open}
                          onClick={() => setOpenId(open ? null : l.id)}
                        >
                          <span className="al-cell al-time">{fmt(l.time)}</span>
                          <span className="al-cell al-actor">
                            <b>{l.actor}</b>
                            <span className={`al-role ${l.role.toLowerCase()}`}>{l.role}</span>
                          </span>
                          <span className="al-cell al-action">{l.action}</span>
                          <span className="al-cell al-target">{l.target}</span>
                          <span className="al-cell al-status-cell">
                            <span className={`al-status ${l.status}`}>{l.status}</span>
                          </span>
                        </button>

                        {open && (
                          <div className="al-detail">
                            <p>{l.details}</p>
                            <dl>
                              <div><dt>Log ID</dt><dd>#{l.id}</dd></div>
                              <div><dt>Timestamp</dt><dd>{fmt(l.time)}</dd></div>
                              <div><dt>IP address</dt><dd>{l.ip}</dd></div>
                              <div><dt>Category</dt><dd>{l.category}</dd></div>
                            </dl>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Pagination */}
            {pages > 1 && (
              <nav className="al-pager" aria-label="Pagination">
                <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <span>Page {page} of {pages}</span>
                <button type="button" disabled={page === pages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </nav>
            )}
          </main>
        </div>

        {toast && <div className="al-toast" role="status">{toast}</div>}
      </div>
    </>
  );
}

/* =====================================================================
   CSS  (kept at the bottom of the same file)
   ===================================================================== */
const css = `
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #root { min-height: 100%; }

body {
  font-family: "Inter", "Segoe UI", Roboto, Arial, sans-serif;
  background: #f1f6f9;
  color: #1c2b36;
  -webkit-font-smoothing: antialiased;
}

button, input, select { font-family: inherit; color: inherit; }
ul { list-style: none; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.al-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 92px; }
.al-main { width: 100%; }

/* Header */
.al-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff; padding: 20px 20px 22px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.al-header-inner { max-width: 1100px; margin: 0 auto; }
.al-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.al-brand { display: flex; align-items: center; gap: 8px; }
.al-brand-name { font-size: 14px; font-weight: 700; }
.al-brand-name em {
  font-style: normal; font-size: 9px; font-weight: 800; letter-spacing: 0.6px;
  background: rgba(255, 255, 255, 0.25); padding: 3px 7px; border-radius: 6px; margin-left: 4px;
}
.al-logo {
  width: 30px; height: 30px; background: #fff; border-radius: 9px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.al-logo svg { width: 19px; height: 19px; }
.al-logout-sm {
  height: 32px; padding: 0 14px; border-radius: 16px; cursor: pointer;
  background: rgba(255, 255, 255, 0.2); border: none; color: #fff; font-size: 11px; font-weight: 800;
}
.al-title-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
.al-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.al-sub { font-size: 12px; opacity: 0.92; }
.al-export {
  height: 34px; padding: 0 16px; border-radius: 17px; cursor: pointer; white-space: nowrap;
  background: #fff; border: none; color: #1c7d90; font-size: 11.5px; font-weight: 800;
  transition: transform 0.1s ease, opacity 0.2s ease;
}
.al-export:active { transform: scale(0.97); }
.al-export:disabled { opacity: 0.5; cursor: not-allowed; }

/* Content */
.al-content { max-width: 1100px; margin: 0 auto; padding: 16px 16px 0; }

/* Toolbar */
.al-toolbar { display: flex; flex-direction: column; gap: 10px; }
.al-search {
  display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 14px;
  background: #fff; border-radius: 22px; box-shadow: 0 2px 10px rgba(20, 50, 70, 0.08);
}
.al-search input { flex: 1; min-width: 0; border: none; outline: none; background: none; font-size: 13.5px; }
.al-search:focus-within { box-shadow: 0 0 0 2px #2fb3c8; }
.al-selects { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.al-selects select {
  height: 40px; padding: 0 12px; border: none; border-radius: 20px; background: #fff; font-size: 12.5px; font-weight: 600;
  box-shadow: 0 2px 10px rgba(20, 50, 70, 0.08); cursor: pointer;
}

.al-chips { display: flex; gap: 8px; overflow-x: auto; padding: 14px 0 4px; scrollbar-width: none; }
.al-chips::-webkit-scrollbar { display: none; }
.al-chip {
  flex: 0 0 auto; height: 32px; padding: 0 15px; border-radius: 16px; cursor: pointer;
  background: #fff; border: none; font-size: 12px; font-weight: 700; color: #5f6e7a;
  box-shadow: 0 2px 8px rgba(20, 50, 70, 0.08); transition: background 0.2s ease, color 0.2s ease;
}
.al-chip.active { background: #2fb3c8; color: #fff; }

.al-count { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #6f7d89; font-weight: 600; margin: 10px 2px; }
.al-clear { background: none; border: none; color: #1c8ea4; font-size: 12px; font-weight: 800; cursor: pointer; }
.al-clear:hover { text-decoration: underline; }
.al-empty { padding: 36px 4px; text-align: center; font-size: 13px; color: #5f6e7a; }

/* Rows (cards on phone) */
.al-thead { display: none; }
.al-table ul { display: flex; flex-direction: column; gap: 10px; }
.al-row { background: #fff; border-radius: 16px; box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08); overflow: hidden; }
.al-row-btn {
  display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; width: 100%; text-align: left;
  background: none; border: none; padding: 14px 16px; cursor: pointer;
}
.al-cell { min-width: 0; }
.al-time { grid-column: 1 / -1; font-size: 11px; color: #6f7d89; }
.al-actor { grid-column: 1; grid-row: 3; display: flex; align-items: center; gap: 8px; font-size: 12px; margin-top: 4px; }
.al-actor b { font-weight: 700; color: #4b5b67; }
.al-action { grid-column: 1; grid-row: 2; font-size: 14.5px; font-weight: 800; }
.al-target { grid-column: 1; grid-row: 4; font-size: 12px; font-weight: 700; color: #1c8ea4; }
.al-status-cell { grid-column: 2; grid-row: 2; align-self: start; }

.al-role { font-size: 9px; font-weight: 800; letter-spacing: 0.4px; padding: 2px 7px; border-radius: 6px; }
.al-role.admin { background: #e3ecff; color: #2c4fb0; }
.al-role.staff { background: #d9f2f6; color: #1c7d90; }
.al-role.system { background: #eceff2; color: #5f6e7a; }

.al-status { display: inline-block; font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 10px; text-transform: capitalize; }
.al-status.success { background: #d8f6e2; color: #15803d; }
.al-status.failed { background: #fde0e0; color: #c4262c; }
.al-status.warning { background: #ffe9d6; color: #b94a00; }

.al-detail { padding: 0 16px 14px; border-top: 1px dashed #e3eaee; margin: 0 16px; padding: 12px 0 14px; }
.al-detail p { font-size: 12.5px; line-height: 1.5; color: #4b5b67; margin-bottom: 10px; }
.al-detail dl { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; }
.al-detail dt { font-size: 10px; font-weight: 700; color: #8a97a3; text-transform: uppercase; letter-spacing: 0.5px; }
.al-detail dd { font-size: 12px; font-weight: 700; text-transform: capitalize; word-break: break-word; }

/* Pagination */
.al-pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 18px; font-size: 12px; font-weight: 600; color: #5f6e7a; }
.al-pager button {
  height: 36px; padding: 0 16px; border-radius: 18px; cursor: pointer;
  background: #2fb3c8; border: none; color: #fff; font-size: 12px; font-weight: 800;
  transition: background 0.2s ease;
}
.al-pager button:hover:not(:disabled) { background: #28a3b7; }
.al-pager button:disabled { background: #cdd8df; cursor: not-allowed; }

/* Toast */
.al-toast {
  position: fixed; left: 50%; transform: translateX(-50%); bottom: 88px; z-index: 40;
  background: #1c2b36; color: #fff; font-size: 12.5px; font-weight: 600;
  padding: 11px 18px; border-radius: 22px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

/* Navigation (bottom bar) */
.al-nav {
  position: fixed; left: 0; right: 0; bottom: 0; height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4; box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06); z-index: 30;
}
.al-nav-brand, .al-nav-logout { display: none; }
.al-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89; font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 64px; padding: 6px 4px; border-radius: 10px;
}
.al-nav-item.active { color: #1c8ea4; font-weight: 700; }

/* ================= TABLET (640px – 1023px) ================= */
@media (min-width: 640px) {
  .al-app { padding-bottom: 100px; }
  .al-header { padding: 28px 32px; border-radius: 0 0 36px 36px; }
  .al-title { font-size: 28px; }
  .al-sub { font-size: 14px; }
  .al-export { height: 38px; font-size: 12.5px; padding: 0 20px; }

  .al-content { padding: 24px 32px 0; }
  .al-toolbar { flex-direction: row; align-items: center; }
  .al-search { flex: 1; }
  .al-selects { display: flex; }
  .al-selects select { min-width: 140px; }
  .al-toast { bottom: 108px; }

  .al-nav {
    left: 50%; right: auto; transform: translateX(-50%);
    width: min(480px, calc(100% - 48px)); bottom: 16px; height: 70px;
    border: 1px solid #eef1f4; border-radius: 22px; box-shadow: 0 8px 28px rgba(20, 50, 70, 0.14);
  }
  .al-nav-item { font-size: 11px; min-width: 88px; }
}

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .al-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }

  .al-nav {
    position: sticky; top: 0; left: auto; bottom: auto; transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .al-nav-brand {
    display: flex; align-items: center; gap: 10px; padding: 4px 12px 24px;
    font-size: 18px; font-weight: 800; color: #1c8ea4;
  }
  .al-nav-brand small { display: block; font-size: 10px; font-weight: 700; letter-spacing: 0.8px; color: #6f7d89; text-transform: uppercase; }
  .al-nav-brand .al-logo { width: 34px; height: 34px; border: 1px solid #d7e9ee; }
  .al-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px; transition: background 0.2s ease;
  }
  .al-nav-item:hover { background: #f0f6f8; }
  .al-nav-item.active { background: #e3f4f7; }
  .al-nav-logout {
    display: block; margin-top: auto; height: 42px; border-radius: 21px; cursor: pointer;
    background: #fff; border: 1.5px solid #f2b8ba; color: #c4262c; font-size: 13px; font-weight: 800;
    transition: background 0.2s ease;
  }
  .al-nav-logout:hover { background: #fff3f3; }

  /* Brand + logout live in the sidebar on desktop */
  .al-brand, .al-logout-sm { display: none; }
  .al-header-top { display: none; }

  .al-header { padding: 34px 48px 30px; border-radius: 0 0 40px 40px; }
  .al-title { font-size: 32px; }
  .al-content { padding: 32px 48px 48px; }
  .al-toast { bottom: 32px; }

  /* Table layout */
  .al-thead, .al-row-btn { display: grid; grid-template-columns: 180px 1.3fr 1.5fr 1fr 100px; gap: 16px; align-items: center; }
  .al-thead {
    padding: 0 20px 10px; font-size: 11px; font-weight: 800; letter-spacing: 0.6px;
    text-transform: uppercase; color: #8a97a3;
  }
  .al-table ul { gap: 8px; }
  .al-row-btn { padding: 14px 20px; transition: background 0.2s ease; }
  .al-row-btn:hover { background: #f6fafb; }
  .al-time, .al-actor, .al-action, .al-target, .al-status-cell { grid-column: auto; grid-row: auto; margin: 0; }
  .al-time { font-size: 12px; }
  .al-action { font-size: 13.5px; }
  .al-target { font-size: 12.5px; }
  .al-detail { margin: 0 20px; display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; align-items: start; }
  .al-detail p { margin: 0; }
  .al-detail dl { grid-template-columns: repeat(4, auto); }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;
