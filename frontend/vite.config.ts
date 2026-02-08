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
    // Target modern browsers for smaller output
    target: 'es2020',
    // Warn on chunks > 250KB
    chunkSizeWarningLimit: 250,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Granular code splitting for optimal caching and loading
        manualChunks: (id) => {
          // Core React runtime - cached long-term, rarely changes
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react-core'
          }
          // React Router - separate from core for route-only updates
          if (id.includes('node_modules/react-router-dom') || id.includes('node_modules/react-router')) {
            return 'vendor-router'
          }
          // React Query - state management, changes independently
          if (id.includes('node_modules/@tanstack/react-query')) {
            return 'vendor-query'
          }
          // Virtual scrolling - only loaded by catalog/list pages
          if (id.includes('node_modules/@tanstack/react-virtual')) {
            return 'vendor-virtual'
          }
          // Charting library - only admin/analytics pages
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
            return 'vendor-charts'
          }
          // UI notification library
          if (id.includes('node_modules/react-hot-toast')) {
            return 'vendor-toast'
          }
          // Icons - tree-shake but group the used ones
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }
          // Date utilities - used across many pages
          if (id.includes('node_modules/date-fns')) {
            return 'vendor-date'
          }
          // Small utilities - clsx, tailwind-merge
          if (id.includes('node_modules/clsx') || id.includes('node_modules/tailwind-merge')) {
            return 'vendor-utils'
          }
          // DOMPurify - security, used on content pages
          if (id.includes('node_modules/dompurify')) {
            return 'vendor-sanitize'
          }
          // Focus trap - accessibility modals
          if (id.includes('node_modules/focus-trap')) {
            return 'vendor-a11y'
          }
          // Staff-only pages - split into separate chunk group
          if (id.includes('/pages/Staff') || id.includes('/pages/staff/')) {
            return 'pages-staff'
          }
          // Admin-only pages
          if (id.includes('/pages/Admin')) {
            return 'pages-admin'
          }
          // Board governance pages
          if (id.includes('/pages/board/') || id.includes('/pages/Board')) {
            return 'pages-board'
          }
          // Indie author platform pages
          if (id.includes('/pages/Indie')) {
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
          // Accessibility feature module
          if (id.includes('features/accessibility/')) {
            return 'feature-accessibility'
          }
          // Neurodivergent components - can be lazy loaded
          if (id.includes('neurodivergent/')) {
            return 'neurodivergent-components'
          }
        },
      },
    },
  },
})
