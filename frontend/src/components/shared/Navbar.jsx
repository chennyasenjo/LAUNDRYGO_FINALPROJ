import { Link, NavLink } from "react-router-dom";
import { Icon as PictureIcon } from "./PortalIcon";
import Logo from './Logo';
import LogoutButton from './LogoutButton';
import { colors, layout, typography } from '../../theme/tokens';

/**
 * Navbar Component
 * 
 * One shared navbar for every portal and page.
 * Same height (48px), same padding, same layout.
 * 
 * Link font: 13px, weight 500, color #5A6F73
 * Active link: #0F5C66 with 2px bottom border
 * No bold, no uppercase, no letter-spaced links
 * 
 * Items: 32px high, 12px horizontal padding, 4px gap
 * Right side order: search, notifications, user menu, logout
 */

export default function Navbar({ 
  navItems = [],
  showSearch = false,
  showNotifications = false,
  showUserMenu = false,
  unreadCount = 0,
  userName = '',
  variant = 'light',
  onLogout
}) {
  const isDark = variant === 'dark';
  const bgColor = isDark ? colors.darkBg : colors.cardBg;
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : colors.border;
  const textColor = isDark ? colors.darkText : colors.textMuted;
  
  return (
    <nav 
      className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between"
      style={{
        height: `${layout.topBarHeight}px`,
        backgroundColor: bgColor,
        borderBottom: `1px solid ${borderColor}`,
        padding: `0 ${layout.logoPadding}px`,
      }}
    >
      {/* Left: Logo + Nav items */}
      <div className="flex items-center gap-4">
        <Logo variant={isDark ? 'light' : 'teal'} />
        
        {navItems.length > 0 && (
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => {
                  const baseClasses = 'relative flex items-center transition-all duration-150';
                  const activeClasses = isActive
                    ? 'text-hover-text'
                    : isDark
                    ? 'text-dark-text hover:text-white'
                    : 'text-text-muted hover:text-hover-text';
                  return `${baseClasses} ${activeClasses}`;
                }}
                style={{
                  height: `${layout.navItemHeight}px`,
                  padding: `0 ${layout.navItemPadding}px`,
                  fontSize: typography.size.base,
                  fontWeight: typography.weight.medium,
                }}
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    
                    {/* Active underline */}
                    {isActive && (
                      <div 
                        className="absolute bottom-0 left-0 right-0"
                        style={{
                          height: '2px',
                          backgroundColor: colors.primary,
                        }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        )}
      </div>
      
      {/* Right: Actions */}
      <div className="flex items-center gap-1">
        {/* Search */}
        {showSearch && (
          <button
            className="flex items-center justify-center transition-colors duration-150"
            style={{
              width: `${layout.navItemHeight}px`,
              height: `${layout.navItemHeight}px`,
              color: textColor,
            }}
            aria-label="Search"
            onMouseEnter={(e) => e.currentTarget.style.color = colors.primary}
            onMouseLeave={(e) => e.currentTarget.style.color = textColor}
          >
            <PictureIcon name="search" size={16} />
          </button>
        )}
        
        {/* Notifications */}
        {showNotifications && (
          <Link
            to="/notifications"
            className="relative flex items-center justify-center transition-colors duration-150"
            style={{
              width: `${layout.navItemHeight}px`,
              height: `${layout.navItemHeight}px`,
              color: textColor,
            }}
            aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
            onMouseEnter={(e) => e.currentTarget.style.color = colors.primary}
            onMouseLeave={(e) => e.currentTarget.style.color = textColor}
          >
            <PictureIcon name="bell" size={16} />
            
            {/* Unread badge */}
            {unreadCount > 0 && (
              <div
                className="absolute flex items-center justify-center"
                style={{
                  top: '4px',
                  right: '4px',
                  width: `${layout.badgeSize}px`,
                  height: `${layout.badgeSize}px`,
                  backgroundColor: colors.primary,
                  color: '#FFFFFF',
                  fontSize: typography.size.badge,
                  fontWeight: typography.weight.medium,
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </div>
            )}
          </Link>
        )}
        
        {/* User menu */}
        {showUserMenu && (
          <button
            className="flex items-center gap-2 transition-all duration-150"
            style={{
              height: `${layout.navItemHeight}px`,
              padding: `0 ${layout.navItemPadding}px`,
              color: textColor,
              fontSize: typography.size.base,
              fontWeight: typography.weight.medium,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = colors.hover.bg;
              e.currentTarget.style.color = colors.hover.text;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = textColor;
            }}
          >
            <PictureIcon name="user" size={16} />
            {userName && <span className="hidden sm:inline">{userName}</span>}
          </button>
        )}
        
        {/* Logout */}
        <LogoutButton 
          variant={isDark ? 'dark' : 'default'}
          onLogout={onLogout}
        />
      </div>
    </nav>
  );
}
