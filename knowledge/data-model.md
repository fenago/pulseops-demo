# PulseOps — SQLite Data Model & Invariants

**Engine:** SQLite via Node 22 built-in `node:sqlite` (`PRAGMA foreign_keys = ON`).

## Tables

| Table | Primary Key | Key Columns | Relationships & Constraints |
|---|---|---|---|
| `accounts` | `id` (`ACC-101`) | `name`, `industry`, `tier` (`Platinum`/`Gold`/`Standard`), `region`, `tam_owner` | Referenced by `incidents.account_id` |
| `incidents` | `id` (`INC-2401`) | `account_id`, `title`, `summary`, `severity` (`P1`–`P4`), `status`, `channel`, `owner`, `created_at`, `updated_at`, `resolved_at` | `FOREIGN KEY (account_id) REFERENCES accounts(id)` |
| `audit_events` | `id` (`AUTOINCREMENT`) | `incident_id`, `actor`, `action`, `detail`, `created_at` | `FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE` |

## Domain Invariants
1. **Immutable Audit Trail:** Every `POST /api/incidents` and state-changing `PATCH /api/incidents/:id` must append a row to `audit_events` via `auditRepo.appendAuditEvent()`.
2. **Status State Machine (`src/config.js`):**
   - `open` → `investigating`, `mitigated`, `resolved`
   - `investigating` → `open`, `mitigated`, `resolved`
   - `mitigated` → `investigating`, `resolved`
   - `resolved` → `investigating` ONLY (direct `resolved` → `open` returns `409 Conflict`).
3. **SLA Freeze on Resolution:** Once `status === 'resolved'`, `resolved_at` is stamped in UTC ISO-8601 and `evaluateIncidentSla()` measures `resolved_at - created_at` instead of `Date.now() - created_at`.
4. **Tier Multipliers:** Base targets (`P1=60m`, `P2=240m`, `P3=1440m`, `P4=4320m`) multiply by `Platinum=0.75`, `Gold=1.0`, `Standard=1.25`.
