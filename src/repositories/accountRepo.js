export function listAccounts(db) {
  return db
    .prepare(`
      SELECT a.*,
        (SELECT COUNT(*) FROM incidents i WHERE i.account_id = a.id AND i.status != 'resolved') AS open_incidents
      FROM accounts a
      ORDER BY CASE a.tier WHEN 'Platinum' THEN 1 WHEN 'Gold' THEN 2 ELSE 3 END, a.name ASC
    `)
    .all();
}

export function findAccountById(db, id) {
  return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) || null;
}
