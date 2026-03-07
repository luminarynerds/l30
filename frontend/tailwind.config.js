/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // L/30 — High contrast, utility-first palette
        // Light base with one accent color (terra cotta)
        'lsc-cream': '#FAFAF8',           // Warm off-white base
        'lsc-dark': '#111111',             // Near-black text
        'lsc-brown': '#FFFFFF',            // Header bg (white)
        'lsc-orange': '#C44D2B',           // Terra cotta accent
        'lsc-orange-light': '#D4623F',     // Lighter terra cotta
        'lsc-white': '#FFFFFF',            // Card surface
        'lsc-border': '#E2E2DE',           // Warm gray border
        sage: {
          DEFAULT: '#C44D2B',
          50: '#FEF7F5',
          100: '#FDEAE4',
          200: '#F9C9BC',
          300: '#F2A08A',
          400: '#E07254',
          500: '#C44D2B',
          600: '#A53D22',
          700: '#832F1A',
          800: '#622315',
          900: '#411811',
        },
        earth: {
          DEFAULT: '#8A8A85',
          50: '#FAFAF8',
          100: '#F0F0EC',
          200: '#E2E2DE',
          300: '#C8C8C2',
          400: '#A8A8A2',
          500: '#8A8A85',
          600: '#6B6B66',
          700: '#4D4D4A',
          800: '#2E2E2C',
          900: '#111111',
          950: '#080808',
        },
        cream: {
          50: '#FAFAF8',
          100: '#F5F5F0',
          200: '#EBEBDF',
          300: '#DDDDD0',
          400: '#C8C8BA',
          500: '#A8A8A2',
          600: '#8A8A85',
          700: '#6B6B66',
          800: '#4D4D4A',
          900: '#2E2E2C',
        },
        amber: {
          DEFAULT: '#C44D2B',
          50: '#FEF7F5',
          100: '#FDEAE4',
          200: '#F9C9BC',
          300: '#F2A08A',
          400: '#E07254',
          500: '#C44D2B',
          600: '#A53D22',
          700: '#832F1A',
          800: '#622315',
          900: '#411811',
        },
        forest: {
          500: '#2B7A5F',
          600: '#236B52',
          700: '#1C5C45',
          800: '#154D38',
          900: '#0E3E2B',
        },
        education: {
          primary: '#2B7A5F',
          secondary: '#C44D2B',
        },
        kids: {
          DEFAULT: '#E07254',
          light: '#FEF7F5',
          accent: '#F2A08A',
          dark: '#A53D22',
        },
        teen: {
          DEFAULT: '#C44D2B',
          light: '#FEF7F5',
          accent: '#2B7A5F',
          dark: '#832F1A',
        },
        staff: {
          DEFAULT: '#2B7A5F',
          light: '#F0FAF6',
          accent: '#236B52',
          dark: '#1C5C45',
        },
        resources: {
          DEFAULT: '#C44D2B',
          light: '#FEF7F5',
          accent: '#D4623F',
          dark: '#A53D22',
        },
      },
      fontFamily: {
        'sans': ['"Instrument Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        'serif': ['"Instrument Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        'mono': ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        'sm': '2px',
        DEFAULT: '3px',
        'md': '4px',
        'lg': '6px',
        'xl': '8px',
        '2xl': '8px',
        '3xl': '8px',
      },
      boxShadow: {
        'soft-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'soft-md': '0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'soft-lg': '0 4px 8px -2px rgba(0, 0, 0, 0.08)',
        'soft-xl': '0 8px 16px -4px rgba(0, 0, 0, 0.1)',
      },
      keyframes: {
        'slide-up': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-up-half': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '100%': { transform: 'translateY(100)', opacity: '0' },
        },
        'backdrop-fade': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'menu-enter': {
          '0%': { transform: 'translateY(-4px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.98)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'hero-fade-up': {
          '0%': { transform: 'translateY(6px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'scroll-fade-up': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'hero-shimmer': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'slide-up': 'slide-up 0.25s ease-out',
        'slide-up-half': 'slide-up-half 0.25s cubic-bezier(0, 0, 0.2, 1)',
        'slide-down': 'slide-down 0.25s ease-in',
        'backdrop-fade': 'backdrop-fade 0.15s ease-out',
        'menu-enter': 'menu-enter 0.12s ease-out',
        'fade-in': 'fade-in 0.15s ease-out',
        'scale-in': 'scale-in 0.15s ease-out',
        'hero-fade-up-0': 'hero-fade-up 0.4s ease-out 0s',
        'hero-fade-up-1': 'hero-fade-up 0.4s ease-out 0.15s both',
        'hero-fade-up-2': 'hero-fade-up 0.4s ease-out 0.3s both',
        'hero-shimmer': 'hero-shimmer 6s ease-in-out infinite',
        'scroll-fade-up': 'scroll-fade-up 0.5s ease-out both',
      },
    },
  },
  plugins: [
    function ({ addUtilities }) {
      const focusUtilities = {
        '.focus-ring': {
          '&:focus-visible': {
            outline: '2px solid #C44D2B',
            'outline-offset': '2px',
          },
        },
        '.focus-ring-strong': {
          '&:focus-visible': {
            outline: '3px solid #C44D2B',
            'outline-offset': '2px',
          },
        },
        '.focus-ring-inset': {
          '&:focus-visible': {
            outline: '2px solid #C44D2B',
            'outline-offset': '-2px',
          },
        },
        '.focus-ring-dark': {
          '&:focus-visible': {
            outline: '3px solid #C44D2B',
            'outline-offset': '2px',
          },
        },
        // Keep glass classes as no-ops so existing code doesn't break
        '.glass': {},
        '.glass-strong': {},
      }
      addUtilities(focusUtilities)
    },
  ],
}
