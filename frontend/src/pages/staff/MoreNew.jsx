import { useState } from 'react';
import { User, Lock, Bell, HelpCircle, FileText, Settings } from 'lucide-react';
import { Card, Button } from '../../components/shared';
import { colors, typography, spacing } from '../../theme/tokens';

export default function MoreNew({ me }) {
  const [formData, setFormData] = useState({
    name: me?.name || '',
    email: me?.email || '',
    phone: me?.phone || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const menuItems = [
    { icon: User, title: 'Profile', description: 'Update your account details', section: 'profile' },
    { icon: Lock, title: 'Change Password', description: 'Update your security credentials', section: 'password' },
    { icon: Bell, title: 'Notifications', description: 'Manage notification preferences', section: 'notifications' },
    { icon: HelpCircle, title: 'Help & Support', description: 'Get help with the system', section: 'help' },
    { icon: FileText, title: 'Terms & Privacy', description: 'View policies and terms', section: 'legal' },
    { icon: Settings, title: 'Settings', description: 'Configure your workspace', section: 'settings' },
  ];

  const [activeSection, setActiveSection] = useState('profile');

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: typography.weight.semibold, color: colors.text, marginBottom: '4px' }}>
          More
        </h1>
        <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          Account settings and preferences
        </p>
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.section;
          return (
            <Card
              key={item.section}
              clickable
              onClick={() => setActiveSection(item.section)}
              style={{
                borderColor: isActive ? colors.primary : colors.border,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    backgroundColor: colors.primaryTint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={20} strokeWidth={1.5} style={{ color: colors.primary }} />
                </div>
                <div>
                  <div style={{ fontSize: typography.size.base, fontWeight: typography.weight.medium, color: colors.text, marginBottom: '2px' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: typography.size.label, color: colors.textMuted }}>
                    {item.description}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Profile Form */}
      {activeSection === 'profile' && (
        <Card title="Profile">
          <div style={{ maxWidth: '480px' }}>
            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="name"
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  marginBottom: '4px',
                }}
              >
                Name
              </label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="email"
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  marginBottom: '4px',
                }}
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="phone"
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  marginBottom: '4px',
                }}
              >
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <Button variant="secondary">Cancel</Button>
              <Button variant="primary">Save Changes</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Change Password Form */}
      {activeSection === 'password' && (
        <Card title="Change Password">
          <div style={{ maxWidth: '480px' }}>
            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="currentPassword"
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  marginBottom: '4px',
                }}
              >
                Current Password
              </label>
              <input
                id="currentPassword"
                type="password"
                value={formData.currentPassword}
                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="newPassword"
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  marginBottom: '4px',
                }}
              >
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="confirmPassword"
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  marginBottom: '4px',
                }}
              >
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <Button variant="secondary">Cancel</Button>
              <Button variant="primary">Update Password</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
