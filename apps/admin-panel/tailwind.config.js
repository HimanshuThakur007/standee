/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontSize: {
        '2xs': ['var(--font-size-2xs, 0.75rem)', { lineHeight: '1.1rem' }],
        xs: ['var(--font-size-xs, 0.8125rem)', { lineHeight: '1.25rem' }],
        sm: ['var(--font-size-sm, 0.9375rem)', { lineHeight: '1.4rem' }],
        base: ['var(--font-size-base, 1rem)', { lineHeight: '1.5rem' }],
        lg: ['var(--font-size-lg, 1.1875rem)', { lineHeight: '1.75rem' }],
        xl: ['var(--font-size-xl, 1.375rem)', { lineHeight: '1.875rem' }],
        '2xl': ['var(--font-size-2xl, 1.625rem)', { lineHeight: '2rem' }],
        '3xl': ['var(--font-size-3xl, 2rem)', { lineHeight: '2.25rem' }],
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-20px) scale(1.05)' },
        },
        'float-slower': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-30px) scale(1.08)' },
        },
        'slide-up-fade': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'screen-glow': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        marquee: 'marquee 22s linear infinite',
        'float-slow': 'float-slow 8s ease-in-out infinite',
        'float-slower': 'float-slower 12s ease-in-out infinite',
        'slide-up-fade': 'slide-up-fade 0.7s ease-out both',
        'screen-glow': 'screen-glow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
