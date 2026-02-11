import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        passes: 2,
      },
    },
    cssCodeSplit: true,
    chunkSizeWarningLimit: 250,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // React core - cached long-term, rarely changes
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react'
          }
          // Router - separate from React core for independent caching
          if (id.includes('node_modules/react-router-dom') || id.includes('node_modules/react-router/') || id.includes('node_modules/@remix-run/')) {
            return 'vendor-router'
          }
          // React Query - state management, updates more frequently
          if (id.includes('node_modules/@tanstack/react-query')) {
            return 'vendor-query'
          }
          // Virtual list - only loaded by catalog/list pages
          if (id.includes('node_modules/@tanstack/react-virtual')) {
            return 'vendor-virtual'
          }
          // Recharts - heavy charting lib, only needed by analytics/dashboard pages
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-') || id.includes('node_modules/victory-')) {
            return 'vendor-charts'
          }
          // Lucide icons - tree-shaken but still significant
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }
          // Date utilities
          if (id.includes('node_modules/date-fns')) {
            return 'vendor-date'
          }
          // Small utility libs - clsx, tailwind-merge, dompurify
          if (id.includes('node_modules/clsx') || id.includes('node_modules/tailwind-merge') || id.includes('node_modules/dompurify')) {
            return 'vendor-utils'
          }
          // Toast notifications
          if (id.includes('node_modules/react-hot-toast')) {
            return 'vendor-toast'
          }
          // Focus trap removed from manual chunking - let Vite handle dependency order
          // to prevent "Cannot set properties of undefined (setting 'Children')" error

          // Staff/admin route group - split from public pages
          if (id.includes('/pages/Staff') || id.includes('/pages/Admin') || id.includes('/pages/staff/') || id.includes('/components/staff/') || id.includes('/components/admin/')) {
            return 'pages-staff'
          }
          // Board pages - rarely accessed
          if (id.includes('/pages/board/') || id.includes('/components/board/')) {
            return 'pages-board'
          }
          // Indie author pages
          if (id.includes('/pages/Indie') || id.includes('/components/indie/')) {
            return 'pages-indie'
          }
          // Learning/course pages
          if (id.includes('/pages/Learn') || id.includes('/pages/Course') || id.includes('/pages/Lesson') || id.includes('/pages/labs/')) {
            return 'pages-learn'
          }
          // Heavy hooks - split into separate chunk for lazy loading
          if (id.includes('useNeurodivergentUX') || id.includes('useServiceWorker') || id.includes('useReconnectingWebSocket')) {
            return 'heavy-hooks'
          }
          // Neurodivergent components - can be lazy loaded
          if (id.includes('neurodivergent/')) {
            return 'neurodivergent-components'
          }
          // Accessibility feature module
          if (id.includes('features/accessibility/')) {
            return 'feature-accessibility'
          }
          // i18n translations
          if (id.includes('/i18n/') && id.includes('translations')) {
            return 'i18n'
          }
        },
      },
    },
  },
})
