import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';

/**
 * Token Design System WACEL
 * Diekstrak langsung 1:1 dari docs/stitch-reference/html/01-ringkasan/code.html
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#1D4ED8',
        'on-primary': '#FFFFFF',
        'primary-container': '#EFF6FF',
        'on-primary-container': '#1E3A8A',
        secondary: '#475569',
        'on-secondary': '#FFFFFF',
        'secondary-container': '#E2E8F0',
        'on-secondary-container': '#1E293B',
        income: '#15803D',
        'on-income': '#FFFFFF',
        'income-container': '#DCFCE7',
        'on-income-container': '#14532D',
        expense: '#C81E1E',
        'on-expense': '#FFFFFF',
        'expense-container': '#FEE2E2',
        'on-expense-container': '#7F1D1D',
        warning: '#B45309',
        'on-warning': '#FFFFFF',
        'warning-container': '#FEF3C7',
        'on-warning-container': '#78350F',
        error: '#C81E1E',
        'on-error': '#FFFFFF',
        'error-container': '#FEE2E2',
        'on-error-container': '#7F1D1D',
        background: '#F5F7FA',
        'on-background': '#0F172A',
        surface: '#F5F7FA',
        'surface-container-lowest': '#FFFFFF',
        'surface-container-low': '#F8FAFC',
        'surface-container': '#F1F5F9',
        'surface-container-high': '#E2E8F0',
        'on-surface': '#0F172A',
        'on-surface-variant': '#475569',
        outline: '#637389',
        'outline-variant': '#E2E8F0',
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
          '36px',
          { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '700' },
        ],
        'display-lg-mobile': [
          '28px',
          { lineHeight: '34px', letterSpacing: '-0.5px', fontWeight: '700' },
        ],
        'headline-lg': [
          '22px',
          { lineHeight: '28px', letterSpacing: '-0.25px', fontWeight: '700' },
        ],
        'headline-md': [
          '18px',
          { lineHeight: '24px', letterSpacing: '-0.15px', fontWeight: '700' },
        ],
        'title-lg': [
          '16px',
          { lineHeight: '22px', letterSpacing: '0px', fontWeight: '600' },
        ],
        'title-md': [
          '15px',
          { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' },
        ],
        'body-lg': [
          '15px',
          { lineHeight: '22px', letterSpacing: '0px', fontWeight: '400' },
        ],
        'body-md': [
          '14px',
          { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' },
        ],
        'label-lg': [
          '14px',
          { lineHeight: '18px', letterSpacing: '0px', fontWeight: '600' },
        ],
        'label-md': [
          '12px',
          { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '600' },
        ],
        'label-sm': [
          '12px',
          { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '600' },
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
