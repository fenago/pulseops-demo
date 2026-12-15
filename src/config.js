import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG_FILE_PATH = fileURLToPath(import.meta.url);
const CONFIG_DIR = path.dirname(CONFIG_FILE_PATH);
const ROOT_DIR = path.resolve(CONFIG_DIR, '..');

export const IS_SERVERLESS = Boolean(
  process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME
);

export const PORT = Number(process.env.PORT || 3000);

export function getDbPath() {
  if (process.env.PULSEOPS_DB_PATH) {
    return process.env.PULSEOPS_DB_PATH;
  }
  if (IS_SERVERLESS) {
    return '/tmp/pulseops.db';
  }
  return path.join(ROOT_DIR, 'data', 'pulseops.db');
}

export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

// SLA response/resolution targets in minutes by severity
export const SLA_TARGETS_MINUTES = Object.freeze({
  P1: 60,
  P2: 240,
  P3: 1440,
  P4: 4320,
});

// Enterprise tier SLA multiplier (Platinum gets 25% tighter targets)
export const TIER_MULTIPLIERS = Object.freeze({
  Platinum: 0.75,
  Gold: 1.0,
  Standard: 1.25,
});

export const VALID_SEVERITIES = Object.freeze(['P1', 'P2', 'P3', 'P4']);
export const VALID_STATUSES = Object.freeze([
  'open',
  'investigating',
  'mitigated',
  'resolved',
]);

// Allowed state-machine transitions for incident lifecycle
export const STATUS_TRANSITIONS = Object.freeze({
  open: ['investigating', 'mitigated', 'resolved'],
  investigating: ['open', 'mitigated', 'resolved'],
  mitigated: ['investigating', 'resolved'],
  resolved: ['investigating'], // re-open requires moving to investigating
});
