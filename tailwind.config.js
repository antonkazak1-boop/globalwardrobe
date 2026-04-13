/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'luxury-gold': {
          50: '#fef9e7',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        'luxury-beige': {
          50: '#faf8f3',
          100: '#f5f1e8',
          200: '#e8ddd0',
          300: '#d4c4b0',
          400: '#b8a085',
          500: '#9d8265',
          600: '#7d6850',
          700: '#5f4f3f',
          800: '#4a3e32',
          900: '#3d3329',
        }
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%)',
      }
    },
  },
  plugins: [],
}
