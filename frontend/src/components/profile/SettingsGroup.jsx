import { motion } from "framer-motion";
import SettingsRow from "./SettingsRow.jsx";

export default function SettingsGroup({ title, items, delay = 0, isFirst = false }) {
  return (
    <>
      {/* Group Label as divider */}
      <div className={`px-6 py-2 ${!isFirst ? 'border-t border-slate-100' : ''}`}>
        <h3 className="text-xs font-semibold text-slate-500">{title}</h3>
      </div>

      {/* Settings Rows */}
      {items.map((item, index) => (
        <SettingsRow key={item.id} item={item} index={index} />
      ))}
    </>
  );
}
