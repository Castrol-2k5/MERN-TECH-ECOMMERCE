import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/tests/setup.js',
    include: ['src/tests/**/*.test.{js,jsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      reportsDirectory: './coverage',
      include: [
        'src/utils/geoHelper.js',
        'src/utils/selectedBranch.js',
        'src/store/slices/cartSlice.js',
        'src/store/slices/posCartSlice.js',
        'src/store/slices/compareSlice.js',
        'src/components/common/RoleProtectedRoute.jsx',
      ],
    },
  },
});
