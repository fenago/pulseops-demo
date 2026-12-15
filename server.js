import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { URL } from 'node:url';
import { PORT, PUBLIC_DIR } from './src/config.js';
import { getDb } from './src/db.js';
import { handleApiRequest } from './src/router.js';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.resolve(PUBLIC_DIR, `.${safePath}`);
  if (!resolved.startsWith(PUBLIC_DIR) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    const fallback = path.join(PUBLIC_DIR, 'index.html');
    const html = fs.readFileSync(fallback);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { 'content-type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(resolved).pipe(res);
}

export function createServer(db = getDb()) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname.startsWith('/api')) {
      let body = null;
      if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT') {
        try {
          body = await readJsonBody(req);
        } catch (err) {
          res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: err.message }));
          return;
        }
      }

      const query = Object.fromEntries(url.searchParams.entries());
      const response = await handleApiRequest({
        db,
        method: req.method,
        pathname: url.pathname,
        query,
        body,
      });

      res.writeHead(response.status, response.headers);
      res.end(response.body);
      return;
    }

    serveStatic(res, url.pathname);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = getDb();
  const server = createServer(db);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`PulseOps running at http://localhost:${PORT} (SQLite ready)`);
  });
}
