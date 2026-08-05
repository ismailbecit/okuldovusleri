import { existsSync, rmSync, cpSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "apps/web/dist");
const wwwDir = path.join(rootDir, "www");

if (!existsSync(distDir)) {
  console.error(`[sync-www] apps/web/dist not found. Run "npm run build" first.`);
  process.exit(1);
}

rmSync(wwwDir, { recursive: true, force: true });
cpSync(distDir, wwwDir, { recursive: true });

console.log(`[sync-www] Copied apps/web/dist -> www/`);
