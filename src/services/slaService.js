import { SLA_TARGETS_MINUTES, TIER_MULTIPLIERS } from '../config.js';

export function computeSlaTargetMinutes(severity, accountTier = 'Gold') {
  const base = SLA_TARGETS_MINUTES[severity] ?? 1440;
  const multiplier = TIER_MULTIPLIERS[accountTier] ?? 1.0;
  return Math.round(base * multiplier);
}

export function evaluateIncidentSla(incident, nowMs = Date.now()) {
  const targetMinutes = computeSlaTargetMinutes(
    incident.severity,
    incident.account_tier
  );
  const createdMs = Date.parse(incident.created_at);
  const endMs =
    incident.status === 'resolved' && incident.resolved_at
      ? Date.parse(incident.resolved_at)
      : nowMs;

  const elapsedMinutes = Math.max(0, Math.round((endMs - createdMs) / 60_000));
  const remainingMinutes = targetMinutes - elapsedMinutes;
  const slaBreached = remainingMinutes < 0;

  let slaState = 'on_track';
  if (slaBreached) {
    slaState = 'breached';
  } else if (incident.status !== 'resolved' && remainingMinutes <= Math.max(15, Math.round(targetMinutes * 0.25))) {
    slaState = 'at_risk';
  } else if (incident.status === 'resolved') {
    slaState = 'met';
  }

  return {
    ...incident,
    sla_target_minutes: targetMinutes,
    elapsed_minutes: elapsedMinutes,
    remaining_minutes: remainingMinutes,
    sla_breached: slaBreached,
    sla_state: slaState,
  };
}
