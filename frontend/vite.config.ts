/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    process.env.ANALYZE && visualizer({
      filename: 'bundle-stats.html',
      gzipSize: true,
      brotliSize: true,
    }),
  ].filter(Boolean),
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
        pure_funcs: ['console.log', 'console.debug', 'console.info'],
      },
      mangle: {
        safari10: true,
      },
    },
    cssCodeSplit: true,
    chunkSizeWarningLimit: 250,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Only chunk node_modules into vendor chunks
          // Avoid manual chunking of application code to prevent circular dependencies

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
          // D3 internals - heavy, only loaded transitively by recharts for analytics pages
          // Note: recharts itself is left to auto-chunking to avoid circular deps with React
          if (id.includes('node_modules/d3-')) {
            return 'vendor-d3'
          }
          // Lucide icons - tree-shaken but still significant
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }
          // Date utilities
          if (id.includes('node_modules/date-fns')) {
            return 'vendor-date'
          }
          // Small utility libs - clsx, dompurify
          if (id.includes('node_modules/clsx') || id.includes('node_modules/dompurify')) {
            return 'vendor-utils'
          }
          // Toast notifications
          if (id.includes('node_modules/react-hot-toast')) {
            return 'vendor-toast'
          }
          // Note: focus-trap-react left to auto-chunking to avoid circular deps with React
        },
        // Optimize chunk generation
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
})
