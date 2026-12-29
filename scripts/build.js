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
const { build, transform } = await import("esbuild");
const { execFileSync } = await import("node:child_process");
const { readFileSync, renameSync } = await import("node:fs");
const { createHash } = await import("node:crypto");
const output=await build({ entryPoints: ["src/app.js"], bundle: true, splitting:true, format: "esm", minify: true, outdir: "dist", entryNames:"app", chunkNames:"chunks/[name].[hash]", metafile:true });
let html = readFileSync("dist/index.html", "utf8");
const css=await transform(readFileSync("dist/style.css","utf8"),{loader:"css",minify:true});
writeFileSync("dist/style.css",css.code);
const assets={};
for (const [file, reference] of [["app.js", "src/app.js"], ["style.css", "style.css"]]) {
  const digest = createHash("sha256").update(readFileSync("dist/" + file)).digest("hex").slice(0, 12);
  const name = file.replace(/\.(js|css)$/, "." + digest + ".$1");
  renameSync("dist/" + file, "dist/" + name);
  html = html.replace(reference, name);
  assets[file]={file:name,bytes:readFileSync("dist/"+name).length};
}
for(const file of Object.keys(output.metafile.outputs).filter(file=>file.startsWith("dist/chunks/"))){const relative=file.slice(5);assets[relative]={file:relative,bytes:readFileSync(file).length};}
writeFileSync("dist/index.html", html);

let sourceCommit='unknown',sourceDirty=null;
try { sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();sourceDirty=Boolean(execFileSync('git',['status','--porcelain'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()); } catch {}
writeFileSync('dist/release.json',JSON.stringify({sourceCommit,sourceDirty,assets},null,2)+'\n');
console.log('Published assets:',JSON.stringify(assets));
