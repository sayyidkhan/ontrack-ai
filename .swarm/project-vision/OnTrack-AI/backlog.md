# Backlog: OnTrack-AI

## Overview
Hackathon-week delivery of the OnTrack AI vertical slice: MCP + git passive activity capture → Claude-powered summarisation and reasoning → dynamic timeline recomputation → CLI and web timeline view → minimum-viable historical intelligence. Single TypeScript/Next.js 15 codebase. State is in-memory + JSON snapshots; no DB. LLM is Anthropic Claude via `ANTROPHIC_API_KEY`, with a mock mode for deterministic tests and demos. This backlog is seeded comprehensively so the Orchestrator can prioritise, parallelise, and delegate without inventing scope. Priorities: demo-critical path first (WS-1 → WS-2 → WS-4 → WS-5 → WS-6 → WS-7 → WS-8/WS-9 → WS-11), then Historical Intelligence (WS-10) and polish (WS-12).

## Workstreams
- **WS-1: Scaffolding & config** — Next.js 15 app init, TypeScript config, ESLint, env/credentials loader, `ontrack.config.ts`, canonical Zod schemas, gitignore, `.env.example` reconciliation, `data/` snapshot dir, scripts wiring.
- **WS-2: Activity capture — MCP** — custom MCP server exposing activity-recording tools/resources; client-side MCP adapter to consume events from other configured MCP servers; sample Cursor `mcp.json` snippet.
- **WS-3: Activity capture — git + synthetic** — git log ingestion adapter; synthetic overlay loader for demo injection; activity normaliser emitting canonical `ActivityEvent`.
- **WS-4: AI reasoning — Claude client + prompts** — Anthropic SDK wrapper with mock/live toggle and token cap; prompt templates for summarise / deviation / recommend; structured JSON response validation.
- **WS-5: Execution Understanding Engine** — velocity calc, activity → task progress map, scope-delta detector.
- **WS-6: Dynamic Timeline Recalculation** — pure timeline engine consuming plan + velocity + scope-delta + disruptions, emitting `TimelineState`.
- **WS-7: Deviation detection & recommendations** — wires timeline + activity + LLM to produce cited deviation explanations and actionable recommendations.
- **WS-8: Web UI — Timeline View** — single `app/page.tsx` rendering status, timeline, events, recommendations; API routes for state and pipeline trigger.
- **WS-9: CLI entrypoints** — `run`, `demo`, `mcp:server` scripts printing Markdown/JSON.
- **WS-10: Historical Intelligence Layer (MVP)** — snapshot store, cross-project insight aggregator, surfaced in CLI + UI.
- **WS-11: Demo scenario & fixtures** — scripted scenario matching PRD §7, recorded Claude responses for deterministic playback.
- **WS-12: Tests, docs, polish** — vitest setup, unit + integration tests, README with quickstart and architecture diagram.

## Ready

- ID: T-002
  Title: Add `vitest` + test harness with TS/React support
  Workstream: WS-12
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `package.json`, `vitest.config.ts`, `src/__tests__/**`
  Acceptance criteria:
  - `vitest` + `@vitejs/plugin-react` + `jsdom` installed as devDependencies.
  - `vitest.config.ts` configures `environment: "jsdom"` for component tests and a global setup file.
  - `npm test` runs `vitest run`; `npm run test:watch` runs `vitest`.
  - A trivial smoke test under `src/__tests__/smoke.test.ts` passes.
  - Next.js build is unaffected.

- ID: T-003
  Title: Implement credentials loader for Anthropic key
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `src/credentials/**`, `.env.example`
  Acceptance criteria:
  - Reads `ANTROPHIC_API_KEY` (exact sponsor spelling preserved) from `process.env`.
  - Supports `.env.local` overriding `.env` via Next.js built-in env loading — no new dep unless necessary; if a CLI context needs explicit loading, use `dotenv` behind a helper.
  - Exposes `getAnthropicKey(): string` that throws a clear error naming the missing key.
  - Never logs the key or returns it in error messages.
  - `.env.example` documents the key with a placeholder (do not rename).
  - Unit tests cover present/missing cases via env injection.

- ID: T-004
  Title: Author `src/config/ontrack.config.ts` non-secret config
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `src/config/**`
  Acceptance criteria:
  - Exports a typed `OntrackConfig` object with keys:
    - `llm.model` (default `claude-sonnet-4-5` or current best — document choice), `llm.maxTokensPerCall=1500`, `llm.temperature=0`, `llm.mode: "mock"|"live"` sourced from `ONTRACK_LLM_MODE`, default `mock`.
    - `capture.gitMaxCommits=500`, `capture.syntheticOverlayPath="fixtures/overlay.scenarios.json"`.
    - `timeline.hoursPerDay=6`, `timeline.workdaysPerWeek=5`, `timeline.velocitySmoothingDays=3`.
    - `snapshot.dir="data/snapshots"`, `snapshot.currentFile="data/current.json"`.
    - `history.dir="data/history"`.
    - `status.onTrackDelayDaysThreshold=0.5`.
  - Loader validates shape via Zod; throws on missing/invalid fields.
  - No secret values present.
  - Unit test asserts defaults and validation.

- ID: T-005
  Title: Canonical Zod schemas for `ActivityEvent`, `Task`, `Project`, `TimelineState`, `ProjectSnapshot`
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `src/plan/schema.ts`, `src/plan/__tests__/schema.test.ts`
  Acceptance criteria:
  - `ActivityEvent`: `{ id: string, ts: string(ISO), source: "git"|"mcp"|"synthetic", actor: string, kind: string, payload: unknown, taskHint?: string }`.
  - `Task`: `{ id, title, type, estimateHours: number>=0, dependsOn: string[], status: "todo"|"in_progress"|"blocked"|"done", owner?: string }`.
  - `Disruption`: `{ id, kind: "leave"|"downtime"|"other", start: ISO, end: ISO, actor?: string, note?: string }`.
  - `Project`: `{ id, title, tasks: Task[], plannedStart: ISO, plannedEnd: ISO, disruptions: Disruption[] }`.
  - `TimelineEvent`: `{ id, ts, kind: "scope_change"|"velocity_shift"|"blocker"|"completion", note, evidenceActivityIds: string[] }`.
  - `Recommendation`: `{ id, kind: "extend"|"reduce_scope"|"reallocate"|"parallelize", note, evidenceActivityIds: string[] }`.
  - `TimelineState`: `{ projectId, asOf, velocity: { itemsPerDay, hoursPerDay }, scopeDelta: { addedTaskIds, removedTaskIds, hoursDelta }, etaOriginal: ISO, etaRecomputed: ISO, delayDays: number, status: "on_track"|"off_track", events: TimelineEvent[], recommendations: Recommendation[] }`.
  - `ProjectSnapshot`: `{ project: Project, finalState: TimelineState, completedAt: ISO }`.
  - All schemas exported as Zod + inferred TS types.
  - Unit tests validate representative good + bad payloads for each schema.

- ID: T-006
  Title: Seed mock tasks fixture and loader
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005
  Ownership zone:
  - Allowed: `fixtures/tasks.json`, `src/plan/tasks.ts`, `src/plan/__tests__/tasks.test.ts`
  Acceptance criteria:
  - `fixtures/tasks.json` encodes a single `Project` matching PRD §7: 5 features planned across 7 days, realistic estimates, one task with `type="auth"` used later by historical insight.
  - `loadProject(path): Project` parses via Zod schema; throws with actionable message on failure.
  - Unit test round-trips the fixture.

- ID: T-007
  Title: Git activity ingestion adapter
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005
  Ownership zone:
  - Allowed: `src/capture/git/**`, `src/capture/git/__tests__/**`
  Acceptance criteria:
  - `ingestGit({ repoPath, since?, maxCommits }): Promise<ActivityEvent[]>` — runs `git log --pretty=format:... -n <max>` via `execFile`, or uses `simple-git` (dep allowed; justify in implementation note).
  - Each commit → one `ActivityEvent` with `source: "git"`, `actor: author`, `kind: "commit"`, `payload: { sha, subject, files? }`, `ts: authorDate`.
  - Best-effort `taskHint`: if commit subject contains `T-\d+` or matches a task title keyword, populate `taskHint` with the matched task ID.
  - Handles missing `git` binary and non-repo paths with clear errors.
  - Unit test uses a temp dir with a mini git repo (2–3 commits) and asserts event shape + ordering.

- ID: T-008
  Title: Synthetic overlay loader for demo injection
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005
  Ownership zone:
  - Allowed: `src/capture/synthetic/**`, `fixtures/overlay.scenarios.json`, `src/capture/synthetic/__tests__/**`
  Acceptance criteria:
  - `loadOverlay(scenarioName): { events: ActivityEvent[], scopeAdditions: Task[], disruptions: Disruption[] }`.
  - `fixtures/overlay.scenarios.json` contains at least one scenario named `hackathon_demo` matching PRD §7: one scope-add event (new feature task), one `leave` disruption (2 days mid-project), one `downtime` event.
  - Invalid scenario name throws a listed-available-scenarios error.
  - Unit test loads the `hackathon_demo` scenario and asserts counts + shapes.

- ID: T-009
  Title: Activity normaliser & merger
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-007, T-008
  Ownership zone:
  - Allowed: `src/capture/normalize.ts`, `src/capture/__tests__/normalize.test.ts`
  Acceptance criteria:
  - `mergeActivity(sources: ActivityEvent[][]): ActivityEvent[]` — dedupes by `id`, sorts ascending by `ts`, stable for equal timestamps.
  - Validates every event via Zod before merging; invalid events are dropped and logged (without PII).
  - Unit test covers dedup across sources and ordering.

- ID: T-010
  Title: Custom MCP server for activity recording
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005, T-009
  Ownership zone:
  - Allowed: `src/capture/mcp/server.ts`, `src/cli/mcpServer.ts`, `src/capture/mcp/__tests__/**`, `package.json` (script + dep add)
  Acceptance criteria:
  - Uses `@modelcontextprotocol/sdk` (pinned version recorded in implementation note).
  - Exposes tools:
    - `record_activity({ kind, payload, taskHint? })` — appends an `ActivityEvent` to the in-memory buffer with `source: "mcp"`.
    - `record_blocker({ taskId, note })` — shorthand that emits a blocker event.
  - Exposes resource `ontrack://project/current` — returns current `Project` JSON.
  - `npm run mcp:server` starts the server over stdio transport.
  - A sample `mcp.json` snippet is added to `README.md` documenting how Cursor connects.
  - Unit test spins up the server in-process and asserts tool invocations append to the buffer with correct shape.

- ID: T-011
  Title: Client-side MCP adapter (optional consumer)
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P3
  Dependencies: T-010
  Ownership zone:
  - Allowed: `src/capture/mcp/client.ts`, `src/capture/mcp/__tests__/client.test.ts`
  Acceptance criteria:
  - `connectMcp(serverSpec): Promise<{ pull(): Promise<ActivityEvent[]>, close(): Promise<void> }>`.
  - Configurable via `ontrack.config.ts` list of MCP server specs (name, command, args).
  - On pull, queries configured servers and normalises results to `ActivityEvent[]`.
  - Documented as best-effort — gracefully skips unreachable servers with a warning (no throw).
  - Unit test uses a fake in-process server and asserts pulled events.

- ID: T-012
  Title: Anthropic Claude client wrapper with mock/live toggle
  Workstream: WS-4
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-003, T-004
  Ownership zone:
  - Allowed: `src/ai/claude.ts`, `src/ai/__tests__/claude.test.ts`, `package.json` (dep add)
  Acceptance criteria:
  - Installs `@anthropic-ai/sdk`.
  - Exports `createClaude(config, credentials): { complete(messages, schema): Promise<T> }` where `schema` is a Zod schema used to validate the structured response.
  - Honours `llm.mode`: `mock` reads from `fixtures/recorded-claude-responses.json` keyed by a stable prompt hash; `live` calls the real API.
  - Enforces `maxTokensPerCall` per call; hard-rejects requests above cap.
  - Never logs the prompt or response body in production logs (summary only).
  - Unit test validates: mock path returns recorded response, token cap enforced, schema validation failure throws with context.

- ID: T-013
  Title: Prompt templates — summarise / deviation / recommend
  Workstream: WS-4
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-012
  Ownership zone:
  - Allowed: `src/ai/prompts/**`, `src/ai/__tests__/prompts.test.ts`
  Acceptance criteria:
  - `summariseActivity({ events, project }): string` — builds a user message producing a JSON object `{ changelog: string[], worked_on: string[], changed: string[], blockers: string[] }`.
  - `explainDeviation({ state, events, project }): string` — builds a user message producing `{ causes: Array<{ note, evidence_activity_ids: string[] }> }` with an explicit instruction: "every cause MUST cite at least one activity id from the provided list; do not invent ids".
  - `recommend({ state, project }): string` — builds a user message producing `{ recommendations: Array<{ kind: "extend"|"reduce_scope"|"reallocate"|"parallelize", note, evidence_activity_ids: string[] }> }`.
  - Each prompt file exports both the builder and the Zod response schema.
  - Unit tests snapshot the rendered prompt for a fixed input and validate the schema against a canned good/bad response.

- ID: T-014
  Title: Velocity calculator
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005, T-009
  Ownership zone:
  - Allowed: `src/engine/velocity.ts`, `src/engine/__tests__/velocity.test.ts`
  Acceptance criteria:
  - `computeVelocity({ events, asOf, windowDays }): { itemsPerDay: number, hoursPerDay: number }`.
  - Items counted from `kind: "commit"` and MCP `kind: "task_progress"` events, weighted per `payload.hoursSpent` when present; otherwise fallback to `config.timeline.hoursPerDay / (avg events per day)`.
  - Excludes timestamps outside `[asOf - windowDays, asOf]`.
  - Unit tests cover: zero activity, single-day burst, sustained cadence, events outside window excluded.

- ID: T-015
  Title: Activity → task progress mapping
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005, T-009
  Ownership zone:
  - Allowed: `src/engine/progressMap.ts`, `src/engine/__tests__/progressMap.test.ts`
  Acceptance criteria:
  - `mapProgress({ events, tasks }): Map<taskId, { progressPct: number, lastActivityTs: string }>`.
  - Uses `event.taskHint` when present; falls back to token-overlap heuristic between event kind/payload text and task title (document the heuristic).
  - `progressPct` is clamped [0,1] and derived from `completed/estimate` where `completed` sums recognised activity contributions.
  - Tasks with no matching activity return `progressPct: 0`.
  - Unit tests cover: explicit `taskHint`, keyword fallback match, no-match case, clamp behaviour.

- ID: T-016
  Title: Scope-delta detector
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005
  Ownership zone:
  - Allowed: `src/engine/scopeDelta.ts`, `src/engine/__tests__/scopeDelta.test.ts`
  Acceptance criteria:
  - `computeScopeDelta({ plannedTasks, currentTasks }): { addedTaskIds: string[], removedTaskIds: string[], hoursDelta: number }`.
  - `hoursDelta` sums `estimateHours` of added minus removed.
  - Unit tests cover: added only, removed only, both, empty inputs.

- ID: T-017
  Title: Timeline recomputation engine
  Workstream: WS-6
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-014, T-015, T-016
  Ownership zone:
  - Allowed: `src/engine/timeline.ts`, `src/engine/__tests__/timeline.test.ts`
  Acceptance criteria:
  - `recomputeTimeline({ project, progress, velocity, scopeDelta, asOf, config }): TimelineState`.
  - Remaining hours = sum of `(1 - progressPct) * task.estimateHours` for incomplete tasks + `scopeDelta.hoursDelta`.
  - Available hours/day = `config.timeline.hoursPerDay` multiplied by workday factor, reduced during overlapping `disruptions` windows.
  - `etaRecomputed` = `asOf + ceil(remainingHours / availableHoursPerDay)` rolled forward over weekends/workdays per config.
  - `delayDays` = business-day difference between `etaRecomputed` and `project.plannedEnd` (can be negative).
  - `status` = `"on_track"` iff `abs(delayDays) <= config.status.onTrackDelayDaysThreshold`.
  - Emits `TimelineEvent[]` for: each scope-change, velocity shifts over threshold, disruption windows active at `asOf`.
  - Unit tests cover: baseline no-delay, scope-add delay, velocity-drop delay, leave disruption delay, combination of all three (PRD §7 scenario).
  - Function is pure (no I/O, no LLM calls).

- ID: T-018
  Title: Deviation + recommendation wiring (LLM-backed)
  Workstream: WS-7
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-012, T-013, T-017
  Ownership zone:
  - Allowed: `src/engine/reasoning.ts`, `src/engine/__tests__/reasoning.test.ts`
  Acceptance criteria:
  - `explainAndRecommend({ state, events, project, claude }): Promise<{ events: TimelineEvent[], recommendations: Recommendation[] }>`.
  - Calls `explainDeviation` prompt; validates response; translates each `cause` into a `TimelineEvent` of kind `velocity_shift` or `scope_change` or `blocker` based on cited evidence.
  - Calls `recommend` prompt; validates response; maps to `Recommendation[]`.
  - Drops any cause/recommendation whose cited `evidence_activity_ids` are not present in the provided event list (anti-hallucination guard).
  - Merges LLM-derived events with the deterministic events from T-017; deterministic events take precedence on conflict (same kind + timestamp).
  - Unit test uses mock Claude with a canned response covering: good citation path, bad citation dropped, recommendation mapping.

- ID: T-019
  Title: Pipeline orchestrator
  Workstream: WS-6
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-006, T-009, T-017, T-018
  Ownership zone:
  - Allowed: `src/pipeline/run.ts`, `src/pipeline/__tests__/run.test.ts`
  Acceptance criteria:
  - `runPipeline({ project, sources, asOf, claude, config }): Promise<TimelineState>`.
  - Sources: `git` params, `mcp` buffer snapshot, `synthetic` scenario — each optional; merges via T-009.
  - Orchestrates: load events → compute progress → compute velocity → compute scope-delta → recompute timeline → explain + recommend → return state.
  - Writes latest state to `config.snapshot.currentFile` atomically (tmp + rename).
  - Unit test wires mocked sources and mocked Claude and asserts final `TimelineState` shape + snapshot write.

- ID: T-020
  Title: Snapshot store (read/write/atomic)
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-005
  Ownership zone:
  - Allowed: `src/history/store.ts`, `src/history/__tests__/store.test.ts`
  Acceptance criteria:
  - `writeSnapshot(state, path)` — writes to `path.tmp` then renames.
  - `readSnapshot(path): TimelineState | null` — returns `null` if file missing.
  - `archiveCompletedProject(snapshot, dir)` — writes to `dir/<projectId>-<completedAt>.json`.
  - `listCompletedProjects(dir): ProjectSnapshot[]` — loads and validates each file; malformed files are skipped with a warning.
  - Unit tests cover round-trip, atomic rename behaviour (simulated), listing with a mix of valid/invalid files.

- ID: T-021
  Title: Cross-project insight aggregator
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-020
  Ownership zone:
  - Allowed: `src/history/insights.ts`, `src/history/__tests__/insights.test.ts`
  Acceptance criteria:
  - `computeInsights(snapshots: ProjectSnapshot[]): Insight[]` where `Insight = { id, kind: "overrun_by_task_type", note: string, supportingProjectIds: string[], stat: { n: number, meanOverrunPct: number } }`.
  - Groups tasks across snapshots by `task.type`; computes mean overrun pct = `(actualHours - estimateHours) / estimateHours` where `actualHours` is derived from final `TimelineState` (document the derivation).
  - Returns empty array if fewer than 2 snapshots.
  - Unit tests with 2 and 3 seeded snapshots assert insight shape and stat values.

- ID: T-022
  Title: Seed at least 2 completed-project snapshots for demo
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-005, T-020
  Ownership zone:
  - Allowed: `fixtures/history/**`, `scripts/seedHistory.ts`
  Acceptance criteria:
  - `fixtures/history/*.json` contains at least 2 `ProjectSnapshot` fixtures that would produce one non-trivial insight (e.g. two projects with `type: "auth"` tasks overrunning).
  - `npm run seed:history` copies fixtures into `data/history/` (gitignored).
  - Unit test asserts the seeded snapshots validate against `ProjectSnapshot` schema.

- ID: T-023
  Title: CLI — `run` entrypoint
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-019
  Ownership zone:
  - Allowed: `src/cli/run.ts`, `package.json` (script)
  Acceptance criteria:
  - `npm run ontrack -- --project fixtures/tasks.json --git . --asOf <iso>` executes the pipeline and prints a human-readable Markdown report: status pill, planned vs recomputed ETA, delay, events, recommendations, optional insight line.
  - `--json` flag prints the raw `TimelineState` JSON.
  - Exits non-zero on pipeline error.
  - Unit test invokes the CLI handler function (not the shell) with mocked deps and asserts output string.

- ID: T-024
  Title: CLI — `demo` entrypoint (scripted scenario)
  Workstream: WS-11
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-008, T-019, T-021, T-022, T-023
  Ownership zone:
  - Allowed: `src/cli/demo.ts`, `package.json` (script), `fixtures/recorded-claude-responses.json`
  Acceptance criteria:
  - `npm run demo` runs end-to-end using `fixtures/tasks.json` as plan, `hackathon_demo` synthetic overlay, `mock` LLM mode, seeded history.
  - Output contains: off-track status, at least 2 distinct deviation causes, at least 1 recommendation citing a real activity id, one historical insight line.
  - Runs in under 10 seconds on a laptop.
  - Exit code 0.
  - Unit test asserts the exact expected status + presence of each required output line (evidence the scenario is deterministic).

- ID: T-025
  Title: API routes — `/api/pipeline`, `/api/state`, `/api/history/insights`
  Workstream: WS-8
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-019, T-020, T-021
  Ownership zone:
  - Allowed: `app/api/**`
  Acceptance criteria:
  - `POST /api/pipeline` runs the pipeline with server defaults (fixture project, git of repo root, `hackathon_demo` overlay, `mock` LLM) and returns the new `TimelineState`.
  - `GET /api/state` returns the latest snapshot from `config.snapshot.currentFile` or `404` if absent.
  - `GET /api/history/insights` returns `Insight[]`.
  - All routes return typed JSON with cache-control `no-store`.
  - Unit test via Next.js route handlers invoked directly; mocks pipeline and store.

- ID: T-026
  Title: Web UI — Timeline View (single page)
  Workstream: WS-8
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-025
  Ownership zone:
  - Allowed: `app/page.tsx`, `app/components/**`, `app/globals.css`
  Acceptance criteria:
  - `/` renders on load: Status pill ("On track" green / "Off track" red), Planned vs Recomputed ETA, Delay in days, Events list (grouped by kind), Recommendations list, Historical Insight panel.
  - A "Run pipeline" button calls `POST /api/pipeline` and refreshes the view.
  - Styling via Tailwind; desktop layout only; no auth.
  - Empty-state messaging when there is no snapshot yet ("Click Run pipeline to capture your first state").
  - Component test renders the page with a mocked state object and asserts key text is present.

- ID: T-027
  Title: README with quickstart, architecture, and MCP setup
  Workstream: WS-12
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-010, T-024, T-026
  Ownership zone:
  - Allowed: `README.md`
  Acceptance criteria:
  - Sections: problem statement, how it works (one-paragraph), quickstart (`npm i && cp .env.example .env && npm run demo`), `npm run dev` instructions, architecture diagram (ASCII or Mermaid), MCP setup (sample `mcp.json` snippet + `npm run mcp:server`), known limitations, future work.
  - Quickstart is verified by a contributor running it on a clean clone.
  - Secrets are never shown; `.env.example` is referenced but not populated with a real key.

- ID: T-028
  Title: End-to-end integration test (demo scenario, LLM mocked)
  Workstream: WS-12
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-024, T-025
  Ownership zone:
  - Allowed: `src/__tests__/e2e.demo.test.ts`
  Acceptance criteria:
  - Runs the demo pipeline function (not via `npm run demo` subprocess) with mock LLM and seeded history.
  - Asserts: off-track status, delay > 0, at least 2 events, at least 1 recommendation with a cited evidence id that exists in the event list, at least 1 insight.
  - Runs under 5 seconds.
  - Zero network calls (enforced via a fetch-stub assertion).

## In Progress

- ID: T-001
  Title: Initialise Next.js 15 + TypeScript project at repo root
  Workstream: WS-1
  Owner: engineer (subagent) in worktree `../ontrack-ai-worktrees/T-001` on branch `task/T-001`
  Status: in_progress
  Priority: P1
  Dependencies: none
  Ownership zone:
  - Allowed: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `next-env.d.ts`, `app/layout.tsx`, `app/page.tsx` (placeholder), `postcss.config.mjs`, `.gitignore`, `public/**`, `src/` (empty folder acceptable)
  - Disallowed: `.swarm/**` (read-only), `.env`, `.env.example`, `ontrack-ai.proposal.md`, `README.md` (owned by T-027)
  Acceptance criteria:
  - Scaffold output equivalent to `create-next-app@latest` with TypeScript, App Router, ESLint, Tailwind CSS, `src/` directory, no import alias changes.
  - `npm run dev` starts on http://localhost:3000 and renders the default home (confirmed by build + boot, not necessarily by live HTTP hit).
  - `npm run build` succeeds.
  - `.gitignore` includes `data/`, `.env`, `.env.local`, `node_modules/`, `.next/`, `coverage/`.
  - Node engines pinned in `package.json` to `">=20"`.
  - No changes outside the Allowed zone.

## Blocked

- ID: T-050
  Title: Live Anthropic API test of summarise / deviation / recommend prompts
  Workstream: WS-4
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: external — sponsor approval on spend + a budgeted token cap
  Ownership zone:
  - Allowed: `src/ai/__tests__/claude.live.test.ts`
  Blocker: Live API runs incur spend and are non-deterministic. Defer until sponsor confirms a per-run cap; default tests must never hit the network.
  Acceptance criteria:
  - Opt-in via `ONTRACK_LIVE_LLM=1`; skipped otherwise.
  - Asserts schema-validity of real responses against the Zod schemas (not exact wording).
  - Prints total tokens consumed and fails if over the configured cap.

- ID: T-051
  Title: Richer historical intelligence — beyond single-metric aggregation
  Workstream: WS-10
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-021, product decision on which insight classes matter
  Ownership zone:
  - Allowed: `src/history/**`
  Blocker: v1 ships a single insight kind (`overrun_by_task_type`). Additional kinds (e.g. "tasks with external dependencies slip more", "velocity drops after infra incidents") require richer fixtures and a product decision.
  Acceptance criteria: TBD on activation.

- ID: T-052
  Title: Real MCP integration with external tools (beyond Cursor)
  Workstream: WS-2
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-010, external — target MCP servers chosen by sponsor
  Ownership zone:
  - Allowed: `src/capture/mcp/**`, `README.md` (additions)
  Blocker: v1 covers a custom OnTrack MCP server and a best-effort client adapter. Production-grade consumption of specific third-party MCP servers (git MCP, filesystem MCP, Slack MCP) requires sponsor choice and per-server adapters.
  Acceptance criteria: TBD on activation.

- ID: T-053
  Title: Live-repo demo instead of synthetic overlay
  Workstream: WS-11
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-024, availability of a real repo whose recent history produces a clean delay signal
  Ownership zone:
  - Allowed: `fixtures/**`, `src/cli/demo.ts`
  Blocker: Real-repo signals are noisy for a 5-minute judged demo. Keep backlog item visible in case a suitable repo emerges.
  Acceptance criteria: TBD on activation.

- ID: T-054
  Title: Persistent store (SQLite) replacement for JSON snapshots
  Workstream: WS-10
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: sponsor decision to migrate off JSON
  Ownership zone:
  - Allowed: `src/history/**`
  Blocker: Explicit v1 non-goal (no DB). Parked for post-hackathon follow-up if the product graduates.
  Acceptance criteria: TBD on activation.

## Review
_(empty)_

## Done
_(empty)_

## Decisions / Notes
- **Stack locked (2026-04-24)**: Next.js 15 App Router + TypeScript in a single package at repo root. Rationale: "leanest stack" per sponsor — one framework covers CLI, API routes, and UI with a single dev server and toolchain.
- **LLM provider locked (2026-04-24)**: Anthropic Claude via `@anthropic-ai/sdk`. Env var name `ANTROPHIC_API_KEY` preserved exactly as in sponsor-provided `.env.example` — do not rename.
- **Claude model default locked (2026-04-24)**: `claude-sonnet-4-5`. Overridable at runtime via env var `ANTROPHIC_MODEL` (spelling aligned with `ANTROPHIC_API_KEY`). `ontrack.config.ts` (T-004) reads the env var with `claude-sonnet-4-5` as fallback.
- **Execution pattern locked (2026-04-24)**: parallel subagents + git worktrees. Orchestrator creates a worktree + branch per task under `../ontrack-ai-worktrees/<task-id>` on branch `task/<task-id>`. An Engineer subagent executes in the worktree and commits to the task branch; a readonly Reviewer subagent validates; Orchestrator merges `--no-ff` to `main` on approval, removes the worktree, deletes the branch. `changes_requested` routes back to the Engineer in the same worktree.
- **Branching strategy (2026-04-24)**: no direct commits to `main` from engineering work. Only Orchestrator PM artefacts (backlog updates, decision notes, merge commits) land on `main` directly. All feature work flows through `task/<task-id>` branches.
- **Persistence locked (2026-04-24)**: in-memory state with JSON snapshots to disk under `data/` (gitignored). No database. Atomic write via tmp + rename.
- **MCP scope locked (2026-04-24)**: both a custom MCP server (OnTrack *exposes* an MCP interface to receive activity-recording tool calls from Cursor) and a client-side adapter (OnTrack *connects to* other MCP servers to pull events). The custom server is demo-critical path; the client adapter is P3.
- **Demo determinism (2026-04-24)**: demo defaults to `ONTRACK_LLM_MODE=mock` with recorded Claude responses in `fixtures/recorded-claude-responses.json`. Live mode is opt-in. All tests run with mock mode; no network.
- **Historical Intelligence depth (2026-04-24)**: MVP scope — single insight kind (`overrun_by_task_type`) computed over seeded snapshots, surfaced in CLI + UI. Richer analysis tracked as T-051 (blocked by product decision).
- **Timeline (2026-04-24)**: 1-week hackathon. Slicing aims for items completable in one bounded session. Merge order follows the dependency graph in this backlog.
- **Open question — Claude model**: `ontrack.config.ts` ships with a default model name in T-004; confirm before T-012 ships whether the default matches the key's allowed models.
- **Open question — git adapter dep**: T-007 allows `simple-git` (ergonomic) vs raw `execFile` (zero-dep). Implementation chooses and records a note.
- **Ownership zone enforcement**: no item may touch `.swarm/**` (framework is read-only except this project folder) or `.env` / `.env.example` outside T-003. Shared files that might tempt cross-editing: `package.json` (deps/scripts), `tsconfig.json`, `README.md` — coordinate via PM if more than one task needs to edit.
- **Parallelisation guidance for the Orchestrator**:
  - After T-001+T-002+T-003+T-004+T-005 land (foundation wave), T-006 / T-007 / T-008 / T-012 / T-020 can run in parallel — disjoint ownership zones.
  - T-014 / T-015 / T-016 are parallel-safe once T-005 and T-009 are done.
  - T-017 gates T-018 and T-019; T-019 gates T-023 and T-025; T-025 gates T-026.
  - T-010 and T-011 are on the MCP track and can proceed in parallel with the engine track after the foundation wave.
  - T-024 (demo) is the final assembly step before T-027 (README) and T-028 (e2e test).
