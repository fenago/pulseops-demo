import { listAccounts } from './repositories/accountRepo.js';
import {
  createIncident,
  getDashboardSummary,
  getIncidentDetail,
  getIncidentsList,
  HttpError,
  updateIncident,
} from './services/incidentService.js';

function json(status, body) {
  return {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

export function normalizeApiPath(rawPathname) {
  let pathname = rawPathname || '/';
  if (pathname.startsWith('/.netlify/functions/api')) {
    pathname = pathname.slice('/.netlify/functions/api'.length) || '/';
  } else if (pathname.startsWith('/api')) {
    pathname = pathname.slice('/api'.length) || '/';
  }
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  return pathname;
}

export async function handleApiRequest({ db, method, pathname, query = {}, body = null }) {
  const path = normalizeApiPath(pathname);

  try {
    if (method === 'GET' && path === '/health') {
      return json(200, {
        status: 'ok',
        service: 'pulseops-demo',
        runtime: process.env.NETLIFY ? 'netlify-functions' : 'node-local',
        timestamp: new Date().toISOString(),
      });
    }

    if (method === 'GET' && path === '/summary') {
      return json(200, getDashboardSummary(db));
    }

    if (method === 'GET' && path === '/accounts') {
      return json(200, { accounts: listAccounts(db) });
    }

    if (method === 'GET' && path === '/incidents') {
      const incidents = getIncidentsList(db, {
        status: query.status,
        severity: query.severity,
        account_id: query.account_id,
        sla: query.sla,
        q: query.q,
      });
      return json(200, { incidents, count: incidents.length });
    }

    if (method === 'POST' && path === '/incidents') {
      const created = createIncident(db, body || {});
      return json(201, { incident: created });
    }

    const detailMatch = /^\/incidents\/([A-Za-z0-9-]+)$/.exec(path);
    if (detailMatch) {
      const id = detailMatch[1];
      if (method === 'GET') {
        return json(200, { incident: getIncidentDetail(db, id) });
      }
      if (method === 'PATCH') {
        const updated = updateIncident(db, id, body || {});
        return json(200, { incident: updated });
      }
    }

    return json(404, { error: `Route ${method} /api${path} not found` });
  } catch (err) {
    if (err instanceof HttpError) {
      return json(err.status, { error: err.message });
    }
    console.error('[PulseOps API Error]', err);
    return json(500, { error: 'Internal server error' });
  }
}
