/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // L/30 — Nordic Cultural Institution palette
        // Deep plum base with dusty rose accent
        'lsc-cream': 'rgb(240 236 240 / <alpha-value>)',   // Warm white (light mode base / dark text)
        'lsc-dark': 'rgb(30 26 36 / <alpha-value>)',     // Deep plum (dark base)
        'lsc-brown': 'rgb(42 37 48 / <alpha-value>)',    // Surface plum
        'lsc-orange': 'rgb(var(--accent-orange-rgb) / <alpha-value>)',       // Theme-aware rose accent (WCAG AA)
        'lsc-orange-light': 'rgb(var(--accent-orange-light-rgb) / <alpha-value>)', // Theme-aware lighter rose (WCAG AA)
        'lsc-white': 'var(--card-white)',     // Card surface (theme-aware)
        'lsc-border': 'var(--border-light)', // Subtle border (theme-aware)
        'lsc-header': 'rgb(30 26 36 / <alpha-value>)',       // Deep plum heading text (#1E1A24)
        'lsc-blue': '#4A6E66',                             // Sage-teal (links, icons)
        'lsc-blue-light': '#7BA098',                       // Lighter sage for dark mode
        'lsc-green': '#7BA098',                            // Sage green (success states, buttons)
        'lsc-gold': '#B8860B',                             // Dark goldenrod (staff message board)
        'lsc-primary': 'rgb(var(--accent-orange-rgb) / <alpha-value>)', // Theme-aware primary action
        'lsc-accent': 'rgb(var(--accent-orange-rgb) / <alpha-value>)',  // Theme-aware accent
        'lsc-orange-dark': '#783E3E',                      // Darker rose (hover states)
        'lsc-orange300': '#D49898',                        // Light rose (dark mode hover text)
        'lsc-orange800': '#783E3E',                        // Deep rose (hover/dark variants)
        'lsc-600': '#904E4E',                              // Mid-dark rose
        'lsc-cream0': 'rgb(240 236 240 / 0)',              // Transparent cream (ring-lsc-cream0)
        'lsc-foundation-green': '#7BA098',  // Muted sage
        // Platform-neutral aliases (new code should use these)
        'brand-cream': 'rgb(240 236 240 / <alpha-value>)',
        'brand-dark': 'rgb(30 26 36 / <alpha-value>)',
        'brand-surface': 'rgb(42 37 48 / <alpha-value>)',
        'brand-accent': 'rgb(var(--accent-orange-rgb) / <alpha-value>)',
        'brand-accent-light': 'rgb(var(--accent-orange-light-rgb) / <alpha-value>)',
        'brand-white': 'var(--card-white)',
        'brand-border': 'var(--border-light)',
        'brand-green': '#7BA098',
        brand: {
          DEFAULT: 'rgb(var(--accent-orange-rgb) / <alpha-value>)',
          50: '#FAF3F3',
          200: '#E6C8C8',
          300: '#D49898',
          400: '#C88080',
          500: 'rgb(var(--accent-orange-rgb) / <alpha-value>)',
          600: '#904E4E',
          700: '#783E3E',
          800: '#602E2E',
          900: '#482020',
        },
        library: {
          50: '#FAF3F3',
          100: '#F2E0E0',
          200: '#E6C8C8',
          300: '#D49898',
          400: '#C88080',
          500: '#B07070',
          600: '#904E4E',
          700: '#783E3E',
          800: '#602E2E',
          900: '#482020',
        },
        sage: {
          DEFAULT: '#C88080',
          50: '#FAF3F3',
          100: '#F2E0E0',
          200: '#E6C8C8',
          300: '#D49898',
          400: '#C88080',
          500: '#B07070',
          600: '#904E4E',
          700: '#783E3E',
          800: '#602E2E',
          900: '#482020',
        },
        earth: {
          DEFAULT: '#8A8690',
          50: '#F0ECF0',
          100: '#E0DCE4',
          200: '#C0BCC8',
          300: '#B8B4BC',
          400: '#9E9AA6',
          500: '#6E6A76',
          600: '#54505C',
          700: '#3A3540',
          800: '#2A2530',
          900: '#1E1A24',
          950: '#14111A',
        },
        cream: {
          50: '#FAF8FA',
          100: '#F0ECF0',
          200: '#E0DCE4',
          300: '#C8C4CE',
          400: '#A8A4B0',
          500: '#8A8690',
          600: '#6E6A76',
          700: '#54505C',
          800: '#3A3540',
          900: '#2A2530',
        },
        amber: {
          DEFAULT: '#C88080',
          50: '#FAF3F3',
          100: '#F2E0E0',
          200: '#E6C8C8',
          300: '#D49898',
          400: '#C88080',
          500: '#B07070',
          600: '#904E4E',
          700: '#783E3E',
          800: '#602E2E',
          900: '#482020',
        },
        forest: {
          500: '#7BA098',
          600: '#6B9088',
          700: '#5B8078',
          800: '#4B7068',
          900: '#3B6058',
        },
        education: {
          primary: '#7BA098',
          secondary: '#C88080',
        },
        kids: {
          DEFAULT: '#D49898',
          light: '#FAF3F3',
          accent: '#C88080',
          dark: '#904E4E',
        },
        teen: {
          DEFAULT: '#C88080',
          light: '#FAF3F3',
          accent: '#7BA098',
          dark: '#783E3E',
        },
        staff: {
          DEFAULT: '#7BA098',
          light: '#F0FAF6',
          accent: '#6B9088',
          dark: '#5B8078',
        },
        resources: {
          DEFAULT: '#C88080',
          light: '#FAF3F3',
          accent: '#D49898',
          dark: '#904E4E',
        },
      },
      fontFamily: {
        'sans': ['"Instrument Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        'serif': ['"DM Serif Display"', 'Georgia', 'serif'],
        'mono': ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        'sm': '4px',
        DEFAULT: '6px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '20px',
        '3xl': '24px',
      },
      boxShadow: {
        'soft-sm': '0 1px 3px 0 rgba(0, 0, 0, 0.12)',
        'soft-md': '0 2px 6px -1px rgba(0, 0, 0, 0.16)',
        'soft-lg': '0 4px 12px -2px rgba(0, 0, 0, 0.2)',
        'soft-xl': '0 8px 24px -4px rgba(0, 0, 0, 0.24)',
        'glow-rose': '0 0 20px rgba(200, 128, 128, 0.15)',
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
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'scroll-fade-up': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'hero-shimmer': {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.7 },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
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
        'hero-fade-up-0': 'hero-fade-up 0.6s ease-out 0s both',
        'hero-fade-up-1': 'hero-fade-up 0.6s ease-out 0.2s both',
        'hero-fade-up-2': 'hero-fade-up 0.6s ease-out 0.4s both',
        'hero-fade-up-3': 'hero-fade-up 0.6s ease-out 0.6s both',
        'hero-shimmer': 'hero-shimmer 4s ease-in-out infinite',
        'scroll-fade-up': 'scroll-fade-up 0.5s ease-out both',
        'float': 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [
    function ({ addUtilities }) {
      const focusUtilities = {
        '.focus-ring': {
          '&:focus-visible': {
            outline: '2px solid var(--focus-ring-color, #C88080)',
            'outline-offset': '2px',
          },
        },
        '.focus-ring-strong': {
          '&:focus-visible': {
            outline: '3px solid var(--focus-ring-color, #C88080)',
            'outline-offset': '2px',
          },
        },
        '.focus-ring-inset': {
          '&:focus-visible': {
            outline: '2px solid var(--focus-ring-color, #C88080)',
            'outline-offset': '-2px',
          },
        },
        '.focus-ring-dark': {
          '&:focus-visible': {
            outline: '3px solid var(--focus-ring-color, #C88080)',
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
