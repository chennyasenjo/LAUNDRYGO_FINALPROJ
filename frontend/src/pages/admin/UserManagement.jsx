import { useMemo, useState } from "react";
import { AdminPage, ConfirmModal, EmptyState, Field, Icon, Modal, PasswordField, Pill, useStore, useToastState } from "./AdminUI";
import {
  addStaff,
  currentAccount,
  fmtDateTime,
  getTeam,
  passwordError,
  resetPassword,
  setActive,
  setRole,
  validateStaffForm,
} from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  User Management: add staff, change roles,        ║
   ║  reset passwords, deactivate                      ║
   ╚═══════════════════════════════════════════════════╝ */

export default function UserManagement() {
  const team = useStore(getTeam);
  const me = currentAccount(); // the owner who is logged in (null if not connected yet)
  const [toastEl, toast] = useToastState();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [modal, setModal] = useState(null); // "add" | { reset: account }
  const [confirm, setConfirm] = useState(null); // { kind, account, role }

  const stats = {
    owners: team.filter((a) => a.role === "owner" && a.active).length,
    staff: team.filter((a) => a.role === "staff" && a.active).length,
    inactive: team.filter((a) => !a.active).length,
  };

  const list = useMemo(() => filterTeam(team, query, roleFilter), [team, query, roleFilter]);
  const isMe = (a) => !!me && me.id === a.id;

  // Only letters, numbers, spaces and . @ ' - are allowed in the search box
  const onSearch = (e) => setQuery(e.target.value.replace(/[^\p{L}\p{N}\s.@'_-]/gu, "").slice(0, 50));

  function activate(account) {
    const result = setActive(account.id, true);
    if (result.ok) toast(account.name + " is active again.");
    else toast(result.error, "error");
  }

  function runConfirm() {
    const { kind, account, role } = confirm;
    const result = kind === "role" ? setRole(account.id, role) : setActive(account.id, false);
    if (result.ok) toast(kind === "role" ? account.name + " is now " + role + "." : account.name + " was deactivated.");
    else toast(result.error, "error");
    setConfirm(null);
  }

  return (
    <AdminPage
      title="User Management"
      subtitle="Add staff, change roles and turn accounts on or off."
      actions={
        <button type="button" className="ad-btn primary" onClick={() => setModal("add")}>
          <Icon name="plus" /> {team.length === 0 ? "Add first owner" : "Add account"}
        </button>
      }
    >
      {/* Numbers */}
      <div className="ad-stats" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Owners</span>
          <strong className="ad-stat-value">{stats.owners}</strong>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Staff</span>
          <strong className="ad-stat-value">{stats.staff}</strong>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Inactive</span>
          <strong className="ad-stat-value">{stats.inactive}</strong>
        </div>
      </div>

      {/* Search */}
      <div className="ad-bar">
        <label className="ad-search">
          <Icon name="search" />
          <input type="search" placeholder="Search name, email or staff ID" aria-label="Search accounts" value={query} onChange={onSearch} maxLength={50} autoComplete="off" />
        </label>
        <select aria-label="Role filter" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="All">All roles</option>
          <option value="owner">Owners</option>
          <option value="staff">Staff</option>
        </select>
      </div>

      {/* Table */}
      {team.length === 0 ? (
        <div style={{ marginTop: 14 }}>
          <EmptyState
            title="No accounts yet"
            text="Add the first owner account to get started."
            action={
              <button type="button" className="ad-btn primary small" onClick={() => setModal("add")}>
                Add first owner
              </button>
            }
          />
        </div>
      ) : list.length === 0 ? (
        <div style={{ marginTop: 14 }}>
          <EmptyState title="No accounts found" text="Try a different search." />
        </div>
      ) : (
        <div className="ad-card ad-table-card">
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Staff ID</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last login</th>
                  <th className="act">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="ad-person">
                        <span className="ad-avatar" aria-hidden="true">
                          {initials(a.name)}
                        </span>
                        <div>
                          <strong>
                            {a.name} {isMe(a) && <span className="ad-muted">(you)</span>}
                          </strong>
                          <small>{a.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{a.staffId}</td>
                    <td>
                      <select
                        className="ad-role-select"
                        aria-label={"Role for " + a.name}
                        value={a.role}
                        disabled={isMe(a)}
                        title={isMe(a) ? "You cannot change your own role." : undefined}
                        onChange={(e) => e.target.value !== a.role && setConfirm({ kind: "role", account: a, role: e.target.value })}
                      >
                        <option value="owner">Owner</option>
                        <option value="staff">Staff</option>
                      </select>
                    </td>
                    <td>
                      <Pill tone={a.active ? "green" : "gray"}>{a.active ? "Active" : "Inactive"}</Pill>
                    </td>
                    <td>{a.lastLoginAt ? fmtDateTime(a.lastLoginAt) : "Never"}</td>
                    <td className="act">
                      <div className="ad-btns">
                        <button type="button" className="ad-btn ghost small" onClick={() => setModal({ reset: a })}>
                          Reset password
                        </button>
                        {a.active ? (
                          <button
                            type="button"
                            className="ad-btn danger small"
                            disabled={isMe(a)}
                            title={isMe(a) ? "You cannot deactivate your own account." : undefined}
                            onClick={() => setConfirm({ kind: "off", account: a })}
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button type="button" className="ad-btn primary small" onClick={() => activate(a)}>
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pop-ups */}
      {modal === "add" && (
        <AddModal
          team={team}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
        />
      )}
      {modal && modal.reset && (
        <ResetModal
          account={modal.reset}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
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

/* ---------- Add account window ---------- */
function AddModal({ team, onClose, onDone }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: team.length === 0 ? "owner" : "staff",
    password: "",
    confirm: "",
  });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [generated, setGenerated] = useState("");

  // All checks run here, every time the person types
  const errors = useMemo(() => {
    const e = validateStaffForm(form, team);
    if (!form.confirm) e.confirm = "Confirm the password.";
    else if (form.confirm !== form.password) e.confirm = "Passwords do not match.";
    if (team.length === 0 && form.role !== "owner") e.role = "The first account must be an owner.";
    return e;
  }, [form, team]);

  const show = (field) => (touched[field] || submitted) && errors[field];
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));
  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setNotice("");
  };

  function generate() {
    const password = generatePassword();
    setForm((f) => ({ ...f, password, confirm: password }));
    setGenerated(password);
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice("");
    if (Object.keys(errors).length) return;

    setBusy(true);
    let done = false;
    try {
      await addStaff(form);
      done = true;
    } catch {
      setNotice("Something went wrong. Please use https or localhost and try again.");
    }
    setBusy(false);
    if (done) onDone("Account added. Share the password with " + form.name.trim().split(" ")[0] + " in person.");
  }

  return (
    <Modal
      wide
      title="Add account"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="add-form" className="ad-btn primary" disabled={busy}>
            {busy ? "Please wait..." : "Add account"}
          </button>
        </>
      }
    >
      {notice && (
        <div className="ad-notice error" role="alert">
          {notice}
        </div>
      )}
      <form id="add-form" onSubmit={submit} noValidate>
        <div className="ad-form-grid">
          <div className="full">
            <Field id="us-name" label="Full name" error={show("name")} maxLength={60} autoComplete="off" value={form.name} onChange={set("name")} onBlur={blur("name")} />
          </div>
          <Field id="us-email" label="Email" type="email" inputMode="email" autoCapitalize="none" error={show("email")} maxLength={100} autoComplete="off" value={form.email} onChange={set("email")} onBlur={blur("email")} />
          <Field id="us-role" as="select" label="Role" hint={form.role === "owner" ? "Owners can see all income and settings." : "Staff handle daily orders only."} error={show("role")} value={form.role} onChange={set("role")} onBlur={blur("role")}>
            <option value="staff">Staff</option>
            <option value="owner">Owner</option>
          </Field>
          <PasswordField id="us-password" label="Temporary password" hint="At least 8 characters with upper case, lower case and a number." error={show("password")} maxLength={64} autoComplete="new-password" value={form.password} onChange={set("password")} onBlur={blur("password")} />
          <PasswordField id="us-confirm" label="Confirm password" error={show("confirm")} maxLength={64} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} onBlur={blur("confirm")} />
        </div>

        <div className="ad-btn-row">
          <button type="button" className="ad-btn ghost small" onClick={generate}>
            Make a strong password
          </button>
        </div>
        {generated && form.password === generated && (
          <p className="ad-gen">
            New password: <code>{generated}</code>. Copy it now. It will not be shown again.
          </p>
        )}
      </form>
    </Modal>
  );
}

/* ---------- Reset password window ---------- */
function ResetModal({ account, onClose, onDone }) {
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const errors = useMemo(() => {
    const e = {};
    const p = passwordError(form.password);
    if (p) e.password = p;
    if (!form.confirm) e.confirm = "Confirm the password.";
    else if (form.confirm !== form.password) e.confirm = "Passwords do not match.";
    return e;
  }, [form]);

  const show = (field) => (touched[field] || submitted) && errors[field];
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));
  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setNotice("");
  };

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice("");
    if (Object.keys(errors).length) return;

    setBusy(true);
    let result = null;
    try {
      result = await resetPassword(account.id, form.password);
    } catch {
      setNotice("Something went wrong. Please use https or localhost and try again.");
    }
    setBusy(false);
    if (!result) return;
    if (!result.ok) setNotice(result.error);
    else onDone("Password reset for " + account.name + ".");
  }

  return (
    <Modal
      title="Reset password"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="reset-form" className="ad-btn primary" disabled={busy}>
            {busy ? "Please wait..." : "Reset password"}
          </button>
        </>
      }
    >
      <p className="ad-modal-lead">
        {account.name} · {account.staffId}
      </p>
      {notice && (
        <div className="ad-notice error" role="alert">
          {notice}
        </div>
      )}
      <form id="reset-form" onSubmit={submit} noValidate>
        <PasswordField id="rs-password" label="New password" hint="At least 8 characters with upper case, lower case and a number." error={show("password")} maxLength={64} autoComplete="new-password" value={form.password} onChange={set("password")} onBlur={blur("password")} />
        <PasswordField id="rs-confirm" label="Confirm new password" error={show("confirm")} maxLength={64} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} onBlur={blur("confirm")} />
      </form>
    </Modal>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

function filterTeam(team, query, roleFilter) {
  const q = query.trim().toLowerCase();
  return team.filter((a) => {
    if (roleFilter !== "All" && a.role !== roleFilter) return false;
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.email.includes(q) || a.staffId.toLowerCase().includes(q);
  });
}

const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function confirmText({ kind, account, role }) {
  if (kind === "off") return account.name + " will not be able to sign in. Their past work stays in the history. You can turn the account back on any time.";
  if (role === "owner") return "Make " + account.name + " an owner? Owners can see all income and manage staff, services and settings.";
  return "Change " + account.name + " to staff? They will lose access to reports, users, services and settings.";
}

// Makes a random password like "k7Rt2pXvB9mQ" (has upper case, lower case and numbers)
function generatePassword() {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = upper + lower + digits;

  const randomInt = (n) => {
    const a = new Uint32Array(1);
    window.crypto.getRandomValues(a);
    return a[0] % n;
  };
  const pick = (chars) => chars[randomInt(chars.length)];

  const chars = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < 12) chars.push(pick(all));

  // Shuffle so the first 3 letters are not always upper, lower, digit
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
