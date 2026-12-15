---
name: knowledge-map-builder
description: Generate or refresh a compact 3-file codebase knowledge map (architecture-map.md, data-model.md, api-surface.md) in any repository so future sessions skip repeated codebase scans and save tokens.
---

# Knowledge Map Builder (Plugin Skill)

1. Identify entrypoints, routing layer, domain services, persistence layer, and UI layer in the target repository.
2. Write or refresh three concise Markdown files (<80 lines each) inside `knowledge/`:
   - `knowledge/architecture-map.md` (system topology + module ownership table)
   - `knowledge/data-model.md` (tables/schemas + domain invariants)
   - `knowledge/api-surface.md` (endpoints + contracts + error codes)
3. Report the estimated scan reduction (number of source files indexed into 3 map files).
