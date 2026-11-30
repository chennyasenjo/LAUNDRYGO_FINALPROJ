import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { getCurrentCustomer, logoutCustomer } from "../../services/authService.js";

// Sample user data
const sampleUser = {
  name: "Christian Ace",
  location: "danao, balud, dalaguete, cebu",
  phone: "0917 123 4567",
  email: "christian@email.com",
  since: "January 2025",
};

// Sample stats
const sampleStats = {
  orders: 12,
  active: 2,
  completed: 10,
  spent: "₱4.8k",
};

// Sample loyalty
const sampleLoyalty = {
  current: 10,
  target: 10,
  isUnlocked: true,
};

// More menu items
const moreItems = [
  { id: "addresses", title: "Saved addresses", icon: "map-pin" },
  { id: "payment", title: "Payment history", icon: "receipt" },
  { id: "notifications", title: "Notifications", icon: "bell" },
  { id: "security", title: "Account security", icon: "shield-check" },
  { id: "help", title: "Help & support", icon: "alert-circle" },
  { id: "legal", title: "Terms & privacy", icon: "audit" },
];

export default function ProfileNew() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  
  // Form state
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });
  const [isDirty, setIsDirty] = useState(false);

  // Load user data
  useEffect(() => {
    getCurrentCustomer()
      .then((account) => {
        const userData = account
          ? {
              name: account.name || "Customer",
              location: account.address || "Cebu City, Cebu",
              phone: account.phone || "",
              email: account.email || "",
              since: "January 2025",
            }
          : sampleUser;
        
        setUser(userData);
        setFormData({
          name: userData.name,
          phone: userData.phone,
          email: userData.email,
          address: userData.location,
        });
        setLoading(false);
      })
      .catch(() => {
        setUser(sampleUser);
        setFormData({
          name: sampleUser.name,
          phone: sampleUser.phone,
          email: sampleUser.email,
          address: sampleUser.location,
        });
        setLoading(false);
      });
  }, []);

  // Auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message) => setToast(message);

  // Format location with proper capitalization
  const formatLocation = (location) => {
    return location
      .split(',')
      .map(part => part.trim().split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ')
      )
      .join(', ');
  };

  // Get initials
  const getInitials = (name) => {
    const words = name.trim().split(/\s+/);
    return words
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("");
  };

  // Handle form field change
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  // Handle discard
  const handleDiscard = () => {
    setFormData({
      name: user.name,
      phone: user.phone,
      email: user.email,
      address: user.location,
    });
    setIsDirty(false);
  };

  // Handle save
  const handleSave = () => {
    // TODO: Save to API
    setUser(prev => ({
      ...prev,
      name: formData.name,
      phone: formData.phone,
      location: formData.address,
    }));
    setIsDirty(false);
    showToast("Profile updated successfully");
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await logoutCustomer();
      navigate("/login");
    } catch (error) {
      showToast(error.message || "Failed to log out");
    }
  };

  // Handle more item click
  const handleMoreClick = (id) => {
    switch (id) {
      case "addresses":
        showToast("Saved addresses is coming soon");
        break;
      case "payment":
        showToast("Payment history is coming soon");
        break;
      case "notifications":
        navigate("/alerts");
        break;
      case "security":
        showToast("Account security is coming soon");
        break;
      case "help":
        showToast("Help & support is coming soon");
        break;
      case "legal":
        showToast("Terms & privacy is coming soon");
        break;
      default:
        break;
    }
  };

  if (loading) {
    return (
      <CustomerLayout>
        <CustomerPageHeader title="My profile" subtitle="Manage your personal information" />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-slate-600">Loading profile...</p>
        </div>
      </CustomerLayout>
    );
  }

  if (!user) {
    return (
      <CustomerLayout>
        <CustomerPageHeader title="My profile" subtitle="Manage your personal information" />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-red-600">Failed to load profile</p>
        </div>
      </CustomerLayout>
    );
  }

  const loyaltyPercentage = Math.min((sampleLoyalty.current / sampleLoyalty.target) * 100, 100);

  return (
    <CustomerLayout>
      <div className="portal-profile portal-profile--customer min-h-screen bg-gradient-to-br from-[#F0F9FA] to-white flex flex-col">
        <CustomerPageHeader title="My profile" subtitle="Manage your personal information" />
        <div className="portal-profile__container flex-1 pt-3 md:pt-4 px-4 md:px-6 pb-4 md:pb-6 w-full">
          {/* Main Card - Full Width */}
          <div className="portal-profile__surface bg-white rounded-xl shadow-[0_4px_16px_rgba(14,116,144,0.08)] border border-[#D5EEF1] flex flex-col h-full">
            {/* Header Banner with Avatar */}
            <div className="portal-profile__top">
              {/* Gradient Banner with Pattern */}
              <div className="portal-profile__cover relative h-24 bg-gradient-to-br from-[#0E7490] to-[#22A6B3] rounded-t-xl overflow-hidden">
                {/* Subtle Circle Pattern */}
                <div className="absolute inset-0 opacity-10">
                  <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <pattern id="circles" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
                        <circle cx="40" cy="40" r="30" fill="white" fillOpacity="0.3"/>
                        <circle cx="0" cy="0" r="30" fill="white" fillOpacity="0.2"/>
                        <circle cx="80" cy="80" r="30" fill="white" fillOpacity="0.2"/>
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#circles)"/>
                  </svg>
                </div>

                {/* Camera Button */}
                <button
                  className="portal-profile__cover-action absolute top-3 right-3 w-8 h-8 bg-white/95 hover:bg-white rounded-full flex items-center justify-center transition-all shadow-md hover:shadow-lg z-10"
                  aria-label="Change cover photo"
                  onClick={() => showToast("Change cover photo coming soon")}
                >
                  <PictureIcon name="camera" className="w-3.5 h-3.5 text-[#0E7490]" />
                </button>
              </div>

              {/* Avatar, Name and Action Buttons Row */}
              <div className="portal-profile__identity-row relative px-6 pt-3 pb-4">
                <div className="flex items-end gap-4">
                  <div className="flex items-end gap-4">
                    {/* Avatar - white with teal ring */}
                    <div className="relative -mt-12 z-10">
                      <div className="portal-profile__avatar w-20 h-20 rounded-full bg-white border-4 border-[#0E7490] shadow-lg flex items-center justify-center">
                        <span className="text-xl font-bold text-[#0E7490]">
                          {getInitials(user.name)}
                        </span>
                      </div>
                    </div>

                    {/* Name and Since */}
                    <div className="portal-profile__identity pb-0.5">
                      <h2 className="portal-profile__name text-lg font-semibold text-[#0F2A33] leading-tight tracking-normal">{user.name}</h2>
                      <p className="portal-profile__meta text-xs text-[#7A929B] mt-0.5">Customer since {user.since}</p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="portal-profile__actions flex gap-2 pb-0.5">
                    <button
                      onClick={handleDiscard}
                      disabled={!isDirty}
                      className="portal-profile__button portal-profile__button--secondary px-3 py-1.5 border-2 border-[#0E7490] text-[#0E7490] text-xs font-semibold rounded-lg hover:bg-[#F0F9FA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                    >
                      Discard
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={!isDirty}
                      className="portal-profile__button portal-profile__button--primary px-3 py-1.5 bg-gradient-to-r from-[#0E7490] to-[#22A6B3] hover:from-[#0c5f79] hover:to-[#1e8c97] text-white text-xs font-semibold rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-md"
                    >
                      Save changes
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Row - With Teal Tiles */}
            <div className="portal-profile__stats-wrap px-6 py-3 border-y border-[#D5EEF1]">
              <div className="portal-profile__stats grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="portal-profile__stat bg-[#E6F6F8] rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-[#0E7490] tabular-nums">{sampleStats.orders}</p>
                  <p className="text-xs font-medium text-[#3B5560] mt-0.5">Orders</p>
                </div>
                <div className="portal-profile__stat bg-[#E6F6F8] rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-[#0E7490] tabular-nums">{sampleStats.active}</p>
                  <p className="text-xs font-medium text-[#3B5560] mt-0.5">Active</p>
                </div>
                <div className="portal-profile__stat bg-[#E6F6F8] rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-[#0E7490] tabular-nums">{sampleStats.completed}</p>
                  <p className="text-xs font-medium text-[#3B5560] mt-0.5">Completed</p>
                </div>
                <div className="portal-profile__stat portal-profile__stat--highlight bg-gradient-to-br from-[#E6F6F8] to-[#D5EEF1] rounded-lg p-3 text-center shadow-sm">
                  <p className="text-xl font-bold text-[#0E7490] tabular-nums">{sampleStats.spent}</p>
                  <p className="text-xs font-medium text-[#3B5560] mt-0.5">Total spent</p>
                </div>
              </div>
            </div>

            {/* Two Column Grid */}
            <div className="portal-profile__content p-6 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6">
              {/* LEFT: Personal Details */}
              <div className="portal-profile__card bg-white rounded-xl border border-[#D5EEF1] shadow-[0_2px_8px_rgba(14,116,144,0.06)] p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-5 bg-gradient-to-b from-[#0E7490] to-[#22A6B3] rounded-full"></div>
                  <h3 className="portal-profile__card-title text-sm font-semibold text-[#0F2A33]">Personal details</h3>
                </div>
                
                {/* 2x2 Grid Form */}
                <div className="portal-profile__form-grid grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="portal-profile__field">
                    <label className="block text-xs font-medium text-[#3B5560] mb-1.5">Full name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      className="w-full h-10 px-3 text-sm text-[#0F2A33] bg-white border border-[#CFE3E7] rounded-lg focus:outline-none focus:ring-[3px] focus:ring-[rgba(34,166,179,0.2)] focus:border-[#22A6B3] transition-all"
                    />
                  </div>

                  {/* Phone Number */}
                  <div className="portal-profile__field">
                    <label className="block text-xs font-medium text-[#3B5560] mb-1.5">Phone number</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleChange('phone', e.target.value)}
                      className="w-full h-10 px-3 text-sm text-[#0F2A33] bg-white border border-[#CFE3E7] rounded-lg focus:outline-none focus:ring-[3px] focus:ring-[rgba(34,166,179,0.2)] focus:border-[#22A6B3] transition-all"
                    />
                  </div>

                  {/* Email Address */}
                  <div className="portal-profile__field">
                    <label className="block text-xs font-medium text-[#3B5560] mb-1.5">Email address</label>
                    <input
                      type="email"
                      value={formData.email}
                      readOnly
                      className="w-full h-10 px-3 text-sm bg-[#F0F9FA] border border-[#D5EEF1] text-[#7A929B] rounded-lg cursor-not-allowed"
                    />
                  </div>

                  {/* Address */}
                  <div className="portal-profile__field">
                    <label className="block text-xs font-medium text-[#3B5560] mb-1.5">Address</label>
                    <input
                      type="text"
                      value={formatLocation(formData.address)}
                      onChange={(e) => handleChange('address', e.target.value)}
                      className="w-full h-10 px-3 text-sm text-[#0F2A33] bg-white border border-[#CFE3E7] rounded-lg focus:outline-none focus:ring-[3px] focus:ring-[rgba(34,166,179,0.2)] focus:border-[#22A6B3] transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT: Loyalty + More */}
              <div className="portal-profile__side">
                {/* Loyalty Rewards - Teal Gradient Card */}
                <div className="portal-profile__highlight bg-gradient-to-br from-[#0E7490] to-[#22A6B3] rounded-xl shadow-lg p-5 relative overflow-hidden">
                  {/* Subtle pattern overlay */}
                  <div className="absolute inset-0 opacity-5">
                    <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <pattern id="dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                          <circle cx="10" cy="10" r="2" fill="white"/>
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#dots)"/>
                    </svg>
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-1 h-5 bg-white rounded-full"></div>
                      <h3 className="portal-profile__highlight-title text-sm font-semibold text-white">Loyalty rewards</h3>
                    </div>
                    
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs text-white/90 whitespace-nowrap">{sampleLoyalty.current} of {sampleLoyalty.target} orders</span>
                      {sampleLoyalty.isUnlocked && (
                        <button
                          onClick={() => showToast("Redeem reward coming soon")}
                          className="ml-auto px-3 py-1.5 bg-white hover:bg-white/95 text-[#0E7490] text-xs font-semibold rounded-lg transition-all shadow-md hover:shadow-lg"
                        >
                          Redeem reward
                        </button>
                      )}
                    </div>
                    
                    <div className="h-2 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
                      <div
                        className="h-full bg-white rounded-full transition-all duration-500 shadow-sm"
                        style={{ width: `${loyaltyPercentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* More - With hover effects */}
                <div className="portal-profile__card bg-white rounded-xl border border-[#D5EEF1] shadow-[0_2px_8px_rgba(14,116,144,0.06)] p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-5 bg-gradient-to-b from-[#0E7490] to-[#22A6B3] rounded-full"></div>
                    <h3 className="portal-profile__card-title text-sm font-semibold text-[#0F2A33]">More</h3>
                  </div>
                  
                  <div className="space-y-1">
                    {moreItems.map((item) => {
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleMoreClick(item.id)}
                          className="portal-profile__row w-full flex items-center gap-2.5 py-2 text-left hover:bg-[#F0F9FA] transition-all -mx-2 px-2 rounded-lg group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#E6F6F8] flex items-center justify-center flex-shrink-0 group-hover:bg-[#D5EEF1] transition-colors">
                            <PictureIcon name={item.icon} className="w-4 h-4 text-[#0E7490]" />
                          </div>
                          <span className="flex-1 text-sm font-medium text-[#0F2A33]">{item.title}</span>
                          <PictureIcon name="chevron" className="w-4 h-4 text-[#7A929B] group-hover:translate-x-1 transition-transform" />
                        </button>
                      );
                    })}

                    {/* Log Out */}
                    <button
                      onClick={handleLogout}
                      className="portal-profile__row w-full flex items-center gap-2.5 py-2 text-left hover:bg-[#FEF2F2] transition-colors -mx-2 px-2 rounded-lg group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0 group-hover:bg-red-100 transition-colors">
                        <PictureIcon name="logout" className="w-4 h-4 text-red-600" />
                      </div>
                      <span className="flex-1 text-sm font-semibold text-red-600">Log out</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-3 bg-[#0F2A33] text-white text-sm font-medium rounded-lg shadow-2xl max-w-sm"
          role="status"
        >
          {toast}
        </div>
      )}
    </CustomerLayout>
  );
}
