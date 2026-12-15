import assert from 'node:assert/strict';
import test from 'node:test';
import { getDb, resetCachedDb } from '../src/db.js';
import { handleApiRequest } from '../src/router.js';
import netlifyHandler from '../netlify/functions/api.mjs';

function makeTestDb() {
  resetCachedDb();
  return getDb(':memory:');
}

test('GET /api/health and /api/summary return seeded enterprise KPIs', async () => {
  const db = makeTestDb();
  const health = await handleApiRequest({ db, method: 'GET', pathname: '/api/health' });
  assert.equal(health.status, 200);
  assert.equal(JSON.parse(health.body).status, 'ok');

  const summary = await handleApiRequest({ db, method: 'GET', pathname: '/api/summary' });
  assert.equal(summary.status, 200);
  const data = JSON.parse(summary.body);
  assert.equal(data.accounts_count, 5);
  assert.equal(data.total_incidents, 8);
  assert.ok(data.p1_active >= 2);
});

test('POST /api/incidents creates incident in SQLite and appends CREATED audit event', async () => {
  const db = makeTestDb();
  const res = await handleApiRequest({
    db,
    method: 'POST',
    pathname: '/api/incidents',
    body: {
      account_id: 'ACC-101',
      title: 'Archive Journal TLS Handshake Failure',
      summary: 'Outbound journal relay failed TLS 1.3 handshake on secondary node.',
      severity: 'P1',
      channel: 'Email Archive',
      owner: 'Maya Lin',
    },
  });

  assert.equal(res.status, 201);
  const { incident } = JSON.parse(res.body);
  assert.match(incident.id, /^INC-\d+$/);
  assert.equal(incident.status, 'open');
  assert.equal(incident.audit_events.length, 1);
  assert.equal(incident.audit_events[0].action, 'CREATED');
});

test('PATCH /api/incidents/:id enforces status transitions and records audit trail', async () => {
  const db = makeTestDb();
  const okRes = await handleApiRequest({
    db,
    method: 'PATCH',
    pathname: '/api/incidents/INC-2402',
    body: { status: 'investigating', owner: 'Jordan Patel', note: 'Checking IDP NTP drift' },
  });
  assert.equal(okRes.status, 200);
  const updated = JSON.parse(okRes.body).incident;
  assert.equal(updated.status, 'investigating');
  assert.ok(updated.audit_events.some((e) => e.detail.includes('Checking IDP NTP drift')));

  const badRes = await handleApiRequest({
    db,
    method: 'PATCH',
    pathname: '/api/incidents/INC-2404',
    body: { status: 'open' }, // resolved cannot jump straight to open
  });
  assert.equal(badRes.status, 409);
});

test('Netlify Function adapter handles /.netlify/functions/api/summary seamlessly', async () => {
  resetCachedDb();
  process.env.PULSEOPS_DB_PATH = ':memory:';
  const req = new Request('https://pulseops.netlify.app/.netlify/functions/api/summary', {
    method: 'GET',
  });
  const resp = await netlifyHandler(req);
  assert.equal(resp.status, 200);
  const body = await resp.json();
  assert.equal(body.total_incidents, 8);
  delete process.env.PULSEOPS_DB_PATH;
  resetCachedDb();
});
