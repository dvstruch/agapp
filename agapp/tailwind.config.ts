import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f6ff', 100: '#ebedff', 200: '#d1d6ff', 300: '#aab3ff',
          400: '#7c88ff', 500: '#5b63f5', 600: '#4548d8', 700: '#3838ae',
          800: '#2f308c', 900: '#2a2b70',
        },
      },
      borderRadius: { xl: '1rem', '2xl': '1.25rem' },
    },
  },
  plugins: [],
}
export default config
