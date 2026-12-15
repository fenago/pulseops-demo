# Day 2 Student Lab Guide — Full-Stack Architecture, Subagents, Plugins & Independent Review (`PulseOps`)

**Course:** Global Relay Claude Code Course (Cohort 2)  
**Instructor:** Dr. Ernesto Lee  
**Reference Application:** `PulseOps` — Self-Contained Full-Stack Enterprise SLA & Incident Command Center (Node.js 22 + SQLite + Web UI)  
**Works Anywhere:** Any local editor (VS Code, JetBrains, Neovim, CLI) **or** browser-based GitHub Codespaces — zero external `npm` packages required!

---

## About `PulseOps` (Your Practice App Today)

`PulseOps` models a realistic enterprise operations platform managing **5 enterprise customer accounts** (`Platinum`, `Gold`, `Standard`), **live production incidents** (`P1`–`P4`), **SLA breach clocks** (`Platinum` accounts get 25% tighter SLA targets), a **status state machine**, and an **immutable SQLite audit trail**. One framework-agnostic router (`src/router.js`) powers both your local server (`server.js`) and 1-click serverless deployment on **Netlify** (`netlify/functions/api.mjs`).

![PulseOps Live Dashboard Annotated](./docs/screenshots/pulseops_dashboard_annotated.png)

*Key areas you will inspect and test in today's labs:*
1. **Runtime Mode Badge** — confirms local/Codespaces SQLite (or Netlify Functions SQLite when deployed).
2. **Live KPI Summary Bar** — fed by `GET /api/summary`.
3. **SLA State Filter** — critical check target in **Lab 4** when hunting hidden compliance bugs.
4. **Audited Update Form & Immutable Audit Timeline** — verifies every mutation records an audit event in SQLite.

---

## Lab 0 · Quick Setup Check (5 Minutes)

Run these commands in your repo root (local terminal or GitHub Codespaces):

```bash
node -v        # Confirm v22.5.0 or higher
npm test       # Confirm: 7 passed, 0 failed (< 0.5 seconds)
npm start      # Opens http://localhost:3000 (keep running in Terminal 1)
```

Open a **second terminal** in the same folder and launch Claude Code:
```bash
claude
```
Press **`Shift+Tab`** until the bottom bar reads **`manual`** mode so you review every command before approving it.

---

## Lab 1 · Codebase Architecture Analysis & Token-Saving Knowledge Map (Module 1 · 20 Min)

### Goal
Practice the **5-Lens Architecture Analysis Framework** on an unfamiliar full-stack service, verify AI citations against real code, and experience how a **Codebase Knowledge Map** slashes exploration tokens.

### Steps
1. Switch Claude into read-only plan mode:
   ```text
   /plan
   ```
2. Run a structured 5-Lens architecture analysis:
   ```text
   Analyze PulseOps through 5 lenses without editing files:
   1. Entrypoints & Runtimes (local vs. Netlify)
   2. Layer Dependencies & strict boundaries
   3. End-to-End trace of POST /api/incidents from public/app.js to SQLite audit_events with exact file:line citations
   4. SQLite tables, foreign keys, and SLA invariants
   5. Top 2 risks if an engineer violates layer boundaries
   ```
3. **Human Verification Gate:** Open **two** of the exact files and line numbers Claude cited in your editor and confirm the trace is 100% accurate.
4. Clear context (`/clear`) and test our token-saving `codebase-map` Skill:
   ```text
   Using the codebase-map skill, read knowledge/ first without scanning unrelated folders. What exact files must change to support an 'Urgent' P0 severity with a 30-minute base SLA?
   ```
5. **Check Done:** Notice Claude reads `knowledge/*.md` first and targets `src/config.js`, `src/db.js`, and `tests/sla.test.js` directly without scanning CSS or unrelated files.

---

## Lab 2 · Specialist Subagents, Multi-Agent Delegation & Meta-Prompting (Module 2 · 25 Min)

### Goal
Delegate isolated work to specialist subagents (`.claude/agents/`) with least-privilege tools, then meta-prompt a brand-new specialist directly from official Claude Code docs.

### Steps
1. Inspect the three built-in subagents in `.claude/agents/`:
   - `arch-mapper.md` *(read-only: `Read, Grep, Glob`)*
   - `feature-builder.md` *(scoped writer: `Read, Edit, Write, Bash`)*
   - `independent-reviewer.md` *(adversarial read-only auditor: `Read, Grep, Glob, Bash` — NO Edit/Write)*
2. Clear context (`/clear`) and delegate an isolated architecture audit:
   ```text
   Delegate to the arch-mapper subagent: verify that no SQL strings exist outside src/repositories/ and trace how SLA breach states ('breached', 'at_risk', 'on_track', 'met') are calculated. Return a 5-bullet summary with file:line citations.
   ```
3. Practice **Parallel Read-Only Discovery**:
   ```text
   In parallel, ask two read-only analyses:
   (A) Use arch-mapper to list every place incident status transitions are enforced in the backend.
   (B) Check public/app.js to see how the UI handles a 409 Conflict error when an invalid status transition is submitted.
   Synthesize a 1-paragraph plan without editing code yet.
   ```
4. **Meta-Prompt a New Team Skill From Official Docs:**
   ```text
   Using the official Claude Code skills documentation (https://code.claude.com/docs/en/skills), create a new project Skill at `.claude/skills/sla-audit/SKILL.md` that teaches Claude how to verify SLA math, tier multipliers, and UTC timestamp invariants on any PR. Also create `knowledge/sla-rules-notes.md` so our squad can add edge-case notes over time.
   ```
5. **Check Done:** Verify `.claude/skills/sla-audit/SKILL.md` has clean YAML frontmatter (`name` + `description`) and `knowledge/sla-rules-notes.md` exists cleanly.

---

## Lab 3 · Package & Run a Claude Code Plugin Bundle (Module 3 · 20 Min)

### Goal
Inspect a real installable Claude Code **Plugin** (`plugins/pulseops-arch-kit/`), load it with `--plugin-dir`, run its bundled slash command and auditor agent, and extend the plugin with a new command of your own.

### Steps
1. Exit Claude (`/exit`) and inspect the plugin manifest and structure:
   ```bash
   cat plugins/pulseops-arch-kit/.claude-plugin/plugin.json
   find plugins/pulseops-arch-kit -type f | sort
   ```
2. Relaunch Claude Code with the plugin loaded:
   ```bash
   claude --plugin-dir ./plugins/pulseops-arch-kit
   ```
3. Run the bundled drift-detection command:
   ```text
   /pulseops-arch-kit:refresh-map
   ```
4. Run the bundled read-only architecture auditor:
   ```text
   Use the arch-auditor agent from pulseops-arch-kit to verify our layer boundaries and report whether knowledge/*.md is completely in sync with src/.
   ```
5. **Extend the Plugin:** Ask Claude to add a new slash command `plugins/pulseops-arch-kit/commands/pre-pr-check.md` that runs `npm test` and checks whether any change under `src/` requires an update to `knowledge/`. Bump `version` in `plugin.json` from `"1.0.0"` to `"1.1.0"`.
6. **Check Done:** Exit and relaunch with `--plugin-dir ./plugins/pulseops-arch-kit`, then run `/pulseops-arch-kit:pre-pr-check`!

---

## Lab 4 · "Green Tests Lie" — Catch Hidden Compliance Bugs & Fix With Fail-First Tests (Module 4 · 25 Min)

### Goal
Experience firsthand why **"all tests passed" does NOT mean "safe to ship"**, use our fresh read-only `independent-reviewer` subagent to expose hidden defects, and lock the root-cause fix behind fail-first regression tests.

![PulseOps Create Incident Modal Annotated](./docs/screenshots/pulseops_modal_annotated.png)

### Steps
1. In a bash shell, plant the two hidden compliance defects and run the test suite:
   ```bash
   git apply demos/seeded-bug.patch
   npm test
   ```
   **Observe:** All **7/7 tests STILL PASS!**
2. Restart `npm start` in Terminal 1, refresh `http://localhost:3000`, and verify BOTH live defects in the UI:
   - Filter by **SLA Breached** → notice `INC-2407` (breached P2) disappeared!
   - Update `INC-2402` to **`mitigated`** → notice the **Immutable Audit Timeline** recorded **nothing**!
3. Launch Claude (`/clear`) and summon the fresh read-only **`independent-reviewer`** subagent:
   ```text
   Delegate to the independent-reviewer subagent: audit `git diff` adversarially even though `npm test` reports 7/7 passing. Check audit-trail integrity, SLA invariants, dual-runtime safety, and scope discipline. Return APPROVE / REQUEST CHANGES / REJECT with exact file:line evidence.
   ```
4. **Check Review Catch:** Confirm `independent-reviewer` outputs **`REJECT`** and cites both broken lines in `src/services/incidentService.js`.
5. Now run the **Fail-First Recovery Loop** with `feature-builder`:
   ```text
   Delegate to feature-builder:
   1. Add two regression tests in tests/api.test.js covering (a) GET /api/incidents?sla=breached returns breached P2 incidents like INC-2407, and (b) PATCH /api/incidents/:id transitioning to 'mitigated' appends an audit event.
   2. Run `npm test` FIRST and show both new tests failing red.
   3. Fix both root causes in src/services/incidentService.js and re-run `npm test` until all 9 tests pass.
   ```
6. **Check Done:** `npm test` prints **9 passed, 0 failed**, and refreshing the Web UI shows `INC-2407` under **SLA Breached** and records an audit row on `mitigated`!

---

## Lab 5 · Day 2 Capstone: Ship an Audited Full-Stack Escalation Feature End-to-End (Module 5 · 30 Min)

### Goal
Combine **Knowledge Maps + Specialist Subagents + Fail-First Tests + Independent Review + Living Map Sync** to build a realistic full-stack enterprise feature from scratch.

### Business Requirement (`CAP-201`: Executive SLA Escalation)
Compliance managers need a one-click **Escalate to P1** action on any non-resolved incident:
- **Backend API:** `POST /api/incidents/:id/escalate` accepting `{ actor, reason }`:
  - Returns `404` if incident doesn't exist; returns `409` if incident is already `resolved`.
  - Sets `severity = 'P1'`, updates `updated_at`, and appends an immutable `audit_events` row with `action = 'ESCALATED'` and `detail = reason`.
  - Works identically in both `server.js` (local/Codespaces) and `netlify/functions/api.mjs` (Netlify)!
- **Frontend UI:** Add an **Escalate to P1** button inside the Incident Detail panel (`public/index.html` + `public/app.js`) that calls `POST /api/incidents/:id/escalate` and refreshes KPIs + audit timeline immediately.
- **Knowledge Map Sync:** Update `knowledge/api-surface.md` with the new endpoint in the same change set!

### Capstone Workflow
1. Start clean (`/clear`) and switch to `/plan` mode. Ask Claude (using `codebase-map`) to propose the minimal file-by-file plan.
2. Approve the plan and delegate implementation to **`feature-builder`** — requiring fail-first tests in `tests/api.test.js` (including a Netlify Function adapter check!) BEFORE editing `src/`.
3. Once `npm test` passes completely, run **`independent-reviewer`** against `git diff` and fix any finding until it returns **`APPROVE`**.
4. Run **`/pulseops-arch-kit:refresh-map`** to confirm `knowledge/api-surface.md` is 100% synchronized.
5. *(Optional Stretch)* Test your feature live in the browser at `http://localhost:3000` (and deploy to **Netlify** via `netlify.toml`!).

---

## Clean Reset Command (Anytime)
```bash
git checkout -- .
npm run reset-db
npm test
```
