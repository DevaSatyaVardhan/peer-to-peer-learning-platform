import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "landing.html",
        "login.html",
        "register.html",
        "dashboard.html",
        "admin.html",
      ],
    },
  },
});
