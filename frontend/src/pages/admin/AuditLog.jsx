import { useEffect, useMemo, useState } from "react";
import { AdminPage, Icon, useToastState } from "./AdminUI";
import { getAudit } from "../../services/adminService";
import "../../styles/admin.css";

/* =====================================================================
   AuditLog.jsx  –  LaundryGo Admin Audit Log
   Uses AdminPage frame → consistent sidebar navigation.
   Uses admin.css for all styling (no inline <style>).
   Features: search, category + role filters, sort, pagination,
   expandable rows, CSV export.
   ===================================================================== */

const CATEGORIES = [
  { key: "all",      label: "All" },
  { key: "orders",   label: "Orders" },
  { key: "payments", label: "Payments" },
  { key: "pickup",   label: "Pickup" },
  { key: "security", label: "Security" },
  { key: "settings", label: "Settings" },
];

const PAGE_SIZE = 10;

const fmt = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-PH", {
        month: "short", day: "numeric", year: "numeric",
        hour: "numeric", minute: "2-digit",
      })
    : "—";

function guessCategory(action = "") {
  const a = action.toLowerCase();
  if (a.includes("booking") || a.includes("status") || a.includes("order") || a.includes("weight")) return "orders";
  if (a.includes("payment")) return "payments";
  if (a.includes("pickup") || a.includes("released") || a.includes("qr")) return "pickup";
  if (a.includes("login") || a.includes("password") || a.includes("account") || a.includes("role")) return "security";
  if (a.includes("setting") || a.includes("service") || a.includes("price")) return "settings";
  return "orders";
}

export default function AuditLog() {
  const [toastEl, toast] = useToastState();

  const [rawLogs, setRawLogs]   = useState(() => getAudit());
  const [query,    setQuery]    = useState("");
  const [category, setCategory] = useState("all");
  const [role,     setRole]     = useState("all");
  const [sort,     setSort]     = useState("newest");
  const [page,     setPage]     = useState(1);
  const [openId,   setOpenId]   = useState(null);

  // Enrich with category if not stored
  const logs = useMemo(
    () =>
      rawLogs.map((l) => ({
        ...l,
        category: l.category || guessCategory(l.action),
        // Parse role from actor string like "Ana Reyes (admin)"
        role: l.role || (l.actor && l.actor.match(/\((\w+)\)$/)?.[1]) || "System",
        status: l.status || "success",
      })),
    [rawLogs]
  );

  // Refresh when any admin page writes
  useEffect(() => {
    const refresh = () => setRawLogs(getAudit());
    window.addEventListener("lg-admin-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("lg-admin-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Back to page 1 when filters change
  useEffect(() => { setPage(1); setOpenId(null); }, [query, category, role, sort]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = logs.filter((l) => {
      if (category !== "all" && l.category !== category) return false;
      if (role !== "all" && (l.role || "").toLowerCase() !== role.toLowerCase()) return false;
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

  const pages   = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const failedCount = useMemo(() => logs.filter((l) => l.status === "failed").length, [logs]);
  const filtersActive = query || category !== "all" || role !== "all" || sort !== "newest";

  function exportCsv() {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Time", "Actor", "Role", "Action", "Target", "Status", "IP", "Details"],
      ...filtered.map((l) => [
        fmt(l.at || l.time), l.actor, l.role, l.action,
        l.target, l.status, l.ip || "—", l.detail || l.details || "",
      ]),
    ];
    const blob = new Blob(
      [rows.map((r) => r.map(esc).join(",")).join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );
    const url = URL.createObjectURL(blob);
    const a   = document.createElement("a");
    a.href     = url;
    a.download = "laundrygo-audit-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast("Exported " + filtered.length + " entries.");
  }

  const clearFilters = () => { setQuery(""); setCategory("all"); setRole("all"); setSort("newest"); };

  return (
    <AdminPage
      title="Audit Log"
      subtitle={logs.length + " recorded actions · " + failedCount + " failed"}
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
      {/* Toolbar */}
      <div className="ad-audit-toolbar">
        <div className="ad-audit-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a9bb5" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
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
        <select
          className="ad-audit-select"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          aria-label="Filter by role"
        >
          <option value="all">All roles</option>
          <option value="admin">Admin</option>
          <option value="staff">Staff</option>
          <option value="system">System</option>
        </select>
        <select
          className="ad-audit-select"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort order"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {/* Category chips */}
      <div className="ad-chips" role="tablist" aria-label="Category filter" style={{ marginTop: 12 }}>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={category === c.key}
            className={"ad-chip" + (category === c.key ? " on" : "")}
            onClick={() => setCategory(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Count + clear */}
      <p className="ad-count" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
        {filtersActive && (
          <button type="button" className="ad-link" style={{ marginLeft: 10, background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700 }} onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </p>

      {/* Log entries */}
      {filtered.length === 0 ? (
        <p className="ad-notif-empty">No log entries match your filters.</p>
      ) : (
        <div>
          {visible.map((l) => {
            const isOpen = openId === l.id;
            const roleName = (l.role || "system").toLowerCase();
            const status   = l.status || "success";
            return (
              <div key={l.id} className="ad-audit-row">
                <button
                  type="button"
                  className="ad-audit-row-btn"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : l.id)}
                >
                  <span className="ad-audit-time">{fmt(l.at || l.time)}</span>
                  <span className="ad-audit-action">{l.action}</span>
                  <span className="ad-audit-actor">
                    <b>{l.actor}</b>
                    <span className={"ad-audit-role " + roleName}>{l.role || "System"}</span>
                  </span>
                  <span className="ad-audit-target">{l.target}</span>
                  <span>
                    <span className={"ad-audit-status " + status}>{status}</span>
                  </span>
                </button>

                {isOpen && (
                  <div className="ad-audit-detail">
                    <p>{l.detail || l.details || "No additional details."}</p>
                    <dl>
                      <div><dt>Log ID</dt><dd>{l.id}</dd></div>
                      <div><dt>Timestamp</dt><dd>{fmt(l.at || l.time)}</dd></div>
                      <div><dt>IP address</dt><dd>{l.ip || "—"}</dd></div>
                      <div><dt>Category</dt><dd>{l.category}</dd></div>
                    </dl>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <nav className="ad-pager" aria-label="Pagination">
          <button
            type="button"
            className="ad-btn ghost small"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Previous
          </button>
          <span>Page {page} of {pages}</span>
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

      {toastEl}
    </AdminPage>
  );
}
