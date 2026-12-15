import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { getDbPath } from './config.js';

let cachedDb = null;
let cachedPath = null;

export function getDb(customPath = null) {
  const dbPath = customPath || getDbPath();
  if (cachedDb && cachedPath === dbPath) {
    return cachedDb;
  }

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedIfEmpty(db);

  cachedDb = db;
  cachedPath = dbPath;
  return db;
}

export function resetCachedDb() {
  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      // ignore close errors during test teardown
    }
  }
  cachedDb = null;
  cachedPath = null;
}

export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      industry TEXT NOT NULL,
      tier TEXT NOT NULL CHECK (tier IN ('Platinum', 'Gold', 'Standard')),
      region TEXT NOT NULL,
      tam_owner TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('P1', 'P2', 'P3', 'P4')),
      status TEXT NOT NULL CHECK (status IN ('open', 'investigating', 'mitigated', 'resolved')),
      channel TEXT NOT NULL,
      owner TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      resolved_at TEXT,
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      incident_id TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_incidents_account ON incidents(account_id);
    CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
    CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
    CREATE INDEX IF NOT EXISTS idx_audit_incident ON audit_events(incident_id);
  `);
}

function isoMinutesAgo(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

export function seedIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM accounts').get();
  if (row && row.count > 0) return;

  const insertAccount = db.prepare(`
    INSERT INTO accounts (id, name, industry, tier, region, tam_owner)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const accounts = [
    ['ACC-101', 'Meridian Capital Bank', 'Financial Services', 'Platinum', 'NA-East', 'Elena Rostova'],
    ['ACC-102', 'Northstar Health Systems', 'Healthcare', 'Platinum', 'NA-West', 'Marcus Vance'],
    ['ACC-103', 'Alder & Finch Legal LLP', 'Legal & Compliance', 'Gold', 'EU-London', 'Priya Nair'],
    ['ACC-104', 'Kestrel Energy Grid', 'Energy & Utilities', 'Gold', 'NA-Central', 'Devon Brooks'],
    ['ACC-105', 'BluePeak Retail Group', 'Retail', 'Standard', 'APAC-SG', 'Kenji Sato'],
  ];

  for (const a of accounts) insertAccount.run(...a);

  const insertIncident = db.prepare(`
    INSERT INTO incidents (
      id, account_id, title, summary, severity, status, channel, owner, created_at, updated_at, resolved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const incidents = [
    [
      'INC-2401',
      'ACC-101',
      'EU Archive Ingestion Latency Spike',
      'Ingestion pipeline for SMTP journal connectors exceeded 45s p99 latency during London market open.',
      'P1',
      'investigating',
      'Email Archive',
      'Maya Lin',
      isoMinutesAgo(72),
      isoMinutesAgo(14),
      null,
    ],
    [
      'INC-2402',
      'ACC-102',
      'SSO SAML Assertion Clock Skew on Portal Login',
      'Intermittent 401 errors for federated compliance reviewers authenticating from West Coast IDP cluster.',
      'P1',
      'open',
      'Identity & Access',
      'Jordan Patel',
      isoMinutesAgo(28),
      isoMinutesAgo(10),
      null,
    ],
    [
      'INC-2403',
      'ACC-103',
      'Legal Hold Export ZIP Missing Attachment Manifest',
      'Bulk eDiscovery export completed with all payloads present, but index.csv omitted nested PDF attachments.',
      'P2',
      'mitigated',
      'eDiscovery Export',
      'Samira Al-Mansoor',
      isoMinutesAgo(190),
      isoMinutesAgo(35),
      null,
    ],
    [
      'INC-2404',
      'ACC-101',
      'Voice Transcript Webhook Retry Storm',
      'Downstream webhook returned 503 for 9 minutes; exponential backoff cap prevented clean drain.',
      'P2',
      'resolved',
      'Voice Capture',
      'Maya Lin',
      isoMinutesAgo(410),
      isoMinutesAgo(290),
      isoMinutesAgo(290),
    ],
    [
      'INC-2405',
      'ACC-104',
      'Retention Policy Dry-Run Report Timeout',
      'Scheduled dry-run audit for 7-year energy trading retention rule timed out at 120s gateway limit.',
      'P3',
      'investigating',
      'Retention Engine',
      'Carlos Mendez',
      isoMinutesAgo(320),
      isoMinutesAgo(95),
      null,
    ],
    [
      'INC-2406',
      'ACC-105',
      'Chat Connector Emoji Normalization Warning',
      'Non-fatal parser warning logged when archiving multi-byte Slack reactions from APAC tenant.',
      'P4',
      'open',
      'Chat Capture',
      'Unassigned',
      isoMinutesAgo(600),
      isoMinutesAgo(600),
      null,
    ],
    [
      'INC-2407',
      'ACC-102',
      'Audit Log CSV Export Date Formatting Drift',
      'Exported audit timestamps rendered local offset instead of strict UTC ISO-8601 format.',
      'P2',
      'open',
      'Compliance Audit',
      'Jordan Patel',
      isoMinutesAgo(265),
      isoMinutesAgo(45),
      null,
    ],
    [
      'INC-2408',
      'ACC-103',
      'Search Highlighting Fails on Quoted Plus-Prefixed Phones',
      'Searching +44 numbers in full-text archive view skipped highlight span on international E.164 tokens.',
      'P3',
      'resolved',
      'Search API',
      'Samira Al-Mansoor',
      isoMinutesAgo(980),
      isoMinutesAgo(520),
      isoMinutesAgo(520),
    ],
  ];

  for (const inc of incidents) insertIncident.run(...inc);

  const insertAudit = db.prepare(`
    INSERT INTO audit_events (incident_id, actor, action, detail, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const audits = [
    ['INC-2401', 'PagerDuty Bot', 'CREATED', 'P1 incident auto-opened from EU-London ingestion monitor.', isoMinutesAgo(72)],
    ['INC-2401', 'Maya Lin', 'STATUS_CHANGE', 'Moved open -> investigating; scaling worker pool from 6 to 12.', isoMinutesAgo(50)],
    ['INC-2401', 'Elena Rostova', 'ESCALATION_NOTE', 'Executive TAM update sent to Meridian Capital Bank.', isoMinutesAgo(14)],
    ['INC-2402', 'Northstar NOC', 'CREATED', 'Reported intermittent SAML clock skew across 3 login nodes.', isoMinutesAgo(28)],
    ['INC-2403', 'Samira Al-Mansoor', 'STATUS_CHANGE', 'Hotfix flag enabled; manifest regenerator running for ACC-103.', isoMinutesAgo(35)],
    ['INC-2404', 'Maya Lin', 'RESOLVED', 'Webhook drain complete and verified zero message loss.', isoMinutesAgo(290)],
    ['INC-2407', 'Compliance Monitor', 'CREATED', 'Detected non-UTC timestamp in nightly HIPAA export check.', isoMinutesAgo(265)],
    ['INC-2408', 'Samira Al-Mansoor', 'RESOLVED', 'Escaped E.164 tokens safely before highlight pass.', isoMinutesAgo(520)],
  ];

  for (const ev of audits) insertAudit.run(...ev);
}
