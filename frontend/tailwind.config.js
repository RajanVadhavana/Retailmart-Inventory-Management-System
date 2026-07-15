/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          300: '#9fb3c8',
          400: '#829ab1',
          500: '#627d98',
          600: '#486581',
          700: '#334e68',
          800: '#243b53',
          900: '#102a43',
          950: '#0a1929',
        },
        warm: {
          50: '#fdfcfb',
          100: '#faf6f1',
          200: '#f5ede3',
          300: '#eddcca',
          400: '#e2c5a6',
          500: '#d4a87a',
          600: '#c48d56',
          700: '#a87240',
          800: '#8a5d36',
          900: '#714c2f',
        },
        accent: {
          gold: '#b8860b',
          copper: '#b87333',
          bronze: '#cd7f32',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'warm-sm': '0 1px 3px 0 rgba(180, 140, 100, 0.08), 0 1px 2px -1px rgba(180, 140, 100, 0.08)',
        'warm-md': '0 4px 6px -1px rgba(180, 140, 100, 0.08), 0 2px 4px -2px rgba(180, 140, 100, 0.06)',
        'warm-lg': '0 10px 25px -3px rgba(180, 140, 100, 0.1), 0 4px 10px -4px rgba(180, 140, 100, 0.08)',
        'warm-xl': '0 20px 40px -5px rgba(180, 140, 100, 0.12), 0 8px 16px -8px rgba(180, 140, 100, 0.08)',
      },
    },
  },
  plugins: [],
};
