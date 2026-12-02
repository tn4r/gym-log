/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#09090B',
        surface: '#17171C',
        raised: '#222229',
        line: '#2E2E37',
        muted: '#9A9AA6',
        accent: '#B6F23A',
        'accent-dim': '#7FA82A',
        danger: '#FF5A5F',
        warn: '#FFB020',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'Inter', 'Roboto', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
