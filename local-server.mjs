import { createServer } from "node:http";
import { readFile, access } from "node:fs/promises";
const base = new URL("./dist/", import.meta.url);
await access(new URL("index.html", base)).catch(() => {
  throw Error("Missing dist/index.html. Run npm ci and npm run build first.");
});
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
};
const server = createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url;
  if (
    req.headers.host !== "127.0.0.1:4173" ||
    !["HEAD", "GET"].includes(req.method) ||
    !/^\/(?:index\.html|assets\/[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.(?:css|m?js))$/i.test(
      path,
    )
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(path.slice(1), base));
    res.writeHead(200, {
      "Content-Type":
        mime[path.slice(path.lastIndexOf("."))] + "; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' 'sha256-NRIDJ66RFC7D7m2IOox1FV2q/wpekbZoNNWaDgzE+V0=' 'sha256-eJ87aFJ8cmWbriWOlsb4YMWJkbTu+iPSINbQ8hn4JTs='; worker-src 'self' blob:; connect-src 'self' https: http://127.0.0.1:* http://localhost:* http://[::1]:*; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
});
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? "Port 4173 is in use. Close the other server first."
      : e.message,
  );
  process.exitCode = 1;
});
server.listen(4173, "127.0.0.1", () =>
  console.log(
    "Open http://127.0.0.1:4173/ in your browser. Press Ctrl+C to stop.",
  ),
);
