/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#DFF4F8',
          100: '#C4EBF1',
          200: '#9FE0EB',
          300: '#6DD0DF',
          400: '#3BB9CC',
          500: '#1E9FB4',
          600: '#178CA0',
          700: '#126D7E',
          800: '#0E5460',
          900: '#0A3B42',
        },
      },
    },
  },
  plugins: [],
}
