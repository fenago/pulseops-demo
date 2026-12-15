---
name: codebase-map
description: Token-saving architecture and codebase orientation skill. Use BEFORE scanning directories or grepping across files whenever asked to analyze architecture, trace a feature, locate a bug, or plan a change in PulseOps.
---

# Codebase Knowledge Map (Token-Saving Workflow)

## Step 1 — Read the Map First (3 Small Files, Zero Broad Scans)
Before calling recursive directory scans or wide grep searches, read ONLY the relevant index files under `knowledge/`:
1. `knowledge/architecture-map.md` — System topology, runtime adapters, and module ownership table.
2. `knowledge/data-model.md` — SQLite schema, foreign keys, status state machine, and SLA invariants.
3. `knowledge/api-surface.md` — Exact REST contracts, query filters, and HTTP status codes.

## Step 2 — Targeted File Reads Only
Use the Module Ownership Table to open ONLY the 1–3 exact source files involved in the user's question or ticket. Never read `public/styles.css` or unrelated repositories unless the task touches them.

## Step 3 — Keep the Map Living
Whenever you modify routes, SQLite tables, or SLA business rules, update the corresponding `knowledge/*.md` file in the same change set so the next developer or agent saves the same tokens.
