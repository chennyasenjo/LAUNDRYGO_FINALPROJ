import { motion } from "framer-motion";

export default function StatsCard({ stats }) {
  const statItems = [
    { key: "orders", label: "Orders", value: stats.orders },
    { key: "active", label: "Active", value: stats.active },
    { key: "completed", label: "Completed", value: stats.completed },
    { key: "spent", label: "Total spent", value: stats.spent },
  ];

  return (
    <div className="flex justify-between gap-6 pb-5 border-b border-slate-200">
      {statItems.map((stat) => (
        <div key={stat.key} className="text-center">
          <p className="text-2xl font-bold text-slate-900 tabular-nums mb-0.5">
            {stat.value}
          </p>
          <p className="text-xs font-medium text-slate-600">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
