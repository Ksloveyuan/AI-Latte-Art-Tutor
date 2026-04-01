/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fef3f2',
          100: '#fee5e2',
          200: '#fecfca',
          300: '#fcaea5',
          400: '#f87f70',
          500: '#f05643',
          600: '#dd3a25',
          700: '#ba2d1b',
          800: '#9a281a',
          900: '#80271d',
        },
      },
    },
  },
  plugins: [],
};
