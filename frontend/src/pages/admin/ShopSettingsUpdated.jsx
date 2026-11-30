import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import AdminLayout from '../../components/AdminLayout';
import { PageHeader } from '../../components/shared';
import { colors, typography, spacing } from '../../theme/tokens';

/**
 * Admin Shop Settings Page (Restyled)
 * 
 * Form cards with 12px labels, 32px square inputs, inline validation.
 * Primary Save button aligned right.
 * Sections: Shop Details, Operating Hours, Notifications
 */

export default function ShopSettingsUpdated() {
  const [shopName, setShopName] = useState('LaundryGo Express');
  const [shopPhone, setShopPhone] = useState('+63 912 345 6789');
  const [shopEmail, setShopEmail] = useState('contact@laundrygo.ph');
  const [shopAddress, setShopAddress] = useState('123 Main St, Quezon City, Metro Manila');
  
  const [mondayOpen, setMondayOpen] = useState('08:00');
  const [mondayClose, setMondayClose] = useState('18:00');
  const [tuesdayOpen, setTuesdayOpen] = useState('08:00');
  const [tuesdayClose, setTuesdayClose] = useState('18:00');
  const [wednesdayOpen, setWednesdayOpen] = useState('08:00');
  const [wednesdayClose, setWednesdayClose] = useState('18:00');
  const [thursdayOpen, setThursdayOpen] = useState('08:00');
  const [thursdayClose, setThursdayClose] = useState('18:00');
  const [fridayOpen, setFridayOpen] = useState('08:00');
  const [fridayClose, setFridayClose] = useState('18:00');
  const [saturdayOpen, setSaturdayOpen] = useState('09:00');
  const [saturdayClose, setSaturdayClose] = useState('17:00');
  const [sundayClosed, setSundayClosed] = useState(true);
  
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [paymentAlerts, setPaymentAlerts] = useState(true);
  
  const [errors, setErrors] = useState({});
  
  const handleSave = () => {
    const newErrors = {};
    
    // Simple validation
    if (!shopName.trim()) {
      newErrors.shopName = 'Shop name is required';
    }
    if (!shopPhone.trim()) {
      newErrors.shopPhone = 'Phone number is required';
    }
    if (!shopEmail.trim()) {
      newErrors.shopEmail = 'Email is required';
    } else if (!shopEmail.includes('@')) {
      newErrors.shopEmail = 'Invalid email format';
    }
    if (!shopAddress.trim()) {
      newErrors.shopAddress = 'Address is required';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setErrors({});
    console.log('Settings saved successfully');
    // In real app: make API call here
  };
  
  return (
    <AdminLayout unreadCount={3}>
      {/* Page Header Band - no action button */}
      <PageHeader
        title="Shop Settings"
        subtitle="Configure your shop information and preferences"
      />
      
      {/* Page Content */}
      <div style={{ padding: '24px', maxWidth: '800px' }}>
        {/* Shop Details Card */}
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            padding: `${spacing.cardPadding}px`,
            marginBottom: `${spacing.cardGap}px`,
          }}
        >
          <h3
            style={{
              fontSize: typography.size.heading,
              fontWeight: typography.weight.medium,
              color: colors.text,
              marginBottom: '16px',
              paddingBottom: '12px',
              borderBottom: `1px solid ${colors.borderInner}`,
            }}
          >
            Shop Details
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Shop Name */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                  marginBottom: '6px',
                }}
              >
                Shop Name
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  fontSize: typography.size.base,
                  color: colors.text,
                  backgroundColor: colors.cardBg,
                  border: `1px solid ${errors.shopName ? '#B42318' : colors.border}`,
                  borderRadius: 0,
                }}
              />
              {errors.shopName && (
                <div
                  style={{
                    fontSize: typography.size.label,
                    color: '#B42318',
                    marginTop: '4px',
                  }}
                >
                  {errors.shopName}
                </div>
              )}
            </div>
            
            {/* Phone */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                  marginBottom: '6px',
                }}
              >
                Phone Number
              </label>
              <input
                type="tel"
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  fontSize: typography.size.base,
                  color: colors.text,
                  backgroundColor: colors.cardBg,
                  border: `1px solid ${errors.shopPhone ? '#B42318' : colors.border}`,
                  borderRadius: 0,
                }}
              />
              {errors.shopPhone && (
                <div
                  style={{
                    fontSize: typography.size.label,
                    color: '#B42318',
                    marginTop: '4px',
                  }}
                >
                  {errors.shopPhone}
                </div>
              )}
            </div>
            
            {/* Email */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                  marginBottom: '6px',
                }}
              >
                Email Address
              </label>
              <input
                type="email"
                value={shopEmail}
                onChange={(e) => setShopEmail(e.target.value)}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 12px',
                  fontSize: typography.size.base,
                  color: colors.text,
                  backgroundColor: colors.cardBg,
                  border: `1px solid ${errors.shopEmail ? '#B42318' : colors.border}`,
                  borderRadius: 0,
                }}
              />
              {errors.shopEmail && (
                <div
                  style={{
                    fontSize: typography.size.label,
                    color: '#B42318',
                    marginTop: '4px',
                  }}
                >
                  {errors.shopEmail}
                </div>
              )}
            </div>
            
            {/* Address */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: typography.size.label,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                  marginBottom: '6px',
                }}
              >
                Address
              </label>
              <textarea
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                rows={3}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  fontSize: typography.size.base,
                  color: colors.text,
                  backgroundColor: colors.cardBg,
                  border: `1px solid ${errors.shopAddress ? '#B42318' : colors.border}`,
                  borderRadius: 0,
                  fontFamily: typography.fontFamily,
                  resize: 'vertical',
                }}
              />
              {errors.shopAddress && (
                <div
                  style={{
                    fontSize: typography.size.label,
                    color: '#B42318',
                    marginTop: '4px',
                  }}
                >
                  {errors.shopAddress}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Operating Hours Card */}
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            padding: `${spacing.cardPadding}px`,
            marginBottom: `${spacing.cardGap}px`,
          }}
        >
          <h3
            style={{
              fontSize: typography.size.heading,
              fontWeight: typography.weight.medium,
              color: colors.text,
              marginBottom: '16px',
              paddingBottom: '12px',
              borderBottom: `1px solid ${colors.borderInner}`,
            }}
          >
            Operating Hours
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { day: 'Monday', open: mondayOpen, setOpen: setMondayOpen, close: mondayClose, setClose: setMondayClose },
              { day: 'Tuesday', open: tuesdayOpen, setOpen: setTuesdayOpen, close: tuesdayClose, setClose: setTuesdayClose },
              { day: 'Wednesday', open: wednesdayOpen, setOpen: setWednesdayOpen, close: wednesdayClose, setClose: setWednesdayClose },
              { day: 'Thursday', open: thursdayOpen, setOpen: setThursdayOpen, close: thursdayClose, setClose: setThursdayClose },
              { day: 'Friday', open: fridayOpen, setOpen: setFridayOpen, close: fridayClose, setClose: setFridayClose },
              { day: 'Saturday', open: saturdayOpen, setOpen: setSaturdayOpen, close: saturdayClose, setClose: setSaturdayClose },
            ].map(({ day, open, setOpen, close, setClose }) => (
              <div key={day} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '100px', fontSize: typography.size.base, color: colors.text }}>
                  {day}
                </div>
                <input
                  type="time"
                  value={open}
                  onChange={(e) => setOpen(e.target.value)}
                  style={{
                    height: '32px',
                    padding: '0 12px',
                    fontSize: typography.size.base,
                    color: colors.text,
                    backgroundColor: colors.cardBg,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 0,
                  }}
                />
                <span style={{ color: colors.textMuted }}>to</span>
                <input
                  type="time"
                  value={close}
                  onChange={(e) => setClose(e.target.value)}
                  style={{
                    height: '32px',
                    padding: '0 12px',
                    fontSize: typography.size.base,
                    color: colors.text,
                    backgroundColor: colors.cardBg,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 0,
                  }}
                />
              </div>
            ))}
            
            {/* Sunday */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '100px', fontSize: typography.size.base, color: colors.text }}>
                Sunday
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={sundayClosed}
                  onChange={(e) => setSundayClosed(e.target.checked)}
                  style={{
                    width: '16px',
                    height: '16px',
                    cursor: 'pointer',
                  }}
                />
                <span style={{ fontSize: typography.size.base, color: colors.textMuted }}>
                  Closed
                </span>
              </label>
            </div>
          </div>
        </div>
        
        {/* Notifications Card */}
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            padding: `${spacing.cardPadding}px`,
            marginBottom: `${spacing.cardGap}px`,
          }}
        >
          <h3
            style={{
              fontSize: typography.size.heading,
              fontWeight: typography.weight.medium,
              color: colors.text,
              marginBottom: '16px',
              paddingBottom: '12px',
              borderBottom: `1px solid ${colors.borderInner}`,
            }}
          >
            Notification Preferences
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <span style={{ fontSize: typography.size.base, color: colors.text }}>
                Email Notifications
              </span>
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={smsNotifications}
                onChange={(e) => setSmsNotifications(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <span style={{ fontSize: typography.size.base, color: colors.text }}>
                SMS Notifications
              </span>
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={orderAlerts}
                onChange={(e) => setOrderAlerts(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <span style={{ fontSize: typography.size.base, color: colors.text }}>
                New Order Alerts
              </span>
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={paymentAlerts}
                onChange={(e) => setPaymentAlerts(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <span style={{ fontSize: typography.size.base, color: colors.text }}>
                Payment Alerts
              </span>
            </label>
          </div>
        </div>
        
        {/* Save Button - aligned right */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={handleSave}
            style={{
              height: '32px',
              padding: '0 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: typography.size.base,
              fontWeight: typography.weight.medium,
              color: '#FFFFFF',
              backgroundColor: colors.primary,
              border: 'none',
              borderRadius: 0,
              cursor: 'pointer',
              transition: 'background-color 150ms ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#0A4A52';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = colors.primary;
            }}
          >
            <PictureIcon name="save" size={16} />
            <span>Save Settings</span>
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}
