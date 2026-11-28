export default function LogoutButton({ onLogout }) {
  return (
    <button
      onClick={onLogout}
      className="w-full flex items-center gap-3 px-6 py-3 text-left hover:bg-red-50 transition-colors border-t border-slate-200"
      aria-label="Log out"
    >
      {/* Icon */}
      <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
        <svg className="w-4.5 h-4.5 text-red-600" strokeWidth={2} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      </div>

      {/* Content */}
      <div className="flex-1">
        <h4 className="text-sm font-semibold text-red-600">
          Log out
        </h4>
      </div>
    </button>
  );
}
