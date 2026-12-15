import assert from 'node:assert/strict';
import test from 'node:test';
import { computeSlaTargetMinutes, evaluateIncidentSla } from '../src/services/slaService.js';

test('Platinum accounts get 25% tighter SLA targets than Gold', () => {
  assert.equal(computeSlaTargetMinutes('P1', 'Gold'), 60);
  assert.equal(computeSlaTargetMinutes('P1', 'Platinum'), 45);
  assert.equal(computeSlaTargetMinutes('P2', 'Standard'), 300);
});

test('Active P1 Platinum incident older than 45 minutes is marked breached', () => {
  const now = Date.parse('2026-12-15T12:00:00.000Z');
  const created = Date.parse('2026-12-15T11:00:00.000Z');
  const evaluated = evaluateIncidentSla(
    {
      id: 'INC-9001',
      severity: 'P1',
      account_tier: 'Platinum',
      status: 'investigating',
      created_at: new Date(created).toISOString(),
      resolved_at: null,
    },
    now
  );

  assert.equal(evaluated.sla_target_minutes, 45);
  assert.equal(evaluated.elapsed_minutes, 60);
  assert.equal(evaluated.remaining_minutes, -15);
  assert.equal(evaluated.sla_breached, true);
  assert.equal(evaluated.sla_state, 'breached');
});

test('Resolved incident freezes SLA clock at resolved_at instead of current time', () => {
  const now = Date.parse('2026-12-15T20:00:00.000Z');
  const evaluated = evaluateIncidentSla(
    {
      id: 'INC-9002',
      severity: 'P1',
      account_tier: 'Platinum',
      status: 'resolved',
      created_at: '2026-12-15T11:00:00.000Z',
      resolved_at: '2026-12-15T11:30:00.000Z',
    },
    now
  );

  assert.equal(evaluated.elapsed_minutes, 30);
  assert.equal(evaluated.sla_breached, false);
  assert.equal(evaluated.sla_state, 'met');
});
