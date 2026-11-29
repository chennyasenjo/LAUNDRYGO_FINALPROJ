/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // Override border radius scale to enforce 0 everywhere
    borderRadius: {
      'none': '0',
      'DEFAULT': '0',
      'sm': '0',
      'md': '0',
      'lg': '0',
      'xl': '0',
      '2xl': '0',
      '3xl': '0',
      'full': '0',
    },
    extend: {
      colors: {
        // LaundryGo design system palette
        primary: '#0F5C66',
        'primary-dark': '#092A30',
        'primary-tint': '#E8F3F4',
        'page-bg': '#F8FAFA',
        'card-bg': '#FFFFFF',
        'border-default': '#DCE6E8',
        'text-default': '#132326',
        'text-muted': '#5A6F73',
        'text-faint': '#8A9BA0',
        'dark-bg': '#092A30',
        'dark-text': '#C9D8DB',
        'hover-bg': '#E8F3F4',
        'hover-text': '#0F5C66',
        'table-hover': '#F3F8F8',
        
        // Status colors
        'status-pending-text': '#C58B2A',
        'status-pending-bg': '#FBF3E2',
        'status-completed-text': '#1E7E62',
        'status-completed-bg': '#E6F4EE',
        'status-cancelled-text': '#B42318',
        'status-cancelled-bg': '#FDECEA',
        'status-draft-text': '#5A6F73',
        'status-draft-bg': '#F1F4F5',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'xs': '12px',
        'sm': '13px',
        'base': '13px',
        'lg': '14px',
        'xl': '16px',
        '2xl': '24px',
      },
      fontWeight: {
        normal: 400,
        medium: 500,
        semibold: 600,
      },
      letterSpacing: {
        tight: '-0.01em',
        section: '0.02em',
      },
      spacing: {
        'sidebar': '220px',
        'topbar': '48px',
      },
      boxShadow: {
        'sm': '0 1px 2px rgba(0, 0, 0, 0.04)',
        'DEFAULT': '0 1px 2px rgba(0, 0, 0, 0.04)',
        'md': '0 1px 2px rgba(0, 0, 0, 0.04)',
        'lg': '0 1px 2px rgba(0, 0, 0, 0.04)',
        'xl': '0 1px 2px rgba(0, 0, 0, 0.04)',
        '2xl': '0 1px 2px rgba(0, 0, 0, 0.04)',
      },
      transitionDuration: {
        'DEFAULT': '150ms',
        '200': '200ms',
      },
    },
  },
  plugins: [],
}
