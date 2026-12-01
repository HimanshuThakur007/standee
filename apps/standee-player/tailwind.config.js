/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        'zoom-in': {
          '0%': { transform: 'scale(1.1)', opacity: '0.8' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'slide-left': {
          '0%': { transform: 'translateX(5%)', opacity: '0.8' },
          '100%': { transform: 'translateX(0%)', opacity: '1' },
        },
      },
      animation: {
        marquee: 'marquee 22s linear infinite',
        'zoom-in': 'zoom-in 0.6s ease-out forwards',
        'slide-left': 'slide-left 0.5s ease-out forwards',
      },
    },
  },
  plugins: [],
};
