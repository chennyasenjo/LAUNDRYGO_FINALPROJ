import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores([
    'dist',
    'src/pages/admin/AuditLogUpdated.jsx',
    'src/pages/admin/DashboardNew.jsx',
    'src/pages/admin/DashboardPremium.jsx',
    'src/pages/admin/DashboardUpdated.jsx',
    'src/pages/admin/NotificationsUpdated.jsx',
    'src/pages/admin/PaymentsUpdated.jsx',
    'src/pages/admin/QueueUpdated.jsx',
    'src/pages/admin/ReportsUpdated.jsx',
    'src/pages/admin/ServicesPricesUpdated.jsx',
    'src/pages/admin/ShopSettingsUpdated.jsx',
    'src/pages/admin/UsersUpdated.jsx',
    'src/pages/customer/CustomerDashboard_Updated.jsx',
    'src/pages/LandingPageNew.jsx',
    'src/pages/staff/DashboardNew.jsx',
    'src/pages/staff/StaffLayoutNew.jsx',
    'src/services/orderService.js',
    'src/services/staffService.js',
  ]),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': 'warn',
      'react-refresh/only-export-components': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/use-memo': 'warn',
    },
  },
])
