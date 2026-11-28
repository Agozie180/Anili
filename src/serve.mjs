import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const port = Number(process.env.PORT ?? 4173);
const root = resolve("dist");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
};

createServer(async (req, res) => {
  const method = req.method;
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
    if (!file.startsWith(root + sep)) {
      res.writeHead(404).end();
      return;
    }

    const { size } = await stat(file);
    const headers = {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Content-Length": size,
    };
    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
      const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start >= size || end < start) {
        res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
        return;
      }
      res.writeHead(206, { ...headers, "Content-Range": "bytes " + start + "-" + end + "/" + size, "Content-Length": end - start + 1 });
      if (method === "HEAD") res.end();
      else createReadStream(file, { start, end }).on("error", () => res.destroy()).pipe(res);
    } else {
      res.writeHead(200, headers);
      if (method === "HEAD") res.end();
      else createReadStream(file).on("error", () => res.destroy()).pipe(res);
    }
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log("Anili is available at http://127.0.0.1:" + port));
