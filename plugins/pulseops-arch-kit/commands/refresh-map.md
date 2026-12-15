---
description: Audit drift between source code and knowledge/*.md and update stale entries
---

Compare `knowledge/architecture-map.md`, `knowledge/data-model.md`, and `knowledge/api-surface.md` against the current source files in `src/`, `server.js`, and `netlify/functions/api.mjs`.

Report any drifted routes, columns, or module boundaries as a short table, then propose exact minimal edits to bring `knowledge/` back into sync.
