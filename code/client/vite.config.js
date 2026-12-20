import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    manifest: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'state', priority: 20, test: /node_modules[\\/](react-redux|redux|redux-thunk|@reduxjs|reselect|immer|use-sync-external-store)[\\/]/ },
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/ },
            { name: 'charts', test: /node_modules[\\/]recharts[\\/]/ },
            { name: 'excel', test: /node_modules[\\/]xlsx[\\/]/ },
            { name: 'maps', test: /node_modules[\\/]leaflet[\\/]/ },
            { name: 'icons', test: /node_modules[\\/]lucide-react[\\/]/ }
          ]
        }
      }
    }
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})

