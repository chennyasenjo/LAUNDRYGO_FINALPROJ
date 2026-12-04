export default function ProfileLogoutSection({ onLogout, disabled = false, loggingOut = false }) {
  return (
    <section className="profile-logout-container w-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={onLogout}
        disabled={disabled}
        className="profile-logout-button relative flex w-full min-h-12 items-center justify-center rounded-2xl px-6 py-3 text-center hover:bg-red-50 transition-colors"
      >
        <span className="profile-logout-label text-sm font-semibold text-red-600">
          {loggingOut ? "Logging out…" : "Log out"}
        </span>
      </button>
    </section>
  );
}
