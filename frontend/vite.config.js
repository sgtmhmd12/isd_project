import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/hr': {
        target: 'http://localhost:5000', 
        changeOrigin: true,
      },
    },
    fs: {
      allow: ['..'],
    },
    
    historyApiFallback: true,
  },
});
