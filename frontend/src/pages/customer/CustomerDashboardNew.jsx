import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { Navigate, useNavigate } from "react-router-dom";
import { getCurrentCustomer, logoutCustomer } from "../../services/authService.js";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import AnimatedIcon from "../../components/AnimatedIcon.jsx";
import {
  Plus, FileText, CreditCard, Bell, MapPin, ChevronRight,
  Check, QrCode, Sparkles, Shirt, Bed, Info, Clock, PartyPopper
} from "lucide-react";

const PROMOS = [
  {
    title: "WEEKLY WASH DEAL",
    text: "Get 10% OFF on Wash-Dry-Fold services.",
    big: "10% OFF",
    dates: "Sep 1, 2026 – Sep 7, 2026",
    image: "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400&h=300&fit=crop&q=80"
  },
  {
    title: "FREE DELIVERY DAY",
    text: "Enjoy FREE delivery for orders above ₱500.",
    big: "FREE Delivery",
    dates: "Sep 4, 2026 – Sep 4, 2026",
    image: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?w=400&h=300&fit=crop&q=80"
  },
  {
    title: "WEEKEND SPECIAL",
    text: "Wash, Dry & Press for only ₱35/kg this weekend.",
    big: "₱35/kg",
    dates: "Sep 4, 2026 – Sep 6, 2026",
    image: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=400&h=300&fit=crop&q=80"
  },
];

const QUICK_ACTIONS = [
  { key: "book", label: "Book Now", path: "/book", icon: Plus, color: "bg-teal-50 text-teal-600" },
  { key: "orders", label: "My Orders", path: "/orders", icon: FileText, color: "bg-blue-50 text-blue-600" },
  { key: "payment", label: "Payment", path: "/payment", icon: CreditCard, color: "bg-purple-50 text-purple-600" },
  { key: "alerts", label: "Notifications", path: "/alerts", icon: Bell, color: "bg-amber-50 text-amber-600" },
];

const STAGES = [
  "Received",
  "Weighed",
  "Paid",
  "Washing",
  "Drying",
  "Folding",
];

const CURRENT_STAGE = 3; // Washing
const CURRENT_ORDER = {
  id: "LG-2001",
  service: "Wash, Dry & Fold",
  weight: "6.2 kg",
  total: "₱186",
};

const ORDERS = [
  { id: "LG-1001", tag: "BOOKING", price: "~₱135", meta: "~3 kg · Wash & Fold", status: "Pending Approval", tone: "amber" },
  { id: "LG-2001", tag: "ACTIVE", price: "₱186", meta: "6.2 kg · Wash, Dry & Fold", status: "Washing", tone: "blue" },
  { id: "LG-2002", tag: "BOOKING", price: "₱220", meta: "5.5 kg · Wash & Dry", status: "Processing", tone: "blue" },
  { id: "LG-2003", tag: "READY", price: "₱180", meta: "4 kg · Wash & Fold", status: "Ready for Pickup", tone: "green", ready: true },
];

const SERVICES = [
  { 
    icon: Sparkles, 
    name: "Wash, Dry & Fold", 
    price: "₱30/kg", 
    desc: "Everyday clothes washed, dried, and neatly folded.", 
    est: "Est. 24 hours",
    gallery: [
      { 
        url: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?w=500&h=400&fit=crop&q=85",
        caption: "Neatly folded fresh laundry"
      },
      { 
        url: "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=500&h=400&fit=crop&q=85",
        caption: "Commercial washing machines"
      },
      { 
        url: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=500&h=400&fit=crop&q=85",
        caption: "Laundry basket with clean clothes"
      },
      { 
        url: "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?w=500&h=400&fit=crop&q=85",
        caption: "Stack of folded towels"
      },
      { 
        url: "https://images.unsplash.com/photo-1604335399105-a0c585fd81a1?w=500&h=400&fit=crop&q=85",
        caption: "Fresh clean garments"
      },
      { 
        url: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?w=500&h=400&fit=crop&q=85&sat=-100",
        caption: "Professional folding service"
      }
    ]
  },
  { 
    icon: Shirt, 
    name: "Wash, Dry & Press", 
    price: "₱50/kg", 
    desc: "Clothes washed, dried, and pressed for a ready-to-wear finish.", 
    est: "Est. 24–48 hours",
    gallery: [
      { 
        url: "https://images.unsplash.com/photo-1489274495757-95c7c837b101?w=500&h=400&fit=crop&q=85",
        caption: "Pressed shirts on hangers"
      },
      { 
        url: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=500&h=400&fit=crop&q=85",
        caption: "Steam ironing service"
      },
      { 
        url: "https://images.unsplash.com/photo-1590330297626-d7aff25a0431?w=500&h=400&fit=crop&q=85",
        caption: "Crisp dress shirts"
      },
      { 
        url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=500&h=400&fit=crop&q=85",
        caption: "Ironing board setup"
      },
      { 
        url: "https://images.unsplash.com/photo-1489274495757-95c7c837b101?w=500&h=400&fit=crop&q=85&sat=-50",
        caption: "Professional pressing"
      },
      { 
        url: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=500&h=400&fit=crop&q=85&sat=-50",
        caption: "Garment care details"
      }
    ]
  },
  { 
    icon: Bed, 
    name: "Heavy Laundry", 
    price: "₱40/kg", 
    desc: "For bedsheets, towels, tablecloths, and other heavier household laundry.", 
    est: "Est. 24–48 hours",
    gallery: [
      { 
        url: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=500&h=400&fit=crop&q=85",
        caption: "Fresh folded bedsheets"
      },
      { 
        url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=500&h=400&fit=crop&q=85",
        caption: "Stack of bath towels"
      },
      { 
        url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=500&h=400&fit=crop&q=85",
        caption: "Comforter and duvet care"
      },
      { 
        url: "https://images.unsplash.com/photo-1562223246-af066700e62e?w=500&h=400&fit=crop&q=85",
        caption: "Household linen folding"
      },
      { 
        url: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=500&h=400&fit=crop&q=85&sat=-50",
        caption: "Bulk linens processing"
      },
      { 
        url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=500&h=400&fit=crop&q=85&sat=-50",
        caption: "Towel stacking service"
      }
    ]
  },
  { 
    icon: Bed, 
    name: "Comforters & Curtains", 
    price: "₱70/kg", 
    desc: "Special care for bulky bedding and curtains.", 
    est: "Confirm at booking",
    gallery: [
      { 
        url: "/images/hero-commercial-laundry.jpg",
        caption: "Bulky laundry handled in a commercial washer"
      },
      { 
        url: "/images/how-dropoff.jpg",
        caption: "Linens prepared for laundry"
      }
    ]
  },
];

const READY_ROUTES = ["/dashboard", "/login", "/services", "/book", "/booking", "/orders", "/alerts", "/profile"];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// Gallery Photo Component with Loading, Hover Sheen Sweep & Scroll Parallax
function GalleryPhoto({ photo, serviceName, photoIndex, delay }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const photoRef = useRef(null);

  // Scroll-linked parallax effect
  const { scrollYProgress } = useScroll({
    target: photoRef,
    offset: ["start end", "end start"]
  });

  // Transform scroll position to parallax shift (-10px to 10px)
  const y = useTransform(scrollYProgress, [0, 1], [-10, 10]);

  return (
    <motion.div
      ref={photoRef}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.3 }}
      className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer group"
    >
      {/* Loading Skeleton */}
      {!loaded && !error && (
        <div className="absolute inset-0 bg-slate-200 animate-pulse"></div>
      )}

      {/* Image with Parallax */}
      {!error && (
        <motion.div
          style={{ y }}
          className="w-full h-full"
        >
          <img 
            src={photo.url}
            alt={`${serviceName} - ${photo.caption}`}
            className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={() => setLoaded(true)}
            onError={() => {
              setError(true);
              setLoaded(true);
            }}
          />
        </motion.div>
      )}

      {/* Soft Sheen Sweep on Hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out pointer-events-none"></div>

      {/* Error Fallback */}
      {error && (
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
          <div className="text-center px-2">
            <svg className="w-8 h-8 text-slate-400 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-[10px] text-slate-500 font-medium">Image unavailable</p>
          </div>
        </div>
      )}

      {/* Hover Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>

      {/* Caption Reveal on Hover */}
      <div className="absolute bottom-0 left-0 right-0 p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <p className="text-white text-[11px] font-medium leading-tight drop-shadow-lg">
          {photo.caption}
        </p>
      </div>
    </motion.div>
  );
}

export default function CustomerDashboardNew() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState(null);
  const [toast, setToast] = useState("");
  const touchX = useRef(null);

  useEffect(() => {
    let active = true;
    getCurrentCustomer()
      .then((account) => {
        if (!active) return;
        if (account) {
          const name = account.name || "Customer";
          const words = name.trim().split(/\s+/);
          setUser({
            id: String(account.id),
            name,
            firstName: words[0],
            initials: (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase(),
            address: account.address || "Cebu City, Cebu",
          });
        }
        setAuthLoading(false);
      })
      .catch((error) => {
        if (active) {
          setAuthError(error.message);
          setAuthLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setSlide((s) => (s + 1) % PROMOS.length), 5000);
    return () => clearInterval(timer);
  }, [slide]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  if (authLoading) return <p className="p-8 text-center" role="status">Loading customer account…</p>;
  if (authError) return <p className="p-8 text-center text-red-600" role="alert">{authError}</p>;
  if (!user) return <Navigate to="/login" replace />;

  const promo = PROMOS[slide];

  function open(path, label) {
    if (READY_ROUTES.includes(path)) navigate(path);
    else setToast(label + " is coming soon.");
  }

  async function logout() {
    try {
      await logoutCustomer();
      navigate("/login");
    } catch (error) {
      setToast(error.message);
    }
  }

  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < 40) return;
    setSlide((s) => (dx < 0 ? (s + 1) % PROMOS.length : (s - 1 + PROMOS.length) % PROMOS.length));
  };

  // Format location properly to Title Case
  const formatLocation = (location) => {
    return location
      .split(',')
      .map(part => part.trim().split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ')
      )
      .join(', ');
  };

  return (
    <CustomerLayout>
      {/* Thin Professional Teal Header */}
      <header className="relative bg-gradient-to-br from-[#1E9FB4] to-[#178CA0] overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iYSIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVHJhbnNmb3JtPSJyb3RhdGUoNDUpIj48cGF0aCBkPSJNLTEwIDMwaDYwdjJoLTYweiIgZmlsbD0iI2ZmZiIgZmlsbC1vcGFjaXR5PSIuMDMiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjYSkiLz48L3N2Zz4=')] opacity-40"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4">
          {/* Mobile Nav */}
          <motion.div 
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden mb-2.5 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/95 backdrop-blur-sm shadow-lg flex items-center justify-center">
                  <svg width="28" height="28" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="lgLg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#4fc7da"/>
                        <stop offset="1" stopColor="#1b8a9f"/>
                      </linearGradient>
                    </defs>
                    <circle cx="20" cy="20" r="16" stroke="url(#lgLg)" strokeWidth="2.6"/>
                    <circle cx="20" cy="20" r="9"  stroke="url(#lgLg)" strokeWidth="2.6"/>
                    <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="url(#lgLg)" strokeWidth="2" strokeLinecap="round"/>
                    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f"/>
                    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f"/>
                  </svg>
                </div>
                <div className="text-lg font-bold text-white leading-none">LaundryGo</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => open("/alerts", "Notifications")}
                className="relative px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-all"
              >
                <span className="text-xs font-semibold text-teal-700">Notification</span>
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
              </motion.button>
              
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setMenuOpen((o) => !o)}
                  className="w-8 h-8 rounded-lg bg-white text-teal-700 font-bold text-xs flex items-center justify-center shadow-lg"
                >
                  {user.initials}
                </motion.button>
                <AnimatePresence>
                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-10 z-50 w-48 bg-white rounded-xl shadow-xl border border-slate-200/80 overflow-hidden"
                      >
                        <div className="px-3 py-2.5 border-b border-slate-100">
                          <p className="font-semibold text-sm text-slate-900">{user.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{user.id}</p>
                        </div>
                        <button
                          onClick={logout}
                          className="w-full px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
                        >
                          Log out
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* Compact Welcome Section */}
          <motion.div 
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="text-white pb-2"
          >
            <p className="text-xs font-medium text-white/85 mb-0.5">{greeting()}</p>
            <h1 className="text-lg md:text-xl font-bold tracking-tight mb-1 leading-tight">
              Welcome back, <span className="text-[#FDE047]">{user.firstName}</span>!
            </h1>
            <p className="flex items-center gap-1.5 text-xs font-medium text-white/85">
              <MapPin className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>{formatLocation(user.address)}</span>
            </p>
          </motion.div>
        </div>
      </header>

      {/* Quick Actions Below Header (No Overlap) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="bg-white rounded-xl shadow-sm border border-slate-200/80 p-3 md:p-4"
        >
          <div className="grid grid-cols-4 gap-2 md:gap-3">
            {QUICK_ACTIONS.map((action, idx) => {
              const Icon = action.icon;
              const isArrowIcon = action.icon === Plus || action.icon === ChevronRight;
              return (
                <motion.button
                  key={action.key}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3 + (idx * 0.05) }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => open(action.path, action.label)}
                  className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-slate-50 transition-all duration-150"
                >
                  <AnimatedIcon
                    icon={Icon}
                    variant={action.icon === Bell ? "hover-tilt" : isArrowIcon ? "hover-nudge" : "default"}
                    size="w-4.5 h-4.5"
                    containerClass={`w-9 h-9 rounded-lg ${action.color}`}
                    strokeWidth={2.5}
                  />
                  <span className="text-[11px] font-semibold text-slate-700 text-center leading-tight">{action.label}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Main Content with Realistic Proportions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Realistic Promo Banner - Lighter Teal */}
            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.3 }}
              className="relative bg-teal-50 rounded-xl overflow-hidden min-h-[220px] shadow-lg border border-teal-100"
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              <div className="absolute inset-0 flex">
                <div className="w-full lg:w-7/12 p-5 flex flex-col justify-between z-10">
                  <div>
                    <span className="inline-block px-2.5 py-1 bg-yellow-400 text-teal-900 text-[10px] font-bold rounded-md mb-2">
                      LIMITED OFFER
                    </span>
                    <h2 className="text-lg md:text-xl font-bold text-teal-900 mb-1.5 leading-tight">
                      {promo.title}
                    </h2>
                    <p className="text-xs text-teal-700 mb-2 leading-relaxed">
                      {promo.text}
                    </p>
                    <div className="text-2xl md:text-3xl font-bold tabular-nums text-teal-600 mb-1">
                      {promo.big}
                    </div>
                    <p className="text-[10px] text-teal-600">{promo.dates}</p>
                  </div>
                  <motion.button
                    whileHover={{ x: 3 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => open("/book", "Booking")}
                    className="self-start px-4 py-2 bg-teal-600 text-white font-semibold text-xs rounded-lg hover:bg-teal-700 hover:shadow-lg transition-all duration-150"
                  >
                    Book Now
                  </motion.button>
                </div>
                
                {/* Real Laundry Image */}
                <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-5/12">
                  <img 
                    src={promo.image}
                    alt={promo.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-teal-50 via-teal-50/40 to-transparent"></div>
                </div>
              </div>

              {/* Carousel Dots */}
              <div className="absolute bottom-4 right-4 flex gap-1.5 z-10">
                {PROMOS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setSlide(i)}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      i === slide ? 'w-6 bg-teal-600' : 'w-1.5 bg-teal-400'
                    }`}
                  />
                ))}
              </div>
            </motion.section>

            {/* IN PROGRESS - Refined Card */}
            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.3 }}
              className="bg-white rounded-xl shadow-sm border border-slate-200/80 p-5 md:p-6"
            >
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-1">In Progress</p>
                  <h2 className="text-xl md:text-2xl font-bold text-slate-900 tabular-nums">#{CURRENT_ORDER.id}</h2>
                  <p className="text-xs text-slate-600 mt-1 font-medium">{CURRENT_ORDER.service}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Weight: {CURRENT_ORDER.weight}</p>
                </div>
                <div className="text-right">
                  <div className="text-xl md:text-2xl font-bold text-teal-600 tabular-nums">{CURRENT_ORDER.total}</div>
                  <p className="text-[10px] text-slate-500 mb-2 font-medium">Final Total</p>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-semibold bg-blue-50 text-blue-600 border border-blue-100">
                    {STAGES[CURRENT_STAGE]}
                  </span>
                </div>
              </div>

              {/* Refined Progress Stepper */}
              <div className="relative mb-6">
                {/* Progress Line */}
                <div className="absolute top-4 left-0 right-0 h-0.5 bg-slate-100">
                  <motion.div
                    className="h-full bg-teal-500 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(CURRENT_STAGE / (STAGES.length - 1)) * 100}%` }}
                    transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                  />
                </div>

                {/* Stage Indicators */}
                <div className="relative flex justify-between">
                  {STAGES.map((label, i) => {
                    const isDone = i < CURRENT_STAGE;
                    const isCurrent = i === CURRENT_STAGE;

                    return (
                      <div key={label} className="flex flex-col items-center">
                        <motion.div
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.6 + (i * 0.05) }}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
                            isDone
                              ? 'bg-teal-500 text-white shadow-sm'
                              : isCurrent
                              ? 'bg-blue-500 text-white shadow-md ring-2 ring-blue-100'
                              : 'bg-slate-100 border border-slate-200 text-slate-400'
                          }`}
                        >
                          {isDone ? (
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                          ) : (
                            <div className={`w-2 h-2 rounded-full ${isCurrent ? 'bg-white' : 'bg-slate-300'}`} />
                          )}
                        </motion.div>
                        <span className={`mt-2 text-[9px] font-semibold text-center leading-tight ${
                          isCurrent ? 'text-blue-600' : isDone ? 'text-teal-600' : 'text-slate-400'
                        }`}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-0.5">Current Status</p>
                  <p className="text-sm font-bold text-slate-900">{STAGES[CURRENT_STAGE].toUpperCase()}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Updates automatically in real-time</p>
                </div>
                <motion.button
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => open("/orders/" + CURRENT_ORDER.id, "Order tracking")}
                  className="px-4 py-2 bg-teal-500 text-white font-semibold text-xs rounded-lg hover:bg-teal-600 transition-colors"
                >
                  Track Order
                </motion.button>
              </div>
            </motion.section>
          </div>

          {/* Right Column - My Orders */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.3 }}
            className="lg:col-span-5"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base md:text-lg font-semibold text-slate-800 flex items-center gap-2">
                My Orders
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-teal-50 text-teal-700 text-xs font-bold rounded-md">
                  {ORDERS.length}
                </span>
              </h2>
              <button onClick={() => open("/orders", "Orders")} className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors">
                See All
              </button>
            </div>

            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-3">Active Orders</p>

            <div className="space-y-3">
              {ORDERS.map((o, idx) => (
                <motion.article
                  key={o.id}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + (idx * 0.05) }}
                  className="bg-white rounded-xl shadow-sm border border-slate-200/80 p-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">#{o.id}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        o.tone === 'amber' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        o.tone === 'blue' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                        'bg-green-50 text-green-700 border border-green-100'
                      }`}>
                        {o.tag}
                      </span>
                    </div>
                    <span className="font-bold text-sm text-slate-900 tabular-nums">{o.price}</span>
                  </div>

                  <p className="text-xs text-slate-600 mb-3 leading-relaxed">{o.meta}</p>

                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-semibold ${
                      o.tone === 'amber' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                      o.tone === 'blue' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                      'bg-green-50 text-green-700 border border-green-100'
                    }`}>
                      {o.status}
                    </span>
                    {o.ready && (
                      <button onClick={() => setQrOrder(o)} className="flex items-center gap-1 text-teal-600 font-semibold text-xs hover:text-teal-700 transition-colors">
                        <QrCode className="w-3.5 h-3.5" strokeWidth={2.5} />
                        QR
                      </button>
                    )}
                  </div>

                  {o.ready && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-50 px-2.5 py-1.5 rounded-lg border border-green-100">
                      <AnimatedIcon 
                        icon={Sparkles} 
                        variant="pulse"
                        size="w-3.5 h-3.5"
                        containerClass="w-auto h-auto bg-transparent border-0 text-green-600"
                        strokeWidth={2}
                      />
                      Ready to pick up!
                    </div>
                  )}
                </motion.article>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Services Section - Compact Preview Teaser */}
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.3 }}
          className="mt-8"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base md:text-lg font-semibold text-slate-800">Services & Pricing</h2>
            <button 
              onClick={() => open("/services", "Services")} 
              className="text-teal-700 hover:text-teal-800 font-medium text-sm transition-colors"
            >
              See More
            </button>
          </div>

          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-3">What We Offer</p>

          {/* Compact Info Banner */}
          <div className="flex items-start gap-2.5 p-3 bg-blue-50 border border-blue-100 rounded-lg mb-6">
            <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
              <Info className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs font-semibold text-blue-900 mb-0.5">Browse only — no booking here</p>
              <p className="text-xs text-blue-700 leading-relaxed">To place an order, use <strong>Book Now</strong> above.</p>
            </div>
          </div>

          {/* 2 Compact Preview Cards Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SERVICES.slice(0, 2).map((service, idx) => {
              const Icon = service.icon;
              return (
                <motion.article
                  key={service.name}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 + (idx * 0.1) }}
                  className="bg-white rounded-xl shadow-sm border border-slate-200/80 p-4 hover:shadow-md transition-shadow duration-200"
                >
                  {/* Service Header */}
                  <div className="flex items-start gap-2.5 mb-3">
                    <AnimatedIcon
                      icon={Icon}
                      variant="default"
                      size="w-4.5 h-4.5"
                      containerClass="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-600"
                      strokeWidth={1.75}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 mb-0.5 leading-tight">{service.name}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{service.desc}</p>
                    </div>
                  </div>

                  {/* Price & Time Badges */}
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 text-slate-600 text-[11px] font-medium rounded-lg border border-slate-200">
                      <Clock className="w-3 h-3" strokeWidth={1.75} />
                      {service.est}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 bg-teal-50 text-teal-700 text-xs font-bold rounded-lg border border-teal-200 tabular-nums">
                      {service.price}
                    </span>
                  </div>

                  {/* 2 Small Preview Photos */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {service.gallery.slice(0, 2).map((photo, photoIdx) => (
                      <div
                        key={photoIdx}
                        className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 group cursor-pointer"
                        onClick={() => open("/services", "Services")}
                      >
                        <img 
                          src={photo.url}
                          alt={`${service.name} preview ${photoIdx + 1}`}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        {/* Subtle Sheen */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-500 ease-out pointer-events-none"></div>
                      </div>
                    ))}
                  </div>
                </motion.article>
              );
            })}
          </div>

          {/* See More CTA Below Cards */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-4 text-center"
          >
            <button
              onClick={() => open("/services", "Services")}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-teal-700 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-colors"
            >
              View all 4 services with full galleries
            </button>
          </motion.div>
        </motion.section>
      </div>

      {/* QR Modal - Refined */}
      <AnimatePresence>
        {qrOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQrOrder(null)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl p-6 max-w-sm w-full text-center shadow-2xl"
            >
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-1">Claim Code</p>
              <h2 className="text-xl font-bold text-slate-900 mb-4">#{qrOrder.id}</h2>
              <div className="w-48 h-48 mx-auto bg-teal-50 border-2 border-dashed border-teal-300 rounded-xl flex items-center justify-center mb-4">
                <QrCode className="w-20 h-20 text-teal-600" strokeWidth={1.5} />
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Show this code at the counter to claim your laundry.</p>
              <button 
                onClick={() => setQrOrder(null)} 
                className="w-full px-4 py-2.5 bg-teal-500 text-white font-semibold text-sm rounded-lg hover:bg-teal-600 transition-colors"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-3 bg-slate-900 text-white text-sm font-medium rounded-lg shadow-2xl max-w-sm"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </CustomerLayout>
  );
}
