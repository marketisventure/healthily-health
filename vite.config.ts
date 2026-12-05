import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The main bundle is ~145 kB gzipped (mostly the Supabase client); charts load separately.
  build: { chunkSizeWarningLimit: 600 },
});
