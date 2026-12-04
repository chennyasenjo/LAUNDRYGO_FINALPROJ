export default function ProfileAvatar({ name = "", profilePhoto = null, className = "" }) {
  if (profilePhoto) {
    return (
      <img
        className={`profile-avatar-image ${className}`.trim()}
        src={profilePhoto}
        alt=""
        aria-hidden="true"
      />
    );
  }

  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return initials || "?";
}
