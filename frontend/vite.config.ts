import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0', // Listen on all interfaces for Docker
    port: 5173,
    strictPort: true,
    watch: {
      usePolling: true, // Enable polling for Docker volume mounts
    },
    hmr: {
      clientPort: 5173, // HMR port for Docker
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://token-server:3000',
        changeOrigin: true,
      },
    },
  },
});
