import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] ?? "out");
const PORT = Number(process.argv[3] ?? 4173);
const RAW_BASE = (process.argv[4] ?? "").trim().replace(/\/+$/, "");
const BASE = RAW_BASE && !RAW_BASE.startsWith("/") ? `/${RAW_BASE}` : RAW_BASE;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);

    if (BASE) {
      if (pathname === BASE) {
        res.writeHead(301, { location: `${BASE}/` });
        res.end();
        return;
      }
      if (!pathname.startsWith(`${BASE}/`)) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      pathname = pathname.slice(BASE.length);
    }

    let file = path.join(ROOT, pathname);
    try {
      let info = await stat(file).catch(() => null);
      if (info?.isDirectory()) {
        file = path.join(file, "index.html");
        info = await stat(file).catch(() => null);
      }
      if (!info) {
        const notFound = await readFile(path.join(ROOT, "404.html")).catch(() => null);
        res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
        res.end(notFound ?? "Not found");
        return;
      }
      const data = await readFile(file);
      res.writeHead(200, {
        "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      });
      res.end(data);
    } catch {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      res.end("Server error");
    }
  })
  .listen(PORT, "127.0.0.1", () => {
    console.log(`Serving ${ROOT} at http://127.0.0.1:${PORT}${BASE}/`);
  });
