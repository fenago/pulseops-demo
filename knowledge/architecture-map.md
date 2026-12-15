# PulseOps — Codebase Architecture Map

**Purpose:** Pay exploration tokens once. Read this 1-page map before scanning source directories so you jump straight to the exact file you need.

## System Topology (Dual-Runtime Full-Stack)

```text
Browser SPA (public/index.html + public/app.js + public/styles.css)
       │
       ├── Local / Codespaces ──▶ server.js (HTTP + static files + /api/*)
       │                                      │
       └── Netlify Deploy ──────▶ netlify/functions/api.mjs (/api/* redirect)
                                              │
                                              ▼
                                      src/router.js   (framework-agnostic REST router)
                                              │
                                              ▼
                        src/services/incidentService.js  +  src/services/slaService.js
                                              │
                                              ▼
               src/repositories/{accountRepo, incidentRepo, auditRepo}.js
                                              │
                                              ▼
                             src/db.js  (Node 22 built-in node:sqlite)
                                ├── Local / Codespaces: ./data/pulseops.db
                                ├── Netlify Serverless: /tmp/pulseops.db (auto-seeded)
                                └── Automated Tests:    :memory:
```

## Module Ownership Table

| Layer | Path | Responsibility | Never Put Here |
|---|---|---|---|
| Entrypoints | `server.js`, `netlify/functions/api.mjs` | HTTP parsing, static hosting, runtime adapter | SQL or SLA business rules |
| Routing | `src/router.js` | Path normalization, HTTP status mapping, JSON serialization | Direct DB queries |
| Domain Services | `src/services/slaService.js`, `src/services/incidentService.js` | SLA target math, status state machine, validation, audit enforcement | Raw SQL strings |
| Repositories | `src/repositories/*.js` | Parameterized SQLite queries only | HTTP status codes or SLA math |
| Persistence | `src/db.js`, `src/config.js` | Schema DDL, seed fixtures, runtime DB path & constants | Request handling |
| Frontend SPA | `public/{index.html,styles.css,app.js}` | KPI cards, filters, detail drawer, create/edit modals | Business rule source of truth |

## Hotspots & Change Playbook
- **Adding an API field or endpoint:** Touch `src/router.js` → `src/services/incidentService.js` → `src/repositories/incidentRepo.js` → `tests/api.test.js` → `knowledge/api-surface.md`.
- **Changing SLA math or tiers:** Touch `src/config.js` + `src/services/slaService.js` → `tests/sla.test.js`.
- **Changing UI behavior:** Touch `public/index.html` + `public/app.js` + `public/styles.css`.
