import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const backend = "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "build" }, // the folder backend/server.js serves
  server: { proxy: { "/api": backend, "/uploads": backend } },
});
