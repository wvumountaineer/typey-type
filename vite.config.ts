import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // For `npm run dev:client`, with `npm run dev` serving the API beside it.
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
