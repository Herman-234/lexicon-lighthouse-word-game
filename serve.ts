// Tiny static server for local playtesting (Node 22, standard library only).
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const types: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };
createServer((req, res) => {
  const path = join(root, req.url === "/" ? "index.html" : decodeURIComponent(req.url!.split("?")[0]));
  if (!existsSync(path) || !path.startsWith(root)) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
  res.end(readFileSync(path));
}).listen(8080, () => console.log("Lexicon Lighthouse at http://localhost:8080"));
