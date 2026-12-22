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
