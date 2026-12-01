import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#14233B', 700: '#24364F', 500: '#55657D', 400: '#7A8699', 300: '#A7B0BE', 200: '#D5DBE3', 100: '#E7EBF0' },
        paper: '#F4F6F9',
        w1: { DEFAULT: '#2457C5', soft: '#E8EEFB' },
        w2: { DEFAULT: '#0F8B8D', soft: '#E3F4F3' },
        amber: { DEFAULT: '#E8A317', soft: '#FDF4DF', ink: '#8A5B00' },
        done: { DEFAULT: '#2E9E6A', soft: '#E4F4EC' },
        lost: { DEFAULT: '#C8463D', soft: '#FBE9E7' },
      },
      boxShadow: {
        panel: '0 1px 0 rgba(20,35,59,0.04), 0 1px 2px rgba(20,35,59,0.06)',
        drawer: '-24px 0 48px -12px rgba(20,35,59,0.25)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
    },
  },
  plugins: [],
} satisfies Config;
