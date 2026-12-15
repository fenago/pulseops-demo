# AGENTS.md — PulseOps Team Rules

## Start Here (Save Tokens)
- Before scanning `src/`, read `knowledge/architecture-map.md`, `knowledge/data-model.md`, and `knowledge/api-surface.md` (or invoke the `codebase-map` skill).
- Update the matching file under `knowledge/` whenever you change routes, database tables, or SLA rules.

## Runtime & Verification
- Runtime: Node.js >= 22.5 (zero external npm dependencies, built-in `node:sqlite`).
- Start full-stack app: `npm start` (http://localhost:3000).
- Run automated tests: `npm test` (must pass before finishing any change).

## Architecture Boundaries
- Keep `src/router.js` framework-agnostic — both `server.js` (local/Codespaces) and `netlify/functions/api.mjs` (Netlify) call it.
- All SQL lives under `src/repositories/`; all business rules & SLA math live under `src/services/`.
- Never bypass `appendAuditEvent()` on incident mutations; every create/update must leave an immutable audit trail.

## Delivery Rules
- Write or update a failing test before fixing any bug.
- Keep diffs scoped strictly to the requested ticket; never push without explicit human approval.
