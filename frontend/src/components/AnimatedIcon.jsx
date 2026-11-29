import {
  LayoutDashboard, Bell, ClipboardList, Wallet, Users, Tags,
  BarChart3, ScrollText, Settings, LogOut, Clock, CircleAlert,
  TrendingUp, Package, Scale, Receipt, Plus, Pencil, Trash2,
  Download, Eye, EyeOff, Check, X, Search, Filter, Calendar, Phone,
  MoreHorizontal, ChevronRight, ChevronDown, RefreshCw, Camera, ImagePlus,
  Banknote, Smartphone, PackageCheck, WashingMachine, Wind,
  Shirt, CircleCheck, TriangleAlert, Loader2, ArrowLeft, ArrowRight,
  FileSearch, Sparkles, ChartColumn, Crown, UserX, Key, User, Coins, Hourglass,
  List, Shield, ShieldAlert, ShieldCheck, Store, MapPin, Mail
} from "lucide-react";

/**
 * AnimatedIcon — Centralized icon component with consistent animations
 * 
 * Maps icon names to lucide-react components and applies CSS animations
 * controlled by parent hover state.
 * 
 * Props:
 * - name: string - icon identifier (e.g., "bell", "dashboard")
 * - size: number - icon size in px (default varies by context)
 * - className: string - additional CSS classes
 * - strokeWidth: number - icon stroke width (default: 1.75)
 */

const ICON_MAP = {
  // Sidebar navigation
  dashboard: LayoutDashboard,
  bell: Bell,
  clipboard: ClipboardList,
  wallet: Wallet,
  users: Users,
  services: Tags,
  report: BarChart3,
  audit: ScrollText,
  settings: Settings,
  logout: LogOut,
  
  // Dashboard & cards
  clock: Clock,
  "alert-circle": CircleAlert,
  "trending-up": TrendingUp,
  package: Package,
  scale: Scale,
  receipt: Receipt,
  
  // Buttons
  plus: Plus,
  edit: Pencil,
  trash: Trash2,
  download: Download,
  eye: Eye,
  "eye-off": EyeOff,
  check: Check,
  x: X,
  search: Search,
  filter: Filter,
  calendar: Calendar,
  phone: Phone,
  "more-horizontal": MoreHorizontal,
  "chevron-right": ChevronRight,
  chevron: ChevronDown,
  refresh: RefreshCw,
  camera: Camera,
  "image-plus": ImagePlus,
  back: ArrowLeft,
  arrowright: ArrowRight,
  
  // Payment methods
  cash: Banknote,
  gcash: Smartphone,
  maya: Smartphone,
  
  // Order status
  "package-check": PackageCheck,
  "washing-machine": WashingMachine,
  wind: Wind,
  shirt: Shirt,
  "circle-check": CircleCheck,
  
  // Notifications
  "triangle-alert": TriangleAlert,
  
  // User management
  crown: Crown,
  "user-off": UserX,
  key: Key,
  user: User,
  
  // Reports & misc
  coin: Coins,
  hourglass: Hourglass,
  "bar-chart": BarChart3,
  
  // Audit log
  "list-details": List,
  "shield-lock": Shield,
  "shield-x": ShieldAlert,
  "shield-check": ShieldCheck,
  "alert-triangle": TriangleAlert,
  
  // Shop settings
  "building-store": Store,
  "map-pin": MapPin,
  envelope: Mail,
  "wash-machine": WashingMachine,
  
  // Loading
  spinner: Loader2,
  
  // Alternative icons
  "file-search": FileSearch,
  sparkles: Sparkles,
  "chart-column": ChartColumn,
};

export default function AnimatedIcon({ 
  name, 
  size = 20, 
  className = "", 
  strokeWidth = 1.75,
  ...props 
}) {
  const IconComponent = ICON_MAP[name];
  
  if (!IconComponent) {
    console.warn(`AnimatedIcon: Unknown icon name "${name}"`);
    return null;
  }
  
  return (
    <IconComponent
      size={size}
      strokeWidth={strokeWidth}
      className={`icon ${className}`}
      aria-hidden="true"
      {...props}
    />
  );
}
