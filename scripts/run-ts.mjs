import path from "node:path";
import { createJiti } from "jiti";

const [scriptPath] = process.argv.slice(2);
if (!scriptPath) {
  console.error("Usage: node scripts/run-ts.mjs <script.ts>");
  process.exit(1);
}

const jiti = createJiti(import.meta.url, { alias: { "@": path.resolve("src") } });
await jiti.import(path.resolve(scriptPath));
