import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// O back office é servido em /admin pelo Caddy; em dev, /api é encaminhado para a API local.
export default defineConfig({
  base: "/admin/",
  plugins: [react()],
  server: {
    port: 5174,
    proxy: { "/api": "http://localhost:3000" },
  },
});
