import { Icon as PictureIcon } from "./shared/PortalIcon";

export default function AnimatedIcon({
  name,
  size = 20,
  className = "",
  ...props
}) {
  return (
    <PictureIcon
      name={name}
      size={size}
      className={`icon ${className}`}
      aria-hidden="true"
      {...props}
    />
  );
}
