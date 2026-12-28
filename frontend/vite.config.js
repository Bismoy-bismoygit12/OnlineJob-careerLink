import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const backend = "http://localhost:3000";

// While developing, any address under /admin opens the admin page, as backend/server.js does.
const adminPages = {
  name: "admin-pages",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (/^\/admin(\/[^.]*)?(\?.*)?$/.test(req.url)) req.url = "/admin/index.html";
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), adminPages],
  build: {
    outDir: "build", // the folder backend/server.js serves
    rolldownOptions: { input: { site: "index.html", admin: "admin/index.html" } },
  },
  server: { proxy: { "/api": backend, "/uploads": backend } },
});
