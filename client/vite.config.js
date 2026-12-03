import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// کلاینت «همراه مالی» — Vite + Tailwind v4 (طبق پشته‌ی سند PRD)
// در توسعه، /api به سرور لاراول محلی پروکسی می‌شود؛ در بیلد، VITE_API_BASE را تنظیم کنید.
export default defineConfig({
  plugins: [tailwindcss()],
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.API_TARGET || 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
