import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#7c5cff',
          600: '#6d4aff',
          700: '#5b21b6',
          800: '#4c1d95',
          900: '#2e1065',
          950: '#1e0a3c',
        },
      },
    },
  },
  plugins: [],
}
export default config
