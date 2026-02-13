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
          // Granular vendor chunking strategy per PERFORMANCE_OPTIMIZATION.md
          // Only chunk node_modules to avoid circular dependencies in app code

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

          // Recharts - ~200KB bundle, only needed by analytics/dashboards
          // Separate chunk ensures public users never download chart libraries
          // Note: Recharts has React as peer dependency - keep separate from vendor-react
          // to allow lazy loading without circular dependencies
          if (id.includes('node_modules/recharts')) {
            return 'vendor-charts'
          }

          // Lucide icons - tree-shaken but still significant
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }

          // Date utilities - moderate size, used across app
          if (id.includes('node_modules/date-fns')) {
            return 'vendor-date'
          }

          // Small utility libs - clsx, tailwind-merge, dompurify
          if (id.includes('node_modules/clsx') || id.includes('node_modules/dompurify') || id.includes('node_modules/tailwind-merge')) {
            return 'vendor-utils'
          }

          // Toast notifications - loaded globally but small
          if (id.includes('node_modules/react-hot-toast')) {
            return 'vendor-toast'
          }

          // Focus trap - accessibility, only loaded when modals open
          // Note: focus-trap-react has peer dependency on react, may cause circular refs
          // Let Vite handle automatically to avoid circular chunk warnings
          // if (id.includes('node_modules/focus-trap-react')) {
          //   return 'vendor-a11y'
          // }

          // Application code chunking removed to prevent circular dependencies
          // Vite's automatic code-splitting handles this via dynamic imports in routes
        },
      },
    },
  },
})
