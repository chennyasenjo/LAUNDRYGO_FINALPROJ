import { Icon as PictureIcon } from "../shared/PortalIcon";

export default function SettingsRow({ item, index }) {
  const Icon = item.icon;

  return (
    <button
      onClick={item.onClick}
      className="w-full flex items-center gap-3 px-6 py-3 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0"
      aria-label={item.title}
    >
      {/* Icon */}
      <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
        <Icon className="w-4.5 h-4.5 text-teal-600" strokeWidth={2} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-slate-900 mb-0.5">
          {item.title}
        </h4>
        <p className="text-xs text-slate-600">
          {item.description}
        </p>
      </div>

      {/* Chevron */}
      <PictureIcon name="chevron" className="w-4.5 h-4.5 text-slate-400 flex-shrink-0" />
    </button>
  );
}
