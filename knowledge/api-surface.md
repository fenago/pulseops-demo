# PulseOps — REST API Surface

All endpoints are mounted under `/api/*` locally (`server.js`) and transparently rewritten to `/.netlify/functions/api/*` on Netlify (`netlify.toml`).

| Method | Path | Query / Body | Response | Error Codes |
|---|---|---|---|---|
| `GET` | `/api/health` | none | `{ status, service, runtime, timestamp }` | `500` |
| `GET` | `/api/summary` | none | KPI counts (`active_incidents`, `p1_active`, `sla_breached_active`, `sla_compliance_pct`, etc.) | `500` |
| `GET` | `/api/accounts` | none | `{ accounts: [...] }` with live `open_incidents` count | `500` |
| `GET` | `/api/incidents` | `?status=&severity=&account_id=&sla=&q=` | `{ incidents: [...with SLA fields], count }` | `500` |
| `POST` | `/api/incidents` | `{ account_id, title, summary, severity, channel, owner, actor? }` | `201 { incident }` (includes `audit_events`) | `400` |
| `GET` | `/api/incidents/:id` | none | `{ incident }` with full `audit_events` array | `404` |
| `PATCH` | `/api/incidents/:id` | `{ status?, severity?, owner?, note?, actor? }` | `{ incident }` with newly appended audit event | `400`, `404`, `409` |
