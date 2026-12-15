export function listIncidents(db, filters = {}) {
  const where = [];
  const params = [];

  if (filters.status && filters.status !== 'all') {
    where.push('i.status = ?');
    params.push(filters.status);
  }
  if (filters.severity && filters.severity !== 'all') {
    where.push('i.severity = ?');
    params.push(filters.severity);
  }
  if (filters.account_id && filters.account_id !== 'all') {
    where.push('i.account_id = ?');
    params.push(filters.account_id);
  }
  if (filters.q && filters.q.trim() !== '') {
    const term = `%${filters.q.trim().toLowerCase()}%`;
    where.push(`(
      LOWER(i.id) LIKE ? OR
      LOWER(i.title) LIKE ? OR
      LOWER(i.summary) LIKE ? OR
      LOWER(i.channel) LIKE ? OR
      LOWER(i.owner) LIKE ? OR
      LOWER(a.name) LIKE ?
    )`);
    params.push(term, term, term, term, term, term);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `
    SELECT
      i.*,
      a.name AS account_name,
      a.tier AS account_tier,
      a.industry AS account_industry,
      a.region AS account_region
    FROM incidents i
    JOIN accounts a ON a.id = i.account_id
    ${whereClause}
    ORDER BY
      CASE i.status WHEN 'resolved' THEN 2 ELSE 1 END ASC,
      CASE i.severity WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 WHEN 'P3' THEN 3 ELSE 4 END ASC,
      i.created_at DESC
  `;

  return db.prepare(sql).all(...params);
}

export function findIncidentById(db, id) {
  return (
    db
      .prepare(`
        SELECT
          i.*,
          a.name AS account_name,
          a.tier AS account_tier,
          a.industry AS account_industry,
          a.region AS account_region
        FROM incidents i
        JOIN accounts a ON a.id = i.account_id
        WHERE i.id = ?
      `)
      .get(id) || null
  );
}

export function generateNextIncidentId(db) {
  const rows = db.prepare('SELECT id FROM incidents').all();
  let maxNum = 2400;
  for (const r of rows) {
    const m = /^INC-(\d+)$/.exec(r.id);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `INC-${maxNum + 1}`;
}

export function createIncidentRow(db, row) {
  db.prepare(`
    INSERT INTO incidents (
      id, account_id, title, summary, severity, status, channel, owner, created_at, updated_at, resolved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    row.id,
    row.account_id,
    row.title,
    row.summary,
    row.severity,
    row.status,
    row.channel,
    row.owner,
    row.created_at,
    row.updated_at,
    row.resolved_at
  );
  return findIncidentById(db, row.id);
}

export function updateIncidentRow(db, id, fields) {
  db.prepare(`
    UPDATE incidents
    SET status = ?, severity = ?, owner = ?, updated_at = ?, resolved_at = ?
    WHERE id = ?
  `).run(
    fields.status,
    fields.severity,
    fields.owner,
    fields.updated_at,
    fields.resolved_at,
    id
  );
  return findIncidentById(db, id);
}
