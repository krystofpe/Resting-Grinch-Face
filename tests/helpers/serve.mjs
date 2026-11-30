// Serves the game over HTTP: index.html and the files under assets/.
// Tests import serve(); `npm run serve` starts it on http://127.0.0.1:8080 for playing in a browser.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ASSETS = path.join(ROOT, 'assets');
const TYPES = { '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

export function serve({ port = 0 } = {}){
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/' || pathname === '/index.html'){
      const html = await readFile(path.join(ROOT, 'index.html'));
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(html);
      return;
    }
    const file = path.join(ROOT, decodeURIComponent(pathname));
    const type = TYPES[path.extname(file)];
    if (pathname.startsWith('/assets/') && file.startsWith(ASSETS + path.sep) && type){
      try {
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
        res.end(body);
        return;
      } catch {}
    }
    res.writeHead(404); res.end('Not found');
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => {
    const actual = server.address().port;
    resolve({
      url: `http://127.0.0.1:${actual}/`,
      close: () => new Promise(done => { server.closeAllConnections(); server.close(done); }),
    });
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
  const { url } = await serve({ port: Number(process.env.PORT) || 8080 });
  console.log(`Resting Grinch Face is running at ${url} (Ctrl+C stops it).`);
}
