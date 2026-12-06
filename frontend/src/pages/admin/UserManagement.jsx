import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminPage, ConfirmModal, Field, Icon, Modal, PasswordField,
  cleanDisplayName, getInitials, useToastState,
} from "./AdminUI";
import {
  addStaff, currentAccount, fmtDateTime, getOwnerAuditLogs, getTeam,
  passwordError, resetPassword, setActive, setRole, validateStaffForm,
} from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX                                     ║
   ║  User Management: add staff, change roles,        ║
   ║  reset passwords, deactivate                      ║
   ╚═══════════════════════════════════════════════════╝ */

/* ── Rotating avatar palette ──────────────────────── */
const AVT = [
  ["#CFF0F7","#0E4F6B"],
  ["#E2E8F0","#334155"],
  ["#FEF0D0","#92400E"],
  ["#D1FAE5","#065F46"],
];
function avatarStyle(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return AVT[h % AVT.length];
}

function fmtRel(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

export default function UserManagement() {
  const [team, setTeam] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(true);
  const me         = currentAccount();
  const [toastEl, toast] = useToastState();

  const [query,      setQuery]      = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modal,      setModal]      = useState(null); // "add" | { reset: account }
  const [confirm,    setConfirm]    = useState(null); // { kind, account, role }

  const refreshTeam = useCallback(async () => {
    try {
      setTeam(await getTeam());
    } catch (error) {
      toast(error.message || "Could not load staff accounts.", "error");
    } finally {
      setLoadingTeam(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    getTeam()
      .then((accounts) => { if (active) setTeam(accounts); })
      .catch((error) => { if (active) toast(error.message || "Could not load staff accounts.", "error"); })
      .finally(() => { if (active) setLoadingTeam(false); });
    return () => { active = false; };
  }, [toast]);

  /* Stats */
  const stats = {
    owners:   team.filter((a) => a.role === "owner" && a.active).length,
    staff:    team.filter((a) => a.role === "staff" && a.active).length,
    inactive: team.filter((a) => !a.active).length,
  };

  /* Filtered list */
  const list = useMemo(() => filterTeam(team, query, roleFilter), [team, query, roleFilter]);
  const filtersOn = query.trim() !== "" || roleFilter !== "All";

  const effectiveSelectedId = selectedId || list[0]?.id || null;
  const selected = team.find((a) => a.id === effectiveSelectedId) || null;

  const isMe = (a) => !!me && me.id === a.id;

  /* Search sanitizer */
  const onSearch = (e) =>
    setQuery(e.target.value.replace(/[^\p{L}\p{N}\s.@'_-]/gu, "").slice(0, 50));

  function clearFilters() {
    setQuery("");
    setRoleFilter("All");
  }

  function selectUser(a) {
    setSelectedId(a.id);
    if (isMobile()) setDrawerOpen(true);
  }

  /* ── Existing handlers, unchanged ─────────────── */
  async function activate(account) {
    const r = await setActive(account.id, true);
    if (r.ok) toast(account.name + " is active again.");
    else toast(r.error, "error");
    if (r.ok) await refreshTeam();
  }

  async function runConfirm() {
    const { kind, account, role } = confirm;
    const r = await (kind === "role"
      ? setRole(account.id, role)
      : setActive(account.id, false));
    if (r.ok) toast(kind === "role"
      ? account.name + " is now " + role + "."
      : account.name + " was deactivated.");
    else toast(r.error, "error");
    setConfirm(null);
    if (r.ok) await refreshTeam();
  }

  return (
    <AdminPage
      title="User Management"
      subtitle="Add staff, change roles and turn accounts on or off."
      className="admin-users-page"
      showNotifications={false}
    >
      {/* ── Stat cards ──────────────────────────── */}
      <div className="um-stats">
        <div className="um-stat-card um-stat-purple">
          <div className="um-stat-tile" style={{ background: "#CCFBF1" }}>
            <Icon name="crown" size={20} style={{ color: "#115E59" }} />
          </div>
          <div className="um-stat-body">
            <span className="um-stat-label">Owners</span>
            <strong className="um-stat-num">{stats.owners}</strong>
          </div>
        </div>
        <div className="um-stat-card um-stat-blue">
          <div className="um-stat-tile" style={{ background: "#CFF0F7" }}>
            <Icon name="users" size={20} style={{ color: "#0E4F6B" }} />
          </div>
          <div className="um-stat-body">
            <span className="um-stat-label">Staff</span>
            <strong className="um-stat-num">{stats.staff}</strong>
          </div>
        </div>
        <div className="um-stat-card um-stat-gray">
          <div className="um-stat-tile" style={{ background: "#F1F5F9" }}>
            <Icon name="user-off" size={20} style={{ color: "#94A3B8" }} />
          </div>
          <div className="um-stat-body">
            <span className="um-stat-label">Inactive</span>
            <strong className="um-stat-num">{stats.inactive}</strong>
          </div>
        </div>
      </div>

      {/* ── Toolbar ─────────────────────────────── */}
      <div className="ad-bar um-toolbar">
        <div className="um-search-wrap">
          <span className="um-search-icon" aria-hidden="true">
            <Icon name="search" size={15} />
          </span>
          <input
            type="search"
            className="um-search-input"
            placeholder="Search name, email or staff ID"
            aria-label="Search accounts"
            value={query}
            onChange={onSearch}
            maxLength={50}
            autoComplete="off"
          />
        </div>
        <select
          className="um-select"
          aria-label="Role filter"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="All">All roles</option>
          <option value="owner">Owners</option>
          <option value="staff">Staff</option>
        </select>
      </div>

      {/* ── Split layout ─────────────────────────── */}
      {loadingTeam ? (
        <div className="um-empty" role="status"><strong>Loading staff accounts…</strong></div>
      ) : team.length === 0 ? (
        /* First-run empty state */
        <div className="um-empty">
          <span className="um-empty-icon" aria-hidden="true">
            <Icon name="users" size={28} />
          </span>
          <strong>No staff accounts yet</strong>
          <p>Create the first staff account to begin managing shop access.</p>
          <button
            type="button"
            className="ad-btn primary small"
            onClick={() => setModal("add")}
          >
            Add staff account
          </button>
        </div>
      ) : (
        <div className="um-layout">

          {/* ── LEFT: user list ─────────────────── */}
          <div className="um-list-col">
            {list.length === 0 ? (
              <div className="um-empty um-empty-inline">
                <span className="um-empty-icon" aria-hidden="true">
                  <Icon name="user" size={24} />
                </span>
                <strong>No users found</strong>
                <p>Try a different search or filter.</p>
                {filtersOn && (
                  <button
                    type="button"
                    className="ad-btn ghost small"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="um-list" aria-label="User accounts">
                {list.map((a) => {
                  const sel = a.id === effectiveSelectedId;
                  const [avBg, avFg] = avatarStyle(a.id + a.email);
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        className={"um-row" + (sel ? " um-row-sel" : "")}
                        aria-current={sel ? "true" : undefined}
                        onClick={() => selectUser(a)}
                      >
                        <span
                          className="um-avatar-sm"
                          style={{ background: avBg, color: avFg }}
                          aria-hidden="true"
                        >
                          {getInitials(a.name, a.role)}
                        </span>

                        <div className="um-row-body">
                          <div className="um-row-name-row">
                            <span className="um-row-name">
                              {cleanDisplayName(a.name)}
                            </span>
                            <span
                              className={"um-role-pill um-role-" + a.role}
                            >
                              {a.role === "owner" ? "Owner" : "Staff"}
                            </span>
                            {isMe(a) && (
                              <span className="um-you">you</span>
                            )}
                          </div>
                          <span className="um-row-email">{a.email}</span>
                        </div>

                        <div className="um-row-right">
                          <span
                            className={"um-status-pill" + (a.active ? " active" : "")}
                          >
                            {a.active ? "Active" : "Inactive"}
                          </span>
                          <span
                            className="um-last-login"
                            title={a.createdAt ? fmtDateTime(a.createdAt) : "Account creation date unavailable"}
                          >
                            {fmtRel(a.createdAt)}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Add staff tile */}
            <button
              type="button"
              className="um-add-tile"
              onClick={() => setModal("add")}
            >
              <Icon name="plus" size={14} />
              Add a staff account
            </button>
          </div>

          {/* ── RIGHT: profile panel ─────────────── */}
          <aside
            className={"um-panel" + (drawerOpen ? " open" : "")}
            aria-live="polite"
            aria-label="User profile"
          >
            {/* Mobile back */}
            <button
              type="button"
              className="um-panel-back"
              onClick={() => setDrawerOpen(false)}
            >
              <Icon name="arrow-left" size={16} /> Back
            </button>
            {drawerOpen && (
              <div
                className="um-backdrop"
                onClick={() => setDrawerOpen(false)}
              />
            )}

            {selected ? (
              <ProfilePanel
                account={selected}
                isMe={isMe(selected)}
                onRoleChange={(role) => { setDrawerOpen(false); setModal(null); setConfirm({ kind: "role", account: selected, role }); }}
                onReset={() => { setDrawerOpen(false); setConfirm(null); setModal({ reset: selected }); }}
                onDeactivate={() => { setDrawerOpen(false); setModal(null); setConfirm({ kind: "off", account: selected }); }}
                onActivate={() => activate(selected)}
              />
            ) : (
              <div className="um-panel-placeholder">
                <Icon name="user" size={32} />
                <p>Select a user to see their profile.</p>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ── Modals (unchanged logic) ─────────────── */}
      {modal === "add" && (
        <AddModal
          team={team}
          onClose={() => setModal(null)}
          onDone={async (msg) => { setModal(null); await refreshTeam(); toast(msg); }}
        />
      )}
      {modal && modal.reset && (
        <ResetModal
          account={modal.reset}
          onClose={() => setModal(null)}
          onDone={async (msg) => { setModal(null); await refreshTeam(); toast(msg); }}
        />
      )}
      {confirm && (
        <ConfirmModal
          title={confirm.kind === "role" ? "Change role?" : "Deactivate account?"}
          text={confirmText(confirm)}
          confirmLabel={confirm.kind === "role" ? "Change role" : "Deactivate"}
          danger={confirm.kind === "off" || confirm.role === "staff"}
          onConfirm={runConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ═══════════════════════════════════════════════════════
   PROFILE PANEL
   ═══════════════════════════════════════════════════════ */

function ProfilePanel({ account: a, isMe, onRoleChange, onReset, onDeactivate, onActivate }) {
  const [avBg, avFg] = avatarStyle(a.id + a.email);
  const [activity, setActivity] = useState([]);
  const [activityError, setActivityError] = useState("");

  useEffect(() => {
    let active = true;
    getOwnerAuditLogs({ search: a.name, pageSize: 50 })
      .then(({ items }) => {
        if (!active) return;
        const actorName = cleanDisplayName(a.name).toLowerCase();
        setActivity(items
          .filter((entry) => (entry.actor || "").toLowerCase().includes(actorName))
          .slice(0, 5));
        setActivityError("");
      })
      .catch((error) => {
        if (!active) return;
        setActivityError(error.message || "Recent activity could not be loaded.");
      });
    return () => { active = false; };
  }, [a.name]);

  return (
    <div className="um-profile">
      {/* 1. Header: avatar + name + email + status */}
      <div className="um-profile-head">
        <span
          className="um-avatar-lg"
          style={{ background: avBg, color: avFg }}
          aria-hidden="true"
        >
          {getInitials(a.name, a.role)}
        </span>
        <div className="um-profile-ident">
          <span className="um-profile-name">{cleanDisplayName(a.name)}</span>
          <span className="um-profile-email">{a.email}</span>
          <span className={"um-status-pill" + (a.active ? " active" : "")}>
            {a.active ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      {/* 2. Info tiles */}
      <div className="um-info-tiles">
        <div className="um-info-tile">
          <span className="um-info-tile-l">Account ID</span>
          <span className="um-info-tile-v">{a.accountId || "—"}</span>
        </div>
        <div className="um-info-tile">
          <span className="um-info-tile-l">Account created</span>
          <span className="um-info-tile-v">{fmtDateTime(a.createdAt)}</span>
        </div>
      </div>

      {/* 3. Role segmented control */}
      <div className="um-section">
        <h4 className="um-section-title">Role</h4>
        <div
          className="um-role-seg"
          title={isMe ? "You can't change your own role" : undefined}
        >
          {["owner", "staff"].map((r) => (
            <button
              key={r}
              type="button"
              className={"um-role-seg-btn" + (a.role === r ? " is-active" : "")}
              disabled={isMe}
              onClick={() => !isMe && a.role !== r && onRoleChange(r)}
            >
              {r === "owner" ? "Owner" : "Staff"}
            </button>
          ))}
        </div>
        {isMe && (
          <p className="um-role-hint">You can't change your own role.</p>
        )}
      </div>

      {/* 4. Recent activity (audit log) */}
      {(activity.length > 0 || activityError) && (
        <div className="um-section">
          <h4 className="um-section-title">Recent activity</h4>
          {activityError ? <p role="status">{activityError}</p> : null}
          <ul className="um-activity-list">
            {activity.map((e) => (
              <li key={e.id} className="um-activity-row">
                <span className="um-activity-dot" aria-hidden="true" />
                <span className="um-activity-text">
                  <span className="um-activity-action">{e.action}</span>
                  {e.target ? ": " + e.target : ""}
                </span>
                <span className="um-activity-time" title={fmtDateTime(e.at)}>
                  {fmtRel(e.at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 5. Actions */}
      <div className="um-profile-actions">
        <button
          type="button"
          className="ad-btn ghost small um-action-reset"
          onClick={onReset}
        >
          <Icon name="key" size={13} /> Reset password
        </button>

        {a.active ? (
          <button
            type="button"
            className="um-deactivate-btn"
            disabled={isMe}
            title={isMe ? "You can't deactivate your own account" : undefined}
            onClick={() => !isMe && onDeactivate()}
          >
            Deactivate
          </button>
        ) : (
          <button
            type="button"
            className="ad-btn primary small"
            onClick={onActivate}
          >
            Activate
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MODALS (logic identical to original)
   ═══════════════════════════════════════════════════════ */

function AddModal({ team, onClose, onDone }) {
  const [form, setForm] = useState({
    name: "", email: "",
    role: "staff",
    password: "", confirm: "",
  });
  const [touched, setTouched]       = useState({});
  const [submitted, setSubmitted]   = useState(false);
  const [busy, setBusy]             = useState(false);
  const [notice, setNotice]         = useState("");
  const [generated, setGenerated]   = useState("");

  const errors = useMemo(() => {
    const e = validateStaffForm(form, team);
    if (!form.confirm) e.confirm = "Confirm the password.";
    else if (form.confirm !== form.password) e.confirm = "Passwords do not match.";
    return e;
  }, [form, team]);

  const show = (f) => (touched[f] || submitted) && errors[f];
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }));
  const set  = (f) => (e) => { setForm((p) => ({ ...p, [f]: e.target.value })); setNotice(""); };

  function generate() {
    const pw = generatePassword();
    setForm((p) => ({ ...p, password: pw, confirm: pw }));
    setGenerated(pw);
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice("");
    if (Object.keys(errors).length) return;
    setBusy(true);
    let done = false;
    try { await addStaff(form); done = true; }
    catch (error) { setNotice(error.message || "Could not create the staff account."); }
    setBusy(false);
    if (done) onDone("Account added. Share the password with " + form.name.trim().split(" ")[0] + " in person.");
  }

  return (
      <Modal wide title="Add staff account" onClose={onClose}
      footer={<>
        <button type="button" className="ad-btn ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="add-form" className="ad-btn primary" disabled={busy}>
          {busy ? "Please wait..." : "Add account"}
        </button>
      </>}
    >
      {notice && <div className="ad-notice error" role="alert">{notice}</div>}
      <form id="add-form" onSubmit={submit} noValidate>
        <div className="ad-form-grid">
          <div className="full">
            <Field id="us-name" label="Full name" error={show("name")} maxLength={60} autoComplete="off" value={form.name} onChange={set("name")} onBlur={blur("name")} />
          </div>
          <Field id="us-email" label="Email" type="email" inputMode="email" autoCapitalize="none" error={show("email")} maxLength={100} autoComplete="off" value={form.email} onChange={set("email")} onBlur={blur("email")} />
          <div className="full ad-modal-lead">Role: <strong>Staff</strong>. An existing Owner can grant or change account roles.</div>
          <PasswordField id="us-password" label="Temporary password" hint="At least 8 characters with upper case, lower case and a number." error={show("password")} maxLength={64} autoComplete="new-password" value={form.password} onChange={set("password")} onBlur={blur("password")} />
          <PasswordField id="us-confirm" label="Confirm password" error={show("confirm")} maxLength={64} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} onBlur={blur("confirm")} />
        </div>
        <div className="ad-btn-row">
          <button type="button" className="ad-btn ghost small" onClick={generate}>Make a strong password</button>
        </div>
        {generated && form.password === generated && (
          <p className="ad-gen">New password: <code>{generated}</code>. Copy it now. It will not be shown again.</p>
        )}
      </form>
    </Modal>
  );
}

function ResetModal({ account, onClose, onDone }) {
  const [form, setForm]             = useState({ password: "", confirm: "" });
  const [touched, setTouched]       = useState({});
  const [submitted, setSubmitted]   = useState(false);
  const [busy, setBusy]             = useState(false);
  const [notice, setNotice]         = useState("");

  const errors = useMemo(() => {
    const e = {};
    const p = passwordError(form.password);
    if (p) e.password = p;
    if (!form.confirm) e.confirm = "Confirm the password.";
    else if (form.confirm !== form.password) e.confirm = "Passwords do not match.";
    return e;
  }, [form]);

  const show = (f) => (touched[f] || submitted) && errors[f];
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }));
  const set  = (f) => (e) => { setForm((p) => ({ ...p, [f]: e.target.value })); setNotice(""); };

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice("");
    if (Object.keys(errors).length) return;
    setBusy(true);
    let result = null;
    try { result = await resetPassword(account.id, form.password); }
    catch { setNotice("Something went wrong. Please use https or localhost and try again."); }
    setBusy(false);
    if (!result) return;
    if (!result.ok) setNotice(result.error);
    else onDone("Password reset for " + account.name + ".");
  }

  return (
    <Modal title="Reset password" onClose={onClose}
      footer={<>
        <button type="button" className="ad-btn ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="reset-form" className="ad-btn primary" disabled={busy}>
          {busy ? "Please wait..." : "Reset password"}
        </button>
      </>}
    >
      <p className="ad-modal-lead">{cleanDisplayName(account.name)} · Account {account.accountId}</p>
      {notice && <div className="ad-notice error" role="alert">{notice}</div>}
      <form id="reset-form" onSubmit={submit} noValidate>
        <PasswordField id="rs-password" label="New password" hint="At least 8 characters with upper case, lower case and a number." error={show("password")} maxLength={64} autoComplete="new-password" value={form.password} onChange={set("password")} onBlur={blur("password")} />
        <PasswordField id="rs-confirm" label="Confirm new password" error={show("confirm")} maxLength={64} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} onBlur={blur("confirm")} />
      </form>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════
   PART 2 — LOGIC (unchanged)
   ═══════════════════════════════════════════════════════ */

function filterTeam(team, query, roleFilter) {
  const q = query.trim().toLowerCase();
  return team.filter((a) => {
    if (roleFilter !== "All" && a.role !== roleFilter) return false;
    if (!q) return true;
    return (
      (a.name || "").toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q) ||
      (a.phone || "").includes(q) ||
      (a.accountId || "").toLowerCase().includes(q)
    );
  });
}

function confirmText({ kind, account, role }) {
  if (kind === "off")
    return cleanDisplayName(account.name) + " will not be able to sign in. Their past work stays in the history. You can turn the account back on any time.";
  if (role === "owner")
    return "Make " + cleanDisplayName(account.name) + " an owner? Owners can see all income and manage staff, services and settings.";
  return "Change " + cleanDisplayName(account.name) + " to staff? They will lose access to reports, users, services and settings.";
}

function isMobile() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;
}

function generatePassword() {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = upper + lower + digits;
  const randomInt = (n) => { const a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] % n; };
  const pick = (c) => c[randomInt(c.length)];
  const chars = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < 12) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join("");
}
