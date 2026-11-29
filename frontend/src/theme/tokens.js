/**
 * LaundryGo Design System Tokens
 * 
 * Single source of truth for all design values.
 * Professional, enterprise-grade, calm aesthetic.
 * Flat, structured, slim, information-dense.
 */

export const colors = {
  // Primary teal accent (only accent hue)
  primary: '#0F5C66',
  primaryDark: '#092A30',
  primaryTint: '#E8F3F4',
  
  // Page backgrounds
  pageBg: '#F8FAFA',
  cardBg: '#FFFFFF',
  
  // Borders
  border: '#DCE6E8',
  
  // Text hierarchy
  text: '#132326',
  textMuted: '#5A6F73',
  textFaint: '#8A9BA0',
  
  // Dark surface variants (for dark nav/hero)
  darkBg: '#092A30',
  darkText: '#C9D8DB',
  
  // Status colors (always with text label, never color alone)
  status: {
    pending: {
      text: '#C58B2A',
      bg: '#FBF3E2',
    },
    inProgress: {
      text: '#C58B2A',
      bg: '#FBF3E2',
    },
    completed: {
      text: '#1E7E62',
      bg: '#E6F4EE',
    },
    delivered: {
      text: '#1E7E62',
      bg: '#E6F4EE',
    },
    cancelled: {
      text: '#B42318',
      bg: '#FDECEA',
    },
    error: {
      text: '#B42318',
      bg: '#FDECEA',
    },
    draft: {
      text: '#5A6F73',
      bg: '#F1F4F5',
    },
    inactive: {
      text: '#5A6F73',
      bg: '#F1F4F5',
    },
  },
  
  // Hover states
  hover: {
    bg: '#E8F3F4',
    text: '#0F5C66',
    border: '#0F5C66',
    tableRowBg: '#F3F8F8',
  },
  
  // Focus ring
  focus: '#0F5C66',
  
  // Shadows (minimal)
  shadow: 'rgba(0, 0, 0, 0.04)',
};

export const spacing = {
  // 8px grid system
  gridUnit: 8,
  cardPadding: 16,
  cardGap: 16,
  sectionGap: 24,
};

export const layout = {
  // Sidebar
  sidebarWidth: 220,
  sidebarPadding: 12,
  sidebarItemHeight: 32,
  sidebarItemPadding: 12,
  sidebarItemGap: 2,
  sidebarSectionMarginTop: 16,
  sidebarSectionMarginBottom: 4,
  
  // Top bar
  topBarHeight: 48,
  
  // Logo
  logoHeight: 28,
  logoPadding: 16,
  
  // Nav items
  navItemHeight: 32,
  navItemPadding: 12,
  navItemGap: 4,
  
  // Notification badge
  badgeSize: 16,
  
  // Table
  tableRowHeight: 40,
  tableHeaderHeight: 40,
};

export const typography = {
  // Font family (Inter only)
  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  
  // Font sizes (small and light)
  size: {
    base: '13px',
    label: '12px',
    heading: '14px',
    section: '11px',
    badge: '11px',
    tag: '10px',
    kpi: '24px',
  },
  
  // Font weights (max 3: 400, 500, 600)
  weight: {
    normal: 400,
    medium: 500,
    semibold: 600,
  },
  
  // Letter spacing
  letterSpacing: {
    tight: '-0.01em',
    section: '0.02em',
  },
  
  // Line height
  lineHeight: {
    tight: 1.4,
    normal: 1.5,
  },
};

export const shape = {
  // Border radius is 0 everywhere (strict)
  radius: 0,
  
  // Border widths
  borderWidth: {
    default: '1px',
    focus: '2px',
    active: '2px',
  },
};

export const animation = {
  // Transition durations
  duration: {
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
    countUp: '800ms',
    chartDraw: '800ms',
  },
  
  // Easing
  easing: {
    default: 'ease',
    out: 'ease-out',
    inOut: 'ease-in-out',
  },
  
  // Stagger delay for card animations
  staggerDelay: '40ms',
};

export const chart = {
  // Chart styling
  lineWidth: 2,
  areaOpacity: 0.08,
  gridOpacity: 0.1,
  barRadius: 0, // square tops
};

export const statusMap = {
  // Maps status keys to color tokens
  'pending': 'pending',
  'pending approval': 'pending',
  'in progress': 'inProgress',
  'processing': 'inProgress',
  'washing': 'inProgress',
  'drying': 'inProgress',
  'folding': 'inProgress',
  'completed': 'completed',
  'delivered': 'delivered',
  'ready for pickup': 'completed',
  'released': 'delivered',
  'cancelled': 'cancelled',
  'rejected': 'cancelled',
  'error': 'error',
  'failed': 'error',
  'draft': 'draft',
  'inactive': 'inactive',
  'received': 'inProgress',
  'weighed': 'inProgress',
  'paid': 'completed',
};

// Helper: Get status colors by status string
export function getStatusColors(status = '') {
  const key = status.toLowerCase().trim();
  const mapped = statusMap[key] || 'draft';
  return colors.status[mapped];
}

// Helper: Format currency
export function formatCurrency(amount) {
  return `₱${Number(amount).toFixed(2)}`;
}

// Helper: Get initials from name
export function getInitials(name = '', fallback = '?') {
  const cleaned = name.trim().replace(/\s*\(.*?\)\s*/g, '');
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1) {
    return words[0][0].toUpperCase();
  }
  return fallback.toUpperCase();
}

export default {
  colors,
  spacing,
  layout,
  typography,
  shape,
  animation,
  chart,
  statusMap,
  getStatusColors,
  formatCurrency,
  getInitials,
};
