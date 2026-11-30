import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminPage, Icon, cleanDisplayName, useToastState } from "./AdminUI";
import { getOwnerAuditLogs } from "../../services/adminService";
import "../../styles/admin.css";

/* =====================================================================
   AuditLog.jsx  –  Timeline + details split layout.
   All filtering, sorting, and export logic preserved unchanged.
   ===================================================================== */

const CATEGORIES = [
  { key: "all",      label: "All",      dot: null        },
  { key: "orders",   label: "Orders",   dot: "#0891B2"   },
  { key: "payments", label: "Payments", dot: "#10B981"   },
  { key: "pickup",   label: "Pickup",   dot: "#8B5CF6"   },
  { key: "security", label: "Security", dot: "#64748B"   },
  { key: "settings", label: "Settings", dot: "#0EA5E9"   },
];

const PAGE_SIZE = 20;

/* ── Category → icon tile style ───────────────────────── */
const CAT_STYLE = {
  orders:   { tile: "#CFF0F7", iconColor: "#0E4F6B" },
  payments: { tile: "#D1FAE5", iconColor: "#065F46" },
  pickup:   { tile: "#EDE7FE", iconColor: "#5B21B6" },
  security: { tile: "#E2E8F0", iconColor: "#334155" },
  settings: { tile: "#E0F2FE", iconColor: "#075985" },
};
const CAT_ICON = {
  orders:   "package-import",
  payments: "coin",
  pickup:   "package",
  security: "shield-lock",
  settings: "settings",
};

/* ── Helpers ───────────────────────────────────────────── */
function guessCategory(action = "") {
  const a = action.toLowerCase();
  if (a.includes("booking") || a.includes("status") || a.includes("order") || a.includes("weight")) return "orders";
  if (a.includes("payment")) return "payments";
  if (a.includes("pickup") || a.includes("released") || a.includes("qr")) return "pickup";
  if (a.includes("login") || a.includes("password") || a.includes("account") || a.includes("role")) return "security";
  if (a.includes("setting") || a.includes("service") || a.includes("price")) return "settings";
  return "orders";
}

function parseActor(actorStr = "") {
  const roleMatch = actorStr.match(/\((\w+)\)\s*$/);
  const rawRole = roleMatch ? roleMatch[1] : null;
  const name = cleanDisplayName(actorStr);
  const role = rawRole || "system";
  return { name, role };
}

function orderIdFromEntry(entry) {
  const text = (entry.target || "") + " " + (entry.action || "") + " " + (entry.detail || "");
  const m = text.match(/#(LG-[\w-]+)/i);
  return m ? m[1] : null;
}

function fmtTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
}
function fmtFull(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) +
         " · " +
         d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
}
function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}
function dayBucket(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "earlier";
  const now   = new Date(); now.setHours(0,0,0,0);
  const that  = new Date(d); that.setHours(0,0,0,0);
  const diff  = (now - that) / 86400000;
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  return fmtDate(iso);
}

function isMobile() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;
}

/* ── Rotating avatar palette ──────────────────────────── */
const AVT = [
  ["#CFF0F7","#0E4F6B"],
  ["#EDE7FE","#5B21B6"],
  ["#FEF0D0","#92400E"],
  ["#D1FAE5","#065F46"],
];
function avatarStyle(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return AVT[h % AVT.length];
}
function initials(name = "") {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

export default function AuditLog() {
  const [toastEl, toast] = useToastState();

  const [rawLogs, setRawLogs]  = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState("");
  const [query,    setQuery]    = useState("");
  const [category, setCategory] = useState("all");
  const [role,     setRole]     = useState("all");
  const [sort,     setSort]     = useState("newest");
  const [page,     setPage]     = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadAuditLogs = useCallback(async () => {
    setLogsLoading(true);
    setLogsError("");
    try {
      const result = await getOwnerAuditLogs();
      setRawLogs(result.items);
    } catch (error) {
      setLogsError(error.message || "Could not load saved audit entries.");
    } finally {
      setLogsLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(loadAuditLogs, 0);
    return () => window.clearTimeout(timer);
  }, [loadAuditLogs]);

  /* Enrich entries with derived fields — same logic as original */
  const logs = useMemo(() =>
    rawLogs.map((l) => ({
      ...l,
      category: l.category || guessCategory(l.action),
      status:   l.status   || "success",
      _parsed:  parseActor(l.actor || ""),
    })),
  [rawLogs]);

  /* Filtered list (same logic as original) */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = logs.filter((l) => {
      if (category !== "all" && l.category !== category) return false;
      if (role !== "all" && (l._parsed.role || "").toLowerCase() !== role.toLowerCase()) return false;
      if (!q) return true;
      return [l.actor, l.action, l.target, l.detail, l.ip || ""]
        .some((v) => String(v).toLowerCase().includes(q));
    });
    return list.sort((a, b) =>
      sort === "newest"
        ? new Date(b.at || b.time) - new Date(a.at || a.time)
        : new Date(a.at || a.time) - new Date(b.at || b.time)
    );
  }, [logs, query, category, role, sort]);

  /* Stats */
  const failedCount   = useMemo(() => logs.filter((l) => l.status === "failed").length, [logs]);
  const securityCount = useMemo(() => logs.filter((l) => l.category === "security").length, [logs]);
  const filtersActive = query || category !== "all" || role !== "all" || sort !== "newest";

  /* Pagination */
  const pages   = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /* Group by date bucket */
  const grouped = useMemo(() => {
    const g = {};
    visible.forEach((l) => {
      const b = dayBucket(l.at || l.time);
      if (!g[b]) g[b] = [];
      g[b].push(l);
    });
    return g;
  }, [visible]);
  const buckets = useMemo(() => {
    const order = [];
    if (grouped["today"])     order.push("today");
    if (grouped["yesterday"]) order.push("yesterday");
    Object.keys(grouped).forEach((k) => {
      if (k !== "today" && k !== "yesterday") order.push(k);
    });
    return order;
  }, [grouped]);
  const BUCKET_LABEL = { today: "Today", yesterday: "Yesterday" };

  const effectiveSelectedId = selectedId || (!isMobile() ? logs[0]?.id : null);
  const selected = logs.find((l) => l.id === effectiveSelectedId) || null;

  function selectEntry(l) {
    setSelectedId(l.id);
    if (isMobile()) setDrawerOpen(true);
  }
  function clearFilters() {
    setQuery(""); setCategory("all"); setRole("all"); setSort("newest"); setPage(1); setSelectedId(null);
  }

  /* Export — identical to original */
  function exportCsv() {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Time","Actor","Role","Action","Target","Status","IP","Details"],
      ...filtered.map((l) => [
        fmtFull(l.at || l.time), l.actor, l._parsed.role,
        l.action, l.target, l.status, l.ip || "—", l.detail || l.details || "",
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "laundrygo-audit-log.csv"; a.click();
    URL.revokeObjectURL(url);
    toast("Exported " + filtered.length + " entries.");
  }

  return (
    <AdminPage
      title="Audit Log"
      subtitle="Who did what, and when."
      actions={
        <button
          type="button"
          className="ad-btn ghost small"
          disabled={filtered.length === 0}
          onClick={exportCsv}
        >
          <Icon name="download" size={14} /> Export CSV
        </button>
      }
    >
      {/* ── Stat cards ──────────────────────────── */}
      <div className="al-stats">
        <div className="al-stat al-stat-blue">
          <div className="al-stat-tile" style={{ background: "#CFF0F7" }}>
            <Icon name="list-details" size={20} style={{ color: "#0E4F6B" }} />
          </div>
          <div className="al-stat-body">
            <span className="al-stat-label">Recorded actions</span>
            <strong className="al-stat-num">{logs.length}</strong>
          </div>
        </div>
        <div className="al-stat al-stat-red">
          <div className="al-stat-tile" style={{ background: "#FEE2E2" }}>
            <Icon name="alert-triangle" size={20} style={{ color: "#991B1B" }} />
          </div>
          <div className="al-stat-body">
            <span className="al-stat-label">Failed</span>
            <strong className="al-stat-num">{failedCount}</strong>
          </div>
        </div>
        <div className="al-stat al-stat-gray">
          <div className="al-stat-tile" style={{ background: "#E2E8F0" }}>
            <Icon name="shield-lock" size={20} style={{ color: "#334155" }} />
          </div>
          <div className="al-stat-body">
            <span className="al-stat-label">Security events</span>
            <strong className="al-stat-num">{securityCount}</strong>
          </div>
        </div>
      </div>

      {/* ── Toolbar ─────────────────────────────── */}
      <div className="ad-bar al-toolbar">
        <div className="al-search-wrap">
          <span className="al-search-icon" aria-hidden="true">
            <Icon name="search" size={15} />
          </span>
          <input
            type="search"
            className="al-search-input"
            placeholder="Search actor, action, order…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            aria-label="Search audit log"
          />
        </div>
        <select
          className="al-select"
          value={role}
          onChange={(e) => { setRole(e.target.value); setPage(1); }}
          aria-label="Filter by role"
        >
          <option value="all">All roles</option>
          <option value="owner">Owner</option>
          <option value="admin">Admin</option>
          <option value="staff">Staff</option>
          <option value="system">System</option>
        </select>
        <select
          className="al-select"
          value={sort}
          onChange={(e) => { setSort(e.target.value); setPage(1); }}
          aria-label="Sort order"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {/* ── Category pills ──────────────────────── */}
      <div className="al-cats" role="tablist" aria-label="Category filter">
        {CATEGORIES.map((c) => {
          const on = category === c.key;
          return (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={on}
              className={"al-cat-btn" + (on ? " on" : "")}
              onClick={() => { setCategory(c.key); setPage(1); }}
            >
              {c.dot && (
                <span
                  className="al-cat-dot"
                  style={{ background: on ? "rgba(255,255,255,.75)" : c.dot }}
                  aria-hidden="true"
                />
              )}
              {c.label}
            </button>
          );
        })}
      </div>

      <p className="al-count ad-muted" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
        {filtersActive && (
          <button
            type="button"
            className="al-clear-link"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        )}
      </p>

      {/* ── Split layout ─────────────────────────── */}
      {logsLoading ? (
        <p className="ad-hint" role="status">Loading saved audit entries…</p>
      ) : logsError ? (
        <div className="al-empty" role="alert">
          <strong>Audit log unavailable</strong>
          <p>{logsError}</p>
          <button type="button" className="ad-btn ghost small" onClick={loadAuditLogs}>Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="al-empty">
          <span className="al-empty-icon" aria-hidden="true">
            <Icon name="shield-check" size={28} />
          </span>
          <strong>No activity found</strong>
          <p>Try widening your filters to see more entries.</p>
          {filtersActive && (
            <button type="button" className="ad-btn ghost small" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="al-layout">

          {/* ── LEFT: timeline ─────────────────── */}
          <div className="al-timeline-col">
            <ul className="al-timeline" aria-label="Audit log entries">
              {buckets.map((bucket) => (
                <li key={bucket} className="al-bucket">
                  <div className="al-bucket-label">
                    {BUCKET_LABEL[bucket] || bucket}
                  </div>
                  <ul>
                    {grouped[bucket].map((l) => {
                      const sel     = l.id === effectiveSelectedId;
                      const failed  = l.status === "failed";
                      const catSt   = CAT_STYLE[l.category] || CAT_STYLE.orders;
                      const catIcon = failed ? "shield-x" : (l._parsed.role === "system" ? "settings" : CAT_ICON[l.category] || "list-details");
                      const { name: actorName, role: actorRole } = l._parsed;
                      const ordId   = orderIdFromEntry(l);

                      return (
                        <li key={l.id}>
                          <button
                            type="button"
                            className={
                              "al-entry" +
                              (sel    ? " al-entry-sel"    : "") +
                              (failed ? " al-entry-failed" : "")
                            }
                            aria-current={sel ? "true" : undefined}
                            onClick={() => selectEntry(l)}
                          >
                            {/* Icon tile */}
                            <span
                              className="al-entry-tile"
                              style={{
                                background: failed ? "#FEE2E2" : catSt.tile,
                                color:      failed ? "#991B1B" : catSt.iconColor,
                              }}
                              aria-hidden="true"
                            >
                              <Icon name={catIcon} size={16} />
                            </span>

                            {/* Body */}
                            <span className="al-entry-body">
                              <span className="al-entry-title">
                                {l.action}
                                {ordId && (
                                  <span className="al-entry-orderid"> · #{ordId}</span>
                                )}
                              </span>
                              <span className="al-entry-actor">
                                {actorName === "System" ? "System" : actorName}
                                {actorRole && actorRole !== "system" && (
                                  <span className={"al-role-pill al-role-" + actorRole.toLowerCase()}>
                                    {actorRole.charAt(0).toUpperCase() + actorRole.slice(1)}
                                  </span>
                                )}
                              </span>
                            </span>

                            {/* Right: time + status */}
                            <span className="al-entry-right">
                              <span
                                className="al-entry-time"
                                title={fmtFull(l.at || l.time)}
                              >
                                {fmtTime(l.at || l.time)}
                              </span>
                              {failed && (
                                <span className="al-failed-pill">Failed</span>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>

            {/* Pagination */}
            {pages > 1 && (
              <nav className="al-pager" aria-label="Pagination">
                <button
                  type="button"
                  className="ad-btn ghost small"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span className="al-pager-label">Page {page} of {pages}</span>
                <button
                  type="button"
                  className="ad-btn ghost small"
                  disabled={page === pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next →
                </button>
              </nav>
            )}
          </div>

          {/* ── RIGHT: detail panel ─────────────── */}
          <aside
            className={"al-panel" + (drawerOpen ? " open" : "")}
            aria-live="polite"
            aria-label="Audit entry details"
          >
            {/* Mobile back */}
            <button
              type="button"
              className="al-panel-back"
              onClick={() => setDrawerOpen(false)}
            >
              ← Back
            </button>
            {drawerOpen && (
              <div className="al-backdrop" onClick={() => setDrawerOpen(false)} />
            )}

            {selected ? (
              <DetailPanel entry={selected} />
            ) : (
              <div className="al-panel-placeholder">
                <Icon name="list-details" size={28} />
                <p>Select an entry to see details.</p>
              </div>
            )}
          </aside>
        </div>
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ═══════════════════════════════════════════════════════
   DETAIL PANEL
   ═══════════════════════════════════════════════════════ */

function DetailPanel({ entry: l, order = null }) {
  const failed   = l.status === "failed";
  const catSt    = CAT_STYLE[l.category] || CAT_STYLE.orders;
  const catIcon  = failed ? "shield-x" : (CAT_ICON[l.category] || "list-details");
  const { name: actorName, role: actorRole } = l._parsed;
  const ordId    = orderIdFromEntry(l);

  /* Info tiles — only show tiles that have real data */
  const tiles = [
    { label: "Done by", value: actorName, extra: actorRole },
    order ? { label: "Staff ID", value: order.phone || null } : null,
    { label: "Category", value: l.category ? l.category.charAt(0).toUpperCase() + l.category.slice(1) : null },
    l.ip ? { label: "IP address", value: l.ip } : null,
  ].filter(Boolean).filter((t) => t.value);

  /* "What changed" — only if the entry stores before/after values */
  const hasChanges = l.before != null && l.after != null;

  return (
    <div className="al-detail">
      {/* 1. Header */}
      <div className="al-detail-head">
        <span
          className="al-detail-tile"
          style={{
            background: failed ? "#FEE2E2" : catSt.tile,
            color:      failed ? "#991B1B" : catSt.iconColor,
          }}
          aria-hidden="true"
        >
          <Icon name={catIcon} size={22} />
        </span>
        <div className="al-detail-ident">
          <span className="al-detail-action">{l.action}</span>
          <span className="al-detail-ts">{fmtFull(l.at || l.time)}</span>
        </div>
        <span
          className={"al-status-pill" + (failed ? " failed" : " success")}
        >
          <span className="al-status-dot" aria-hidden="true" />
          {failed ? "Failed" : "Success"}
        </span>
      </div>

      {/* 2. Info tiles */}
      {tiles.length > 0 && (
        <div className="al-detail-tiles">
          {tiles.map((t) => (
            <div key={t.label} className="al-detail-tile-item">
              <span className="al-detail-tile-l">{t.label}</span>
              <span className="al-detail-tile-v">
                {t.value}
                {t.extra && t.extra !== "system" && (
                  <span className={"al-role-pill al-role-" + t.extra.toLowerCase()}>
                    {t.extra.charAt(0).toUpperCase() + t.extra.slice(1)}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Detail text (if any) */}
      {(l.detail || l.details) && (
        <div className="al-detail-text">
          {l.detail || l.details}
        </div>
      )}

      {/* 3. Related order block */}
      {ordId && (
        <div className="al-detail-section">
          <h4 className="al-detail-section-title">Related order</h4>
          {order ? (
            <div className="al-order-block">
              {(() => {
                const [avBg, avFg] = avatarStyle(order.customer);
                return (
                  <span className="al-order-avatar" style={{ background: avBg, color: avFg }} aria-hidden="true">
                    {initials(order.customer)}
                  </span>
                );
              })()}
              <div className="al-order-info">
                <span className="al-order-id">#{order.id} · {order.customer}</span>
                <span className="al-order-meta">
                  {order.total ? `₱${order.total}` : ""}
                  {order.payment?.method ? " · " + order.payment.method : ""}
                  {order.payment?.reference ? " · " + order.payment.reference : ""}
                </span>
              </div>
              <Link
                to={"/admin/orders/" + order.id}
                className="al-order-link"
                aria-label={"View order " + order.id}
              >
                View →
              </Link>
            </div>
          ) : (
            <div className="al-order-block al-order-block-link">
              <span className="al-order-id">#{ordId}</span>
              <Link
                to={"/admin/orders/" + ordId}
                className="al-order-link"
              >
                View →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 4. What changed (only if stored) */}
      {hasChanges && (
        <div className="al-detail-section">
          <h4 className="al-detail-section-title">What changed</h4>
          <div className="al-change-row">
            <span className="al-change-old">{String(l.before)}</span>
            <Icon name="arrowright" size={14} />
            <span className="al-change-new">{String(l.after)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
