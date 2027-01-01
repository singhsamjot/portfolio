// Serves the site under the path it has when published.
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import site from '../content/site.js';

const root = resolve(import.meta.dirname, '..');
const base = new URL(site.url).pathname;
const port = Number(process.env.PORT ?? 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (!pathname.startsWith(base) && (pathname === '/' || `${pathname}/` === base)) {
    res.writeHead(302, { location: base }).end();
    return;
  }
  const path = normalize(decodeURIComponent(pathname.replace(base, '/')));
  let file = join(root, path.endsWith('/') ? `${path}index.html` : path);
  try {
    if (!pathname.startsWith(base) || path.includes('/.')) throw new Error('outside the site');
    const info = await stat(file);
    if (info.isDirectory()) {
      res.writeHead(302, { location: `${pathname}/` }).end();
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch {
    res.writeHead(404, { 'content-type': types['.html'] }).end(await readFile(join(root, '404.html')));
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
