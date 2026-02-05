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
    // Optimize chunk size thresholds for better code splitting
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor chunk for React and related packages
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router-dom')) {
            return 'vendor-react'
          }
          // UI and state management libraries
          if (id.includes('node_modules/@tanstack/react-query') || id.includes('node_modules/react-hot-toast')) {
            return 'vendor-ui'
          }
          // Date and utility libraries
          if (id.includes('node_modules/date-fns') || id.includes('node_modules/clsx') || id.includes('node_modules/tailwind-merge')) {
            return 'vendor-utils'
          }
          // Heavy hooks - split into separate chunk for lazy loading
          if (id.includes('useNeurodivergentUX') || id.includes('useServiceWorker') || id.includes('useReconnectingWebSocket')) {
            return 'heavy-hooks'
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
