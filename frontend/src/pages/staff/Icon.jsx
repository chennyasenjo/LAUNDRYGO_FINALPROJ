import { Icon as PictureIcon } from "../../components/shared/PortalIcon";

const aliases = {
  brand: "dashboard",
  notification: "bell",
  notifications: "bell",
  profile: "user",
  account: "user",
  service: "services",
  services: "services",
  scan: "pickup",
  scanner: "pickup",
  scanqr: "pickup",
  location: "map-pin",
  shield: "shield-check",
  help: "alert-circle",
  weight: "scale",
  cash: "coin",
  sparkle: "crown",
  arrow: "arrowright",
};

export default function Icon({ name, size = 18, className = "", ...props }) {
  const normalizedName = String(name || "").trim().toLowerCase();
  const iconName = aliases[normalizedName] || normalizedName;
  return (
    <PictureIcon
      name={iconName}
      size={size}
      className={`staff-icon ${className}`.trim()}
      {...props}
    />
  );
}
