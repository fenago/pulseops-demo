import {
  STATUS_TRANSITIONS,
  VALID_SEVERITIES,
  VALID_STATUSES,
} from '../config.js';
import { findAccountById, listAccounts } from '../repositories/accountRepo.js';
import { appendAuditEvent, listAuditEvents } from '../repositories/auditRepo.js';
import {
  createIncidentRow,
  findIncidentById,
  generateNextIncidentId,
  listIncidents,
  updateIncidentRow,
} from '../repositories/incidentRepo.js';
import { evaluateIncidentSla } from './slaService.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function getDashboardSummary(db, nowMs = Date.now()) {
  const all = listIncidents(db, {}).map((row) => evaluateIncidentSla(row, nowMs));
  const accounts = listAccounts(db);

  const active = all.filter((i) => i.status !== 'resolved');
  const breachedActive = active.filter((i) => i.sla_breached);
  const atRiskActive = active.filter((i) => i.sla_state === 'at_risk');
  const p1Active = active.filter((i) => i.severity === 'P1');
  const resolved = all.filter((i) => i.status === 'resolved');
  const resolvedMet = resolved.filter((i) => !i.sla_breached);

  return {
    total_incidents: all.length,
    active_incidents: active.length,
    p1_active: p1Active.length,
    sla_breached_active: breachedActive.length,
    sla_at_risk_active: atRiskActive.length,
    resolved_count: resolved.length,
    sla_compliance_pct:
      resolved.length === 0
        ? 100
        : Math.round((resolvedMet.length / resolved.length) * 100),
    accounts_count: accounts.length,
  };
}

export function getIncidentsList(db, filters = {}, nowMs = Date.now()) {
  let rows = listIncidents(db, filters).map((row) =>
    evaluateIncidentSla(row, nowMs)
  );
  if (filters.sla === 'breached') {
    rows = rows.filter((r) => r.sla_breached);
  } else if (filters.sla === 'at_risk') {
    rows = rows.filter((r) => r.sla_state === 'at_risk');
  }
  return rows;
}

export function getIncidentDetail(db, id, nowMs = Date.now()) {
  const row = findIncidentById(db, id);
  if (!row) {
    throw new HttpError(404, `Incident ${id} not found`);
  }
  return {
    ...evaluateIncidentSla(row, nowMs),
    audit_events: listAuditEvents(db, id),
  };
}

export function createIncident(db, payload, nowIso = new Date().toISOString()) {
  const accountId = String(payload.account_id || '').trim();
  const title = String(payload.title || '').trim();
  const summary = String(payload.summary || '').trim();
  const severity = String(payload.severity || 'P3').trim().toUpperCase();
  const channel = String(payload.channel || 'General Platform').trim();
  const owner = String(payload.owner || 'Unassigned').trim();
  const actor = String(payload.actor || owner || 'System Operator').trim();

  if (!accountId || !findAccountById(db, accountId)) {
    throw new HttpError(400, `Valid account_id is required (got '${accountId}')`);
  }
  if (title.length < 4) {
    throw new HttpError(400, 'title must be at least 4 characters');
  }
  if (summary.length < 6) {
    throw new HttpError(400, 'summary must be at least 6 characters');
  }
  if (!VALID_SEVERITIES.includes(severity)) {
    throw new HttpError(400, `severity must be one of: ${VALID_SEVERITIES.join(', ')}`);
  }

  const id = generateNextIncidentId(db);
  const created = createIncidentRow(db, {
    id,
    account_id: accountId,
    title,
    summary,
    severity,
    status: 'open',
    channel,
    owner,
    created_at: nowIso,
    updated_at: nowIso,
    resolved_at: null,
  });

  appendAuditEvent(db, {
    incident_id: id,
    actor,
    action: 'CREATED',
    detail: `Opened ${severity} incident on ${channel} assigned to ${owner}.`,
    created_at: nowIso,
  });

  return getIncidentDetail(db, id, Date.parse(nowIso));
}

export function updateIncident(db, id, payload, nowIso = new Date().toISOString()) {
  const existing = findIncidentById(db, id);
  if (!existing) {
    throw new HttpError(404, `Incident ${id} not found`);
  }

  const nextStatus = payload.status ? String(payload.status).trim() : existing.status;
  const nextSeverity = payload.severity
    ? String(payload.severity).trim().toUpperCase()
    : existing.severity;
  const nextOwner =
    payload.owner !== undefined ? String(payload.owner).trim() || 'Unassigned' : existing.owner;
  const actor = String(payload.actor || nextOwner || 'Operator').trim();
  const note = payload.note ? String(payload.note).trim() : '';

  if (!VALID_STATUSES.includes(nextStatus)) {
    throw new HttpError(400, `Invalid status '${nextStatus}'`);
  }
  if (!VALID_SEVERITIES.includes(nextSeverity)) {
    throw new HttpError(400, `Invalid severity '${nextSeverity}'`);
  }

  if (nextStatus !== existing.status) {
    const allowed = STATUS_TRANSITIONS[existing.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new HttpError(
        409,
        `Cannot transition incident ${id} from '${existing.status}' to '${nextStatus}'`
      );
    }
  }

  let resolvedAt = existing.resolved_at;
  if (nextStatus === 'resolved' && existing.status !== 'resolved') {
    resolvedAt = nowIso;
  } else if (nextStatus !== 'resolved') {
    resolvedAt = null;
  }

  updateIncidentRow(db, id, {
    status: nextStatus,
    severity: nextSeverity,
    owner: nextOwner,
    updated_at: nowIso,
    resolved_at: resolvedAt,
  });

  const changes = [];
  if (nextStatus !== existing.status) changes.push(`status ${existing.status} -> ${nextStatus}`);
  if (nextSeverity !== existing.severity) changes.push(`severity ${existing.severity} -> ${nextSeverity}`);
  if (nextOwner !== existing.owner) changes.push(`owner ${existing.owner} -> ${nextOwner}`);
  if (note) changes.push(`note: ${note}`);

  if (changes.length > 0) {
    appendAuditEvent(db, {
      incident_id: id,
      actor,
      action: nextStatus === 'resolved' ? 'RESOLVED' : 'UPDATED',
      detail: changes.join('; '),
      created_at: nowIso,
    });
  }

  return getIncidentDetail(db, id, Date.parse(nowIso));
}
