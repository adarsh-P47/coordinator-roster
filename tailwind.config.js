/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#4F46E5',
        'primary-dark': '#3730A3',
        violet: '#7C3AED',
        background: 'var(--color-background)',
        card: 'var(--color-card)',
        border: 'var(--color-border)',
        text: 'var(--color-text)',
        'text-muted': 'var(--color-text-muted)',
        link: 'var(--color-link)',
        'link-border': 'var(--color-link)',
        hover: 'var(--color-hover)',
        active: 'var(--color-active)',
        overlay: 'var(--color-overlay)',
        'on-primary': 'var(--color-on-primary)',
        'danger-button': 'var(--color-danger-button)',
        'brand-start': 'var(--color-brand-start)',
        'brand-end': 'var(--color-brand-end)',
        accent: {
          indigo: { fg: 'var(--accent-indigo)', bg: 'var(--accent-indigo-bg)' },
          teal: { fg: 'var(--accent-teal)', bg: 'var(--accent-teal-bg)' },
          rose: { fg: 'var(--accent-rose)', bg: 'var(--accent-rose-bg)' },
          amber: { fg: 'var(--accent-amber)', bg: 'var(--accent-amber-bg)' },
          sky: { fg: 'var(--accent-sky)', bg: 'var(--accent-sky-bg)' },
        },
        danger: {
          bg: 'var(--color-danger-bg)',
          border: 'var(--color-danger-border)',
          text: 'var(--color-danger-text)',
        },
        success: {
          bg: 'var(--color-success-bg)',
          border: 'var(--color-success-border)',
          text: 'var(--color-success-text)',
        },
        working: { bg: 'var(--status-working-bg)', text: 'var(--status-working-text)' },
        weekly_off: { bg: 'var(--status-weekly-off-bg)', text: 'var(--status-weekly-off-text)' },
        public_holiday: { bg: 'var(--status-public-holiday-bg)', text: 'var(--status-public-holiday-text)' },
        leave: { bg: 'var(--status-leave-bg)', text: 'var(--status-leave-text)' },
        comp_off: { bg: 'var(--status-comp-off-bg)', text: 'var(--status-comp-off-text)' },
        error: { bg: 'var(--status-error-bg)', text: 'var(--status-error-text)' },
        warning: { bg: 'var(--status-warning-bg)', text: 'var(--status-warning-text)' },
      },
      fontFamily: {
        sans: ['Open Sans', 'sans-serif'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
      },
    },
  },
  plugins: [],
};
