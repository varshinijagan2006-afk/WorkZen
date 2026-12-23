/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F6F2',
        surface: '#FFFFFF',
        ink: '#17221D',
        muted: '#78827B',
        line: '#E5E9E3',
        sage: {
          DEFAULT: '#6D9B80',
          dark: '#59846B',
          light: '#E7F0E9',
        },
        coral: {
          DEFAULT: '#E99578',
          light: '#FDF1EC',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(23, 34, 29, 0.04)',
        soft: '0 8px 24px rgba(23, 34, 29, 0.06)',
      },
    },
  },
  plugins: [],
};
