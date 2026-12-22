import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const root = process.cwd();
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const name = decodeURIComponent(url.pathname);
      const file = path.resolve(
        root,
        "." + (name === "/" ? "/index.html" : name),
      );
      if (
        !file.startsWith(root + path.sep) ||
        name.split("/").some((s) => s.startsWith("."))
      ) {
        res.writeHead(403).end();
        return;
      }
      const bytes = await readFile(file);
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html; charset=utf-8",
          ".js": "text/javascript; charset=utf-8",
          ".css": "text/css",
          ".svg": "image/svg+xml",
        }[path.extname(file)] || "application/octet-stream",
      );
      res.end(bytes);
    } catch {
      res.writeHead(404).end("Not found");
    }
  })
  .listen(process.env.PORT || 4180, "0.0.0.0");
