import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';

/**
 * Token Design System WACEL
 * Nilai light mode 100% identik dengan docs/stitch-reference/html/01-ringkasan/code.html,
 * memakai CSS variables RGB agar Mode Gelap & modifier opacity (/60, /40) bekerja otomatis.
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: 'rgb(var(--rgb-primary) / <alpha-value>)',
        'on-primary': 'rgb(var(--rgb-on-primary) / <alpha-value>)',
        'primary-container': 'rgb(var(--rgb-primary-container) / <alpha-value>)',
        'on-primary-container':
          'rgb(var(--rgb-on-primary-container) / <alpha-value>)',
        secondary: 'rgb(var(--rgb-secondary) / <alpha-value>)',
        'on-secondary': 'rgb(var(--rgb-on-secondary) / <alpha-value>)',
        'secondary-container':
          'rgb(var(--rgb-secondary-container) / <alpha-value>)',
        'on-secondary-container':
          'rgb(var(--rgb-on-secondary-container) / <alpha-value>)',
        income: 'rgb(var(--rgb-income) / <alpha-value>)',
        'on-income': 'rgb(var(--rgb-on-income) / <alpha-value>)',
        'income-container': 'rgb(var(--rgb-income-container) / <alpha-value>)',
        'on-income-container':
          'rgb(var(--rgb-on-income-container) / <alpha-value>)',
        expense: 'rgb(var(--rgb-expense) / <alpha-value>)',
        'on-expense': 'rgb(var(--rgb-on-expense) / <alpha-value>)',
        'expense-container': 'rgb(var(--rgb-expense-container) / <alpha-value>)',
        'on-expense-container':
          'rgb(var(--rgb-on-expense-container) / <alpha-value>)',
        warning: 'rgb(var(--rgb-warning) / <alpha-value>)',
        'on-warning': 'rgb(var(--rgb-on-warning) / <alpha-value>)',
        'warning-container': 'rgb(var(--rgb-warning-container) / <alpha-value>)',
        'on-warning-container':
          'rgb(var(--rgb-on-warning-container) / <alpha-value>)',
        error: 'rgb(var(--rgb-error) / <alpha-value>)',
        'on-error': 'rgb(var(--rgb-on-error) / <alpha-value>)',
        'error-container': 'rgb(var(--rgb-error-container) / <alpha-value>)',
        'on-error-container':
          'rgb(var(--rgb-on-error-container) / <alpha-value>)',
        background: 'rgb(var(--rgb-background) / <alpha-value>)',
        'on-background': 'rgb(var(--rgb-on-background) / <alpha-value>)',
        surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
        'surface-container-lowest':
          'rgb(var(--rgb-surface-container-lowest) / <alpha-value>)',
        'surface-container-low':
          'rgb(var(--rgb-surface-container-low) / <alpha-value>)',
        'surface-container': 'rgb(var(--rgb-surface-container) / <alpha-value>)',
        'surface-container-high':
          'rgb(var(--rgb-surface-container-high) / <alpha-value>)',
        'on-surface': 'rgb(var(--rgb-on-surface) / <alpha-value>)',
        'on-surface-variant':
          'rgb(var(--rgb-on-surface-variant) / <alpha-value>)',
        outline: 'rgb(var(--rgb-outline) / <alpha-value>)',
        'outline-variant': 'rgb(var(--rgb-outline-variant) / <alpha-value>)',
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '20px',
        section: '24px',
        'page-margin': '16px',
      },
      boxShadow: {
        card: '0 2px 10px rgba(15, 23, 42, 0.05)',
        'hero-primary': '0 6px 20px rgba(29, 78, 216, 0.22)',
        'hero-expense': '0 6px 20px rgba(200, 30, 30, 0.22)',
        'bottom-nav': '0 -4px 16px rgba(15, 23, 42, 0.06)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        headline: ['"Plus Jakarta Sans"', 'sans-serif'],
        title: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['"Plus Jakarta Sans"', 'sans-serif'],
        label: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      fontSize: {
        'display-lg': [
          '2.25rem',
          { lineHeight: '2.75rem', letterSpacing: '-0.5px', fontWeight: '700' },
        ],
        'display-lg-mobile': [
          '1.75rem',
          { lineHeight: '2.125rem', letterSpacing: '-0.5px', fontWeight: '700' },
        ],
        'headline-lg': [
          '1.375rem',
          { lineHeight: '1.75rem', letterSpacing: '-0.25px', fontWeight: '700' },
        ],
        'headline-md': [
          '1.125rem',
          { lineHeight: '1.5rem', letterSpacing: '-0.15px', fontWeight: '700' },
        ],
        'title-lg': [
          '1rem',
          { lineHeight: '1.375rem', letterSpacing: '0px', fontWeight: '600' },
        ],
        'title-md': [
          '0.9375rem',
          { lineHeight: '1.25rem', letterSpacing: '0px', fontWeight: '600' },
        ],
        'body-lg': [
          '0.9375rem',
          { lineHeight: '1.375rem', letterSpacing: '0px', fontWeight: '400' },
        ],
        'body-md': [
          '0.875rem',
          { lineHeight: '1.25rem', letterSpacing: '0px', fontWeight: '400' },
        ],
        'label-lg': [
          '0.875rem',
          { lineHeight: '1.125rem', letterSpacing: '0px', fontWeight: '600' },
        ],
        'label-md': [
          '0.75rem',
          { lineHeight: '1rem', letterSpacing: '0.1px', fontWeight: '600' },
        ],
        'label-sm': [
          '0.75rem',
          { lineHeight: '1rem', letterSpacing: '0.2px', fontWeight: '600' },
        ],
      },
      transitionDuration: {
        'state-change': '100ms',
        'surface-enter': '220ms',
        'surface-exit': '150ms',
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms',
        'surface-exit': '0ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
    },
  },
  plugins: [forms],
};

export default config;
