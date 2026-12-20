/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0A0C',
        surface: '#111115',
        elevated: '#16161C',
        panel: '#0E0E12',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      animation: {
        'slide-in': 'slideIn 260ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'toast-in': 'toastIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fade-in': 'fadeIn 180ms ease-out forwards',
        'pulse-soft': 'pulseSoft 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        slideIn: {
          '0%': { opacity: '0', transform: 'translateY(-8px) scale(0.985)', backgroundColor: 'rgba(16, 185, 129, 0.08)' },
          '40%': { opacity: '1', transform: 'translateY(0) scale(1)', backgroundColor: 'rgba(16, 185, 129, 0.06)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)', backgroundColor: 'transparent' },
        },
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
    },
  },
  plugins: [],
};
