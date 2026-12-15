export function listAuditEvents(db, incidentId) {
  return db
    .prepare(`
      SELECT id, incident_id, actor, action, detail, created_at
      FROM audit_events
      WHERE incident_id = ?
      ORDER BY id DESC
    `)
    .all(incidentId);
}

export function appendAuditEvent(db, { incident_id, actor, action, detail, created_at }) {
  const result = db
    .prepare(`
      INSERT INTO audit_events (incident_id, actor, action, detail, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(incident_id, actor, action, detail, created_at);

  return {
    id: Number(result.lastInsertRowid),
    incident_id,
    actor,
    action,
    detail,
    created_at,
  };
}
