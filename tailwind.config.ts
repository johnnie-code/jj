import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#08090D',
        surface: '#101117',
        glass: 'rgba(255,255,255,0.045)',
        elevated: 'rgba(255,255,255,0.075)',
        hairline: 'rgba(255,255,255,0.09)',
        ink: '#F5F5F7',
        sub: '#92939E',
        muted: '#626472',
        accent: {
          DEFAULT: '#9B87F5',
          soft: 'rgba(155,135,245,0.14)',
        },
        sky: '#7EA7FF',
        success: '#63D9A2',
        warning: '#F2C879',
        danger: '#FF737D',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Inter"',
          '"Segoe UI"',
          'system-ui',
          'sans-serif',
        ],
        mono: ['"SF Mono"', '"JetBrains Mono"', '"Cascadia Code"', 'Menlo', 'monospace'],
      },
      borderRadius: {
        card: '22px',
        modal: '24px',
        btn: '14px',
        input: '13px',
      },
      boxShadow: {
        glass: '0 20px 60px -24px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.06)',
        lift: '0 18px 40px -18px rgba(0,0,0,0.7)',
        glow: '0 0 0 1px rgba(155,135,245,0.28), 0 18px 60px -20px rgba(155,135,245,0.35)',
        modal: '0 40px 120px -30px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.07)',
      },
      backdropBlur: {
        xs: '2px',
      },
      transitionTimingFunction: {
        apple: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '80%, 100%': { transform: 'scale(1.8)', opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.6s infinite',
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
