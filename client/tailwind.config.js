/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontSize: {
        xs: ['0.84rem', { lineHeight: '1.2rem' }],
        sm: ['0.95rem', { lineHeight: '1.35rem' }],
        base: ['1.0625rem', { lineHeight: '1.55rem' }],
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif']
      },
      colors: {
        dark: {
          bg: '#0C0E14',
          sidebar: '#11141D',
          card: '#161A26',
          cardHover: '#1C2130',
          border: '#1F2433',
          borderLight: '#2A3144',
          text: '#F1F5F9',
          muted: '#8E9BB0'
        },
        light: {
          bg: '#F8FAFC',
          sidebar: '#FFFFFF',
          card: '#FFFFFF',
          cardHover: '#F8FAFC',
          border: '#E2E8F0',
          borderLight: '#F1F5F9',
          text: '#0F172A',
          muted: '#64748B'
        },
        brand: {
          blue: '#3B82F6',
          indigo: '#6366F1',
          emerald: '#10B981',
          green: '#22C55E',
          purple: '#8B5CF6',
          rose: '#F43F5E',
          pink: '#EC4899',
          amber: '#F59E0B',
          orange: '#F97316',
          cyan: '#06B6D4'
        }
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        card: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
        cardHover: '0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
        dropdown: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        darkCard: '0 1px 3px 0 rgba(0, 0, 0, 0.4)'
      }
    },
  },
  plugins: [],
}
