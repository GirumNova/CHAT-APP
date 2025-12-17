// src/vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  // plugins: [
  //   react({
  //     babel: {
  //       plugins: [react(), tailwindcss()],
  //     },
  //   }),
  // ]
  // 
  plugins: [
    react(),        // ✔ Correct
    tailwindcss(),  // ✔ Correct
  ],
  server: {
    host: '0.0.0.0',   // 🔥 REQUIRED
    port: 5173,
    strictPort: true,                 
  },
})
