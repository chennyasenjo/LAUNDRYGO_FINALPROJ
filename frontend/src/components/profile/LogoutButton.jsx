import { useNavigate } from "react-router-dom";

export default function ProfileLogoutSection() {
  const navigate = useNavigate();

  return (
    <section className="w-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => navigate("/login", { replace: true })}
        className="w-full flex items-center gap-3 px-6 py-3 text-left hover:bg-red-50 transition-colors"
      >
        <span className="text-red-600 text-xl">↪</span>
        <span className="text-sm font-semibold text-red-600">
          Log out
        </span>
      </button>
    </section>
  );
}