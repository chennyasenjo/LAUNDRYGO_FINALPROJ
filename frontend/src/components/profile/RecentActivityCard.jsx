import { useNavigate } from "react-router-dom";

export default function RecentActivityCard({ lastOrder }) {
  const navigate = useNavigate();

  if (!lastOrder) return null;

  const statusColors = {
    washing: "bg-blue-100 text-blue-700",
    drying: "bg-amber-100 text-amber-700",
    ready: "bg-green-100 text-green-700",
    completed: "bg-slate-100 text-slate-700",
  };

  const statusColor = statusColors[lastOrder.status] || statusColors.washing;

  return (
    <div className="pt-5 border-t border-slate-200">
      <h3 className="text-xs font-semibold text-slate-500 mb-3">Last order</h3>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-slate-900">{lastOrder.id}</span>
        <span className={`px-2 py-0.5 text-xs font-medium rounded ${statusColor}`}>
          {lastOrder.statusLabel}
        </span>
        <button
          onClick={() => navigate(`/orders/${lastOrder.id}`)}
          className="text-xs font-medium text-teal-600 hover:text-teal-700"
        >
          View order
        </button>
      </div>
    </div>
  );
}
