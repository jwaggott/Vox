import "./vendor.js";
import { mkdirSync, cpSync, rmSync, writeFileSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const name of [
  "index.html",
  "style.css",
  "favicon.svg",
  "src",
  "assets",
  "vendor",
  "account-config.json",
])
  cpSync(name, "dist/" + name, { recursive: true });
writeFileSync("dist/.nojekyll", "");
console.log("Built static app in dist/");

// Content-addressed assets prevent a cached module or stylesheet mixing releases.
const { build } = await import("esbuild");
const { readFileSync, renameSync } = await import("node:fs");
const { createHash } = await import("node:crypto");
await build({ entryPoints: ["src/app.js"], bundle: true, format: "esm", outfile: "dist/app.js" });
let html = readFileSync("dist/index.html", "utf8");
for (const [file, reference] of [["app.js", "src/app.js"], ["style.css", "style.css"]]) {
  const digest = createHash("sha256").update(readFileSync("dist/" + file)).digest("hex").slice(0, 12);
  const name = file.replace(/\.(js|css)$/, "." + digest + ".$1");
  renameSync("dist/" + file, "dist/" + name);
  html = html.replace(reference, name);
}
writeFileSync("dist/index.html", html);
