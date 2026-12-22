import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
await mkdir("vendor", { recursive: true });
await build({
  entryPoints: ["src/supabase-entry.js"],
  outfile: "vendor/supabase.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  legalComments: "eof",
});
