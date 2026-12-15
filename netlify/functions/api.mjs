import { getDb } from '../../src/db.js';
import { handleApiRequest } from '../../src/router.js';

export default async function handler(request) {
  const url = new URL(request.url);
  const query = Object.fromEntries(url.searchParams.entries());

  let body = null;
  if (request.method === 'POST' || request.method === 'PATCH' || request.method === 'PUT') {
    const raw = await request.text();
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        return new Response(JSON.stringify({ error: 'Invalid JSON request body' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
    }
  }

  const db = getDb();
  const result = await handleApiRequest({
    db,
    method: request.method,
    pathname: url.pathname,
    query,
    body,
  });

  return new Response(result.body, {
    status: result.status,
    headers: result.headers,
  });
}
