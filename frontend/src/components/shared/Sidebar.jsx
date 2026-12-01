import { NavLink } from 'react-router-dom';
import Logo from './Logo';
import LogoutButton from './LogoutButton';
import { Icon as AdminPortalIcon } from '../../pages/admin/AdminUI';
import { colors, layout, typography } from '../../theme/tokens';

/** Shared role-aware desktop sidebar; mobile navigation is supplied by each layout. */

export default function Sidebar({ 
  navGroups = [], 
  role = null,
  variant = 'light',
  bareIcons = false,
  unreadCount = 0,
  onLogout,
  iconRenderer: IconRenderer = AdminPortalIcon,
}) {
  const isDark = variant === 'dark';
  const bgColor = isDark ? colors.darkBg : colors.cardBg;
  const borderColor = isDark ? '#16464F' : colors.border;
  const sectionColor = isDark ? '#9dbbc1' : colors.textFaint;
  
  return (
    <aside 
      className={`fixed left-0 top-0 bottom-0 z-30 hidden lg:flex flex-col${isDark ? ' portal-sidebar' : ''}`}
      style={{
        width: `${layout.sidebarWidth}px`,
        backgroundColor: bgColor,
        borderRight: `1px solid ${borderColor}`,
        padding: `${layout.sidebarPadding}px`,
      }}
    >
      {/* Logo */}
      <div className={isDark ? 'portal-sidebar-brand' : ''} style={{ padding: `${layout.logoPadding}px 0`, marginBottom: '16px' }}>
        <Logo variant={isDark ? 'light' : 'teal'} className={isDark ? 'portal-sidebar-logo' : ''} />
      </div>
      
      {/* Role badge / subtitle (if provided) */}
      {role && (
        <div
          className={isDark ? 'portal-sidebar-role' : ''}
          style={{
            fontSize: '13px',
            fontWeight: typography.weight.medium, /* 500  */
            color: isDark ? '#9dbbc1' : colors.textMuted,
            letterSpacing: '0.02em',
            paddingLeft: `${layout.sidebarItemPadding}px`,
            marginTop: '-12px',   /* pull up under the logo */
            marginBottom: '20px',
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
                className={isDark ? 'portal-nav-label' : ''}
                style={{
                  fontSize: '13px',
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
                    end={item.to.startsWith('/admin/') ? item.to !== '/admin/orders' : undefined}
                        className={({ isActive }) => {
                          const base = `relative flex items-center transition-all duration-150${isDark ? ' portal-nav-item' : ''}`;
                      if (isActive) {
                        return isDark
                          ? `${base} active text-white`
                          : `${base} bg-primary-tint text-hover-text`;
                      }
                      return isDark
                        ? `${base} text-dark-text hover:bg-white hover:bg-opacity-8 hover:text-white`
                        : `${base} text-text-muted hover:bg-hover-bg hover:text-hover-text`;
                    }}
                    style={({ isActive }) => isDark ? {} : ({
                      height: `${layout.sidebarItemHeight}px`,
                      padding: `0 ${layout.sidebarItemPadding}px`,
                      fontSize: typography.size.base,
                      fontWeight: typography.weight.medium,
                      borderLeft: '2px solid transparent',
                      ...(isActive ? {
                        borderLeftColor: colors.primary,
                      } : {}),
                    })}
                  >
                    {() => (
                      <>
                        {/* Icon keys use the shared Lucide resolver; component icons render directly. */}
                        {Icon && (
                          typeof Icon === 'string'
                            ? bareIcons
                              ? <IconRenderer
                                  name={Icon}
                                  size={18}
                                  scale={1}
                                  strokeWidth={1.8}
                                  className="w-[18px] h-[18px] shrink-0 text-current"
                                  style={{ marginRight: '10px', flexShrink: 0 }}
                                />
                              : <span className={`portal-sidebar-icon${isDark ? ' portal-sidebar-icon--dark' : ''}`} style={{ marginRight: '10px', flexShrink: 0, display: 'inline-flex' }}>
                                  <IconRenderer name={Icon} size={24} scale={isDark ? 1.15 : 1} />
                                </span>
                            : <Icon
                                size={18}
                                strokeWidth={1.8}
                                className="w-[18px] h-[18px] shrink-0 text-current"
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
                              backgroundColor: isDark ? '#f59e0b' : colors.primary,
                              color: '#FFFFFF',
                              fontSize: typography.size.badge,
                              fontWeight: isDark ? 700 : typography.weight.medium,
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
      <div className={isDark ? 'portal-sidebar-footer' : ''}
        style={{
          borderTop: `1px solid ${borderColor}`,
          paddingTop: `${layout.sidebarPadding}px`,
        }}
      >
        <LogoutButton 
          variant={isDark ? 'dark' : 'default'}
          fullWidth 
          className={isDark ? 'portal-sidebar-logout' : ''}
          bareIcon={bareIcons}
          onLogout={onLogout}
        />
      </div>
    </aside>
  );
}
