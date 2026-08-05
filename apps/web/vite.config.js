import { defineConfig } from "vite";
import path from "path";
import fs from "fs";

export default defineConfig({
  server: {
    port: 3000,
    host: true,
    fs: {
      allow: ["../.."]
    }
  },
  plugins: [
    {
      name: "serve-root-assets",
      configureServer(server) {
        server.middlewares.use("/assets", (req, res, next) => {
          const filePath = path.join(import.meta.dirname, "../../assets", req.url);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            res.setHeader("Cache-Control", "no-cache");
            fs.createReadStream(filePath).pipe(res);
          } else {
            next();
          }
        });
      },
      closeBundle() {
        const srcAssets = path.resolve(import.meta.dirname, "../../assets");
        const distAssets = path.resolve(import.meta.dirname, "dist/assets");
        const wwwDir = path.resolve(import.meta.dirname, "../../www");
        const distDir = path.resolve(import.meta.dirname, "dist");
        if (fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, distAssets, { recursive: true });
        }
        if (fs.existsSync(distDir)) {
          fs.cpSync(distDir, wwwDir, { recursive: true });
        }
      }
    }
  ],
  optimizeDeps: {
    include: ["firebase/app", "firebase/auth", "firebase/database"]
  },
  resolve: {
    alias: {
      "@okuldovusleri/core": path.resolve(import.meta.dirname, "../../packages/core/src/index.js"),
      "@okuldovusleri/ui/style.css": path.resolve(import.meta.dirname, "../../packages/ui/src/style.css"),
      "@okuldovusleri/ui": path.resolve(import.meta.dirname, "../../packages/ui/src/index.js")
    }
  }
});
