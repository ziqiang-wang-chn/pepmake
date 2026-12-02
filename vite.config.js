import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 8080,
    strictPort: true,
    proxy: {
      '^/api/pepadm(?:\\?|$)': process.env.PEPADM_API_ORIGIN || 'http://127.0.0.1:8788',
      // Media lives on the production R2 bucket and is only reachable through
      // the live /r2 route; without this the About/COA photos 404 in dev.
      '/r2': {
        target: process.env.PEPMAKE_R2_ORIGIN || 'https://pepmake.com',
        changeOrigin: true
      }
    }
  },
  build: {
    // Rebuild from a clean dist every time. Old hashed bundles (including the
    // retired multilingual chunks) must never survive into a deployment.
    emptyOutDir: true,
    // Modern-only build target: drops legacy transform / codegen bytes from the
    // bundle. Every browser in pepmake.com's traffic profile supports ES2022.
    target: 'es2022',
    cssMinify: true,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/react-router')) {
            return 'react-router';
          }
          if (id.includes('node_modules/react-helmet')) {
            return 'react-helmet';
          }
        }
      }
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      }
    },
    chunkSizeWarningLimit: 200
  }
})
