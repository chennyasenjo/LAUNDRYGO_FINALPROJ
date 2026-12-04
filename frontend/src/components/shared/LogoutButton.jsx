import { Icon as PictureIcon } from "./PortalIcon";
import { useState } from "react";
import { layout } from '../../theme/tokens';
import LogoutConfirmModal from "./LogoutConfirmModal.jsx";

/**
 * LogoutButton Component
 * 
 * Identical logout button used everywhere.
 * Never re-create this per page.
 * 
 * Ghost style:
 * - 32px high
 * - 12px horizontal padding
 * - 13px text, weight 500
 * - 16px Lucide "log-out" icon, 8px gap
 * - Color #5A6F73, no border, no red, square corners
 * 
 * In sidebar: full width, pinned at bottom, 1px divider above
 * Hover: background #E8F3F4, text and icon #0F5C66, border 1px solid #DCE6E8
 * On dark surfaces: text #C9D8DB, hover background rgba(255,255,255,0.08)
 */

export default function LogoutButton({ 
  variant = 'default',
  fullWidth = false,
  className = '',
  bareIcon = false,
  onLogout,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function confirmLogout() {
    if (!onLogout) {
      setError("Sign out is unavailable. Please try again.");
      return;
    }

    setPending(true);
    setError("");
    try {
      await onLogout();
      setConfirmOpen(false);
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Unable to log out. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const isDark = variant === 'dark';
  
  const baseClasses = `
    inline-flex items-center justify-center gap-2
    px-3 transition-all duration-150
    ${fullWidth ? 'w-full' : ''}
    ${className}
  `.trim();
  
  const variantClasses = isDark
    ? 'text-dark-text hover:bg-white hover:bg-opacity-8'
    : 'text-text-muted hover:bg-hover-bg hover:text-hover-text hover:border hover:border-border-default';
  
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setConfirmOpen(true);
        }}
        className={`${baseClasses} ${variantClasses}`}
        style={{
          height: `${layout.navItemHeight}px`,
          fontSize: '13px',
          fontWeight: 500,
          borderRadius: 0,
        }}
        aria-label="Log out"
      >
        {fullWidth && isDark && !bareIcon ? (
          <span className="portal-sidebar-logout-icon">
            <PictureIcon name="logout" size={16} />
          </span>
        ) : (
          <PictureIcon
            name="logout"
            size={16}
            strokeWidth={1.8}
            className={bareIcon ? 'w-4 h-4 shrink-0 text-current' : ''}
            style={bareIcon ? { flexShrink: 0 } : undefined}
          />
        )}
        <span>Log Out</span>
      </button>
      <LogoutConfirmModal
        open={confirmOpen}
        pending={pending}
        error={error}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmLogout}
      />
    </>
  );
}
