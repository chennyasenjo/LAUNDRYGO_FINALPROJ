import { NavLink } from 'react-router-dom';
import Logo from './Logo';
import LogoutButton from './LogoutButton';
import { colors, layout, typography } from '../../theme/tokens';

/**
 * Sidebar Component
 * 
 * Unified sidebar for admin, staff, and customer portals.
 * Same component, different nav items passed as props.
 * 
 * Width: 220px fixed, padding 12px, never wider
 * Background: #FFFFFF with 1px #DCE6E8 right border (or #092A30 dark variant)
 * Nav items: 32px high, 12px horizontal padding, 2px gap between
 * Nav label: 13px, weight 500, color #5A6F73
 * Icons: 16px, 1.5px stroke, 10px gap before label
 * 
 * Section labels: 11px, weight 500, color #8A9BA0, letter-spacing 0.02em max
 * Active item: background #E8F3F4, text #0F5C66, weight 500, 2px left border
 * Notification badge: square 16px, #0F5C66 background, white 11px text
 * 
 * Role tag: square, 10px text, #E8F3F4 background, #0F5C66 text
 */

export default function Sidebar({ 
  navGroups = [], 
  role = null,
  variant = 'light',
  unreadCount = 0,
  onLogout
}) {
  const isDark = variant === 'dark';
  const bgColor = isDark ? colors.darkBg : colors.cardBg;
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : colors.border;
  const sectionColor = isDark ? colors.darkText : colors.textFaint;
  
  return (
    <aside 
      className="fixed left-0 top-0 bottom-0 z-30 hidden lg:flex flex-col"
      style={{
        width: `${layout.sidebarWidth}px`,
        backgroundColor: bgColor,
        borderRight: `1px solid ${borderColor}`,
        padding: `${layout.sidebarPadding}px`,
      }}
    >
      {/* Logo */}
      <div style={{ padding: `${layout.logoPadding}px 0`, marginBottom: '16px' }}>
        <Logo variant={isDark ? 'light' : 'teal'} />
      </div>
      
      {/* Role badge (if provided) */}
      {role && (
        <div 
          className="mb-4 px-2 py-1 inline-flex items-center justify-center self-start"
          style={{
            backgroundColor: colors.primaryTint,
            color: colors.primary,
            fontSize: typography.size.tag,
            fontWeight: typography.weight.medium,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
          }}
        >
          {role}
        </div>
      )}
      
      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto" style={{ marginBottom: '16px' }}>
        {navGroups.map((group, groupIdx) => (
          <div key={groupIdx}>
            {/* Section label */}
            {group.label && (
              <div 
                style={{
                  fontSize: typography.size.section,
                  fontWeight: typography.weight.medium,
                  color: sectionColor,
                  letterSpacing: typography.letterSpacing.section,
                  textTransform: 'uppercase',
                  marginTop: groupIdx > 0 ? `${layout.sidebarSectionMarginTop}px` : 0,
                  marginBottom: `${layout.sidebarSectionMarginBottom}px`,
                  paddingLeft: `${layout.sidebarItemPadding}px`,
                }}
              >
                {group.label}
              </div>
            )}
            
            {/* Nav items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sidebarItemGap}px` }}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const hasNotifications = item.badge && unreadCount > 0;
                
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => {
                      const baseClasses = 'relative flex items-center transition-all duration-150';
                      const activeClasses = isActive
                        ? `bg-primary-tint text-hover-text`
                        : isDark
                        ? 'text-dark-text hover:bg-white hover:bg-opacity-8'
                        : 'text-text-muted hover:bg-hover-bg hover:text-hover-text';
                      return `${baseClasses} ${activeClasses}`;
                    }}
                    style={{
                      height: `${layout.sidebarItemHeight}px`,
                      padding: `0 ${layout.sidebarItemPadding}px`,
                      fontSize: typography.size.base,
                      fontWeight: typography.weight.medium,
                      borderLeft: '2px solid transparent',
                    }}
                  >
                    {({ isActive }) => (
                      <>
                        {/* Active indicator */}
                        {isActive && (
                          <div 
                            className="absolute left-0 top-0 bottom-0"
                            style={{
                              width: '2px',
                              backgroundColor: colors.primary,
                            }}
                          />
                        )}
                        
                        {/* Icon */}
                        {Icon && (
                          <Icon 
                            size={16} 
                            strokeWidth={1.5}
                            style={{ marginRight: '10px' }}
                            aria-hidden="true"
                          />
                        )}
                        
                        {/* Label */}
                        <span className="flex-1">{item.label}</span>
                        
                        {/* Notification badge */}
                        {hasNotifications && (
                          <div
                            className="flex items-center justify-center"
                            style={{
                              width: `${layout.badgeSize}px`,
                              height: `${layout.badgeSize}px`,
                              backgroundColor: colors.primary,
                              color: '#FFFFFF',
                              fontSize: typography.size.badge,
                              fontWeight: typography.weight.medium,
                            }}
                            aria-label={`${unreadCount} unread`}
                          >
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </div>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      
      {/* Logout button - pinned at bottom */}
      <div 
        style={{
          borderTop: `1px solid ${borderColor}`,
          paddingTop: `${layout.sidebarPadding}px`,
        }}
      >
        <LogoutButton 
          variant={isDark ? 'dark' : 'default'}
          fullWidth 
          onLogout={onLogout}
        />
      </div>
    </aside>
  );
}
