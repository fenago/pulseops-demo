# PulseOps — Enterprise SLA & Incident Command Center

Self-contained full-stack web application (**Node.js 22 + built-in SQLite + REST API + Interactive Web UI**) built for **Day 2 Claude Code live demos and student labs**.

- **Zero external `npm` dependencies** — starts in under 1 second.
- **GitHub Codespaces ready** — click **Code → Codespaces → Create codespace on main**, run `npm start`, and preview the live app on port `3000`.
- **1-Click Netlify deploy ready** — `netlify.toml` publishes `public/` and routes `/api/*` straight to `netlify/functions/api.mjs` using Node 22 built-in SQLite (`/tmp/pulseops.db`, auto-seeded on cold start).

## Student Course Materials (Slides & Lab Guide)

- **Live Deployed App:** [https://pulseops21.netlify.app/](https://pulseops21.netlify.app/)
- **1-Click GitHub Codespaces Launch:** [https://codespaces.new/fenago/pulseops-demo](https://codespaces.new/fenago/pulseops-demo)
- **Student Lab Guide (All 5 Modules + Capstone):** [`LAB_GUIDE.md`](./LAB_GUIDE.md)

### Day 2 Slide Decks (PDF Downloads)

| Module | Slide Deck (PDF) |
|---|---|
| **Module 1** | [01 — Codebase Architecture Analysis & Token-Saving Knowledge Maps](./slides/01_Day2_M1_Codebase_Architecture_and_Knowledge_Maps.pdf) |
| **Module 2** | [02 — Specialist Subagents, Multi-Agent Workflows & Reusable Skills](./slides/02_Day2_M2_Specialist_Subagents_and_Skills.pdf) |
| **Module 3** | [03 — Claude Code Plugins: Packaging & Distributing Team Capability](./slides/03_Day2_M3_Claude_Code_Plugins.pdf) |
| **Module 4** | [04 — Full-Stack Feature Loop, Root-Cause Debugging & Independent Review](./slides/04_Day2_M4_Full_Stack_Feature_Debug_and_Review.pdf) |
| **Module 5** | [05 — Enterprise Alignment, Capstone Launch & Future of Work](./slides/05_Day2_M5_Enterprise_Alignment_Capstone_and_Close.pdf) |

## Quick Start (Codespaces or Local)

```bash
npm test      # Runs unit + full API + Netlify adapter tests against :memory: SQLite
npm start     # Starts http://localhost:3000 with persistent ./data/pulseops.db
```

## Deploy to Netlify (30 Seconds)

1. Open [app.netlify.com](https://app.netlify.com) and click **Add new site → Import an existing project → GitHub**.
2. Select **`pulseops-demo`**.
3. Keep the auto-detected settings from `netlify.toml` (`publish = "public"`, `functions = "netlify/functions"`, `NODE_VERSION = "22"`) and click **Deploy site**.

## Included Claude Code Showcase Assets

| Path | Purpose |
|---|---|
| `AGENTS.md` | Lean (<35 lines) tool-agnostic team rules |
| `knowledge/` | Living 3-file **Codebase Knowledge Map** (`architecture-map.md`, `data-model.md`, `api-surface.md`) |
| `.claude/skills/codebase-map/SKILL.md` | Token-saving Skill that reads `knowledge/` before scanning source files |
| `.claude/agents/` | Specialist subagents: `arch-mapper`, `feature-builder`, `independent-reviewer` |
| `plugins/pulseops-arch-kit/` | Installable Claude Code **Plugin** bundling a skill, command, and read-only auditor agent |
| `demos/seeded-bug.patch` | 1-command patch that plants two subtle defects behind green existing tests (`git apply demos/seeded-bug.patch`) |
