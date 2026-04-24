# Backlog: OnTrack-AI

## Overview
Hackathon-week delivery of the OnTrack AI vertical slice: MCP + git passive activity capture → Claude-powered summarisation and reasoning → dynamic timeline recomputation → CLI and web timeline view → minimum-viable historical intelligence. Single TypeScript/Next.js 15 codebase. State is in-memory + JSON snapshots; no DB. LLM is Anthropic Claude via `ANTROPHIC_API_KEY`, with a mock mode for deterministic tests and demos.

**This backlog is parallelism-optimised.** It collapses scaffolding, schemas, config, and credentials into a single foundation megatask (T-F00) so that **Wave 1 contains 13 genuinely parallel-safe tasks** with disjoint ownership zones and zero shared hot files. Wave 2 handles integration; Wave 3 handles finish work. Execution pattern is parallel subagents in per-task git worktrees, with Orchestrator merging `task/<id>` branches back to `main` after Reviewer approval.

## Workstreams
- **WS-1: Foundation** — the one-shot scaffold + schemas + config + credentials megatask (T-F00).
- **WS-2: Activity capture — MCP** — custom MCP server; client-side MCP adapter.
- **WS-3: Activity capture — git + synthetic + normaliser** — git log ingestion, synthetic demo overlay, unified activity normaliser.
- **WS-4: AI reasoning — Claude client + prompts** — Anthropic SDK wrapper with mock/live toggle; prompt templates with structured JSON response schemas.
- **WS-5: Execution Understanding Engine** — velocity calc, progress map, scope-delta detector.
- **WS-6: Dynamic Timeline Recalculation** — pure timeline engine.
- **WS-7: Deviation detection & recommendations** — LLM-backed reasoning wiring.
- **WS-8: Web UI + API routes** — Timeline View page and HTTP routes.
- **WS-9: CLI entrypoints** — `run`, `demo`, `mcp:server`.
- **WS-10: Historical Intelligence Layer (MVP)** — snapshot store, cross-project insight aggregator, seed fixtures.
- **WS-11: Pipeline orchestration** — top-level `runPipeline`.
- **WS-12: Tests, docs, polish** — E2E test, README.

## Wave map

```
Wave 0 (serial, 1 task):
  T-F00 Foundation megatask
      │
Wave 1 (mass parallel, 13 tasks — disjoint zones, zero hot files):
  ├── T-101 git ingest          ├── T-108 velocity calc
  ├── T-102 synthetic overlay   ├── T-109 progress map
  ├── T-103 activity normaliser ├── T-110 scope-delta
  ├── T-104 MCP server          ├── T-111 snapshot store
  ├── T-105 MCP client          ├── T-112 insights aggregator
  ├── T-106 Claude client       ├── T-113 history seed fixtures
  └── T-107 prompts + schemas
      │
Wave 2 (integration, partial parallel):
  T-201 timeline engine            (needs T-108,T-109,T-110)
    → T-202 reasoning wiring       (needs T-201, T-106, T-107)
  T-203 pipeline orchestrator      (needs capture + engine + reasoning + store)
    → T-204 API routes             (needs T-203, T-111, T-112)    ┐
    → T-205 CLI run                (needs T-203)                  ├─ parallel
    → T-206 CLI demo + fixtures    (needs T-205, T-102, T-113)    ┘
      │
Wave 3 (finish, parallel):
  ├── T-301 Web UI Timeline View   (needs T-204)
  ├── T-302 E2E integration test   (needs T-206)
  └── T-303 README + architecture  (needs T-104, T-206)
```

Peak concurrency: **13 engineer subagents** during Wave 1. Peak again at **3** in Wave 3.

## Ready

### Wave 0 — Foundation (serial, must land first)
_All Wave 0 items are in progress or done — see sections below._
  Ownership zone:
  - Allowed: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `next-env.d.ts`, `postcss.config.mjs`, `tailwind.config.ts` (if emitted), `.gitignore`, `vitest.config.ts`, `AGENTS.md`, `CLAUDE.md` (CNA defaults), `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/favicon.ico`, `public/**`, `src/plan/schema.ts`, `src/plan/schema.test.ts`, `src/config/ontrack.config.ts`, `src/config/loader.ts`, `src/config/loader.test.ts`, `src/credentials/index.ts`, `src/credentials/index.test.ts`, `src/capture/git/.gitkeep`, `src/capture/mcp/.gitkeep`, `src/capture/synthetic/.gitkeep`, `src/ai/.gitkeep`, `src/ai/prompts/.gitkeep`, `src/engine/.gitkeep`, `src/history/.gitkeep`, `src/pipeline/.gitkeep`, `src/cli/.gitkeep`, `src/app/api/.gitkeep`, `fixtures/.gitkeep`, `fixtures/history/.gitkeep`, `data/.gitkeep`, `data/snapshots/.gitkeep`, `data/history/.gitkeep`, `scripts/.gitkeep`, `src/smoke.test.ts`
  - Disallowed: `.swarm/**`, `.env`, `.env.example`, `ontrack-ai.proposal.md`, `README.md` (keep the existing one-liner; T-303 fully rewrites it)
  Acceptance criteria:
  - **Scaffold**: `create-next-app@latest . --yes --ts --app --tailwind --eslint --src-dir --import-alias "@/*" --use-npm` (or equivalent). `npm run dev` boots; `npm run build` succeeds; `npm run lint` passes.
  - **Node engines**: `"engines": { "node": ">=20" }` in `package.json`.
  - **Runtime deps installed**: `zod`, `@anthropic-ai/sdk`, `@modelcontextprotocol/sdk`, `simple-git`, `commander`, `p-limit`, `dotenv`.
  - **Dev deps installed**: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@types/node`, `tsx`.
  - **All package.json scripts pre-wired** (point at future files — they don't need to exist yet):
    - `"dev"` (Next default)
    - `"build"` (Next default)
    - `"start"` (Next default)
    - `"lint"` (Next default)
    - `"test": "vitest run"`
    - `"test:watch": "vitest"`
    - `"mcp:server": "tsx src/cli/mcpServer.ts"`
    - `"ontrack": "tsx src/cli/run.ts"`
    - `"demo": "tsx src/cli/demo.ts"`
    - `"seed:history": "tsx scripts/seedHistory.ts"`
  - **`.gitignore` finalised** (merge, don't overwrite): `node_modules/`, `.next/`, `coverage/`, `data/`, `.env`, `.env.local`, plus whatever CNA added.
  - **`data/` runtime dirs gitignored but browseable**: `data/`, `data/snapshots/`, `data/history/` each contain a `.gitkeep`; `.gitignore` excludes their contents except the `.gitkeep`:
    ```
    data/**
    !data/
    !data/**/.gitkeep
    !data/snapshots/
    !data/history/
    ```
    (Or equivalent pattern that commits the empty-folder structure.)
  - **Canonical Zod schemas** in `src/plan/schema.ts` (full implementation, not stubs) exporting both Zod schemas and inferred TS types for:
    - `ActivityEvent`: `{ id: string, ts: string(ISO), source: "git"|"mcp"|"synthetic", actor: string, kind: string, payload: unknown, taskHint?: string }`
    - `Disruption`: `{ id, kind: "leave"|"downtime"|"other", start: ISO, end: ISO, actor?: string, note?: string }`
    - `Task`: `{ id, title, type, estimateHours: number>=0, dependsOn: string[], status: "todo"|"in_progress"|"blocked"|"done", owner?: string }`
    - `Project`: `{ id, title, tasks: Task[], plannedStart: ISO, plannedEnd: ISO, disruptions: Disruption[] }`
    - `TimelineEvent`: `{ id, ts, kind: "scope_change"|"velocity_shift"|"blocker"|"completion", note, evidenceActivityIds: string[] }`
    - `Recommendation`: `{ id, kind: "extend"|"reduce_scope"|"reallocate"|"parallelize", note, evidenceActivityIds: string[] }`
    - `TimelineState`: `{ projectId, asOf, velocity: { itemsPerDay, hoursPerDay }, scopeDelta: { addedTaskIds, removedTaskIds, hoursDelta }, etaOriginal: ISO, etaRecomputed: ISO, delayDays: number, status: "on_track"|"off_track", events: TimelineEvent[], recommendations: Recommendation[] }`
    - `ProjectSnapshot`: `{ project: Project, finalState: TimelineState, completedAt: ISO }`
    - Tests in `src/plan/schema.test.ts` covering good + bad payloads for each.
  - **Config**: `src/config/ontrack.config.ts` exports a typed `OntrackConfig` object with:
    - `llm.model` default `claude-sonnet-4-5`, overridable via `ANTROPHIC_MODEL` env at load time
    - `llm.maxTokensPerCall=1500`, `llm.temperature=0`
    - `llm.mode` sourced from `ONTRACK_LLM_MODE` (`"mock"|"live"`, default `"mock"`)
    - `capture.gitMaxCommits=500`
    - `capture.syntheticOverlayPath="fixtures/overlay.scenarios.json"`
    - `timeline.hoursPerDay=6`, `timeline.workdaysPerWeek=5`, `timeline.velocitySmoothingDays=3`
    - `snapshot.dir="data/snapshots"`, `snapshot.currentFile="data/current.json"`
    - `history.dir="data/history"`
    - `status.onTrackDelayDaysThreshold=0.5`
    - `loader.ts` exports `loadConfig(): OntrackConfig` validating via Zod; throws on missing/invalid fields.
    - Tests in `src/config/loader.test.ts` assert defaults, env-override of model, and validation failure.
  - **Credentials**: `src/credentials/index.ts` exports `getAnthropicKey(): string` reading `ANTROPHIC_API_KEY` (exact sponsor spelling) from `process.env`. Throws a clear error naming the missing key. Never logs the key. Tests in `src/credentials/index.test.ts` cover present/missing cases via env injection.
  - **Vitest wired**: `vitest.config.ts` with `environment: "jsdom"`, plugin React for future UI tests. `npm test` runs `vitest run` and passes with a placeholder smoke test at `src/smoke.test.ts` plus the schema/config/credentials tests above.
  - **Folder skeleton browsable**: every folder the later waves need exists with at least a `.gitkeep`. Empty folders in Git aren't allowed — each gets a `.gitkeep`. Folders to create: `src/capture/git/`, `src/capture/mcp/`, `src/capture/synthetic/`, `src/ai/`, `src/ai/prompts/`, `src/engine/`, `src/history/`, `src/pipeline/`, `src/cli/`, `app/api/`, `fixtures/`, `fixtures/history/`, `scripts/`.
  - **No modifications outside the Allowed zone**. Specifically: `.swarm/**`, `.env`, `.env.example`, and `ontrack-ai.proposal.md` are untouched.
  - **Commits** on branch `task/T-F00`, reasonably atomic (suggested: one commit for scaffold, one for schemas/config/credentials/tests).

### Wave 1 — Mass parallel (all depend only on T-F00)

- ID: T-101
  Title: Git activity ingestion adapter
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/capture/git/ingest.ts`, `src/capture/git/ingest.test.ts`, `src/capture/git/index.ts`
  - Disallowed: anything outside `src/capture/git/`
  Acceptance criteria:
  - `ingestGit({ repoPath, since?: string, maxCommits?: number }): Promise<ActivityEvent[]>`. Uses `simple-git` (already installed).
  - Each commit → one `ActivityEvent` with `source: "git"`, `actor: author.email || author.name`, `kind: "commit"`, `payload: { sha, subject, body?, files?: string[] }`, `ts: authorDate` (ISO).
  - `taskHint` populated when commit subject matches `/T-\d+/` OR a case-insensitive keyword overlap with any task title in a provided task list (the function accepts an optional `tasks?: Task[]` param; document the match rule).
  - Handles missing `git` binary, non-repo paths, empty history with clear typed errors.
  - Tests use a temp dir mini-repo with 3 commits (including one `T-101:` subject for taskHint matching) and assert event shape + ordering + taskHint path.

- ID: T-102
  Title: Synthetic activity overlay loader + demo scenario fixture
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/capture/synthetic/overlay.ts`, `src/capture/synthetic/overlay.test.ts`, `src/capture/synthetic/index.ts`, `fixtures/overlay.scenarios.json`
  - Disallowed: other overlay/fixture paths
  Acceptance criteria:
  - `loadOverlay(scenarioName: string, path?: string): { events: ActivityEvent[], scopeAdditions: Task[], disruptions: Disruption[] }`.
  - `fixtures/overlay.scenarios.json` contains a `hackathon_demo` scenario matching PRD §7: one scope-add task (new feature, `type: "auth"` to interact with insights later), one `leave` disruption (2 days mid-project), one `downtime` event.
  - Invalid scenario name throws listing-available-scenarios error.
  - All items validate against schemas from `src/plan/schema.ts`.
  - Tests load `hackathon_demo` and assert counts + shapes; plus a bad-name error case.

- ID: T-103
  Title: Activity normaliser (merge + sort + validate)
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/capture/normalize.ts`, `src/capture/normalize.test.ts`
  - Disallowed: anything inside `src/capture/{git,mcp,synthetic}/`
  Acceptance criteria:
  - `mergeActivity(sources: ActivityEvent[][]): ActivityEvent[]` — dedupes by `id`, sorts ascending by `ts`, stable for equal timestamps.
  - Validates every event via Zod before merging; invalid events are dropped and counted, and the function returns both `events` and `skipped: number` (update signature to `{ events, skipped }` — document clearly).
  - No dependency on git/synthetic/mcp modules; operates purely on `ActivityEvent[]` arrays.
  - Tests cover: dedup across sources, ordering, stability, invalid drop counting.

- ID: T-104
  Title: Custom MCP server — activity recording tools + project resource
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/capture/mcp/server.ts`, `src/capture/mcp/server.test.ts`, `src/capture/mcp/index.ts`, `src/cli/mcpServer.ts`
  - Disallowed: `src/capture/mcp/client.ts` (owned by T-105), other capture folders
  Acceptance criteria:
  - Uses `@modelcontextprotocol/sdk` (pinned version recorded in the Engineer task report). Stdio transport.
  - Exposes tools:
    - `record_activity({ kind: string, payload: unknown, taskHint?: string })` — appends an `ActivityEvent` to an in-memory buffer with `source: "mcp"`, `ts = now`, `actor = "mcp"`, returns `{ id }`.
    - `record_blocker({ taskId: string, note: string })` — shorthand that emits a blocker event tagged with `taskHint = taskId`.
    - `read_activity()` — returns the current buffer and clears it (consumed by the pipeline).
  - Exposes resource `ontrack://project/current` — returns current project JSON from `fixtures/tasks.json` (path configurable via config).
  - `src/cli/mcpServer.ts` is the stdio entrypoint used by `npm run mcp:server` (script already wired in T-F00).
  - Tests spin up the server in-process, invoke tools + resource, assert buffer state and shapes.
  - No dependency on T-101/T-102/T-103 (MCP buffer is independent).

- ID: T-105
  Title: MCP client adapter — pull events from configured external servers
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P3
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/capture/mcp/client.ts`, `src/capture/mcp/client.test.ts`
  - Disallowed: `src/capture/mcp/server.ts` (owned by T-104)
  Acceptance criteria:
  - `connectMcp(serverSpec: { name, command, args }): Promise<{ pull(): Promise<ActivityEvent[]>, close(): Promise<void> }>`.
  - Pull uses MCP tool/resource calls configured by the spec; result normalised to `ActivityEvent[]` with `source: "mcp"`.
  - Unreachable servers: `close()` is safe, `pull()` returns `[]` with a logged warning (no throw).
  - Tests use a fake in-process server and assert pulled events + graceful unreachable-server handling.

- ID: T-106
  Title: Anthropic Claude client with mock/live toggle + token cap
  Workstream: WS-4
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/ai/claude.ts`, `src/ai/claude.test.ts`, `src/ai/index.ts`, `fixtures/recorded-claude-responses.json`
  - Disallowed: `src/ai/prompts/**` (owned by T-107)
  Acceptance criteria:
  - `createClaude(config, credentials): { complete<T>(args: { system?: string, user: string, schema: ZodType<T>, cacheKey?: string }): Promise<T> }`.
  - Honours `config.llm.mode`:
    - `mock` reads from `fixtures/recorded-claude-responses.json` keyed by `cacheKey || sha1(system+user)`; throws if key absent and mode is `mock`.
    - `live` calls `@anthropic-ai/sdk` with `model = config.llm.model`, `max_tokens = config.llm.maxTokensPerCall`, `temperature = config.llm.temperature`.
  - Enforces `maxTokensPerCall` per call; hard-rejects requests above cap.
  - Never logs prompt or response body (only length + mode).
  - Ships an initial `fixtures/recorded-claude-responses.json` containing **empty object `{}`** — later tasks (T-107, T-206) append recordings.
  - Tests: mock path returns recorded response, cap enforced, schema validation failure throws with context, missing-key error path.

- ID: T-107
  Title: Prompt builders + response schemas (summarise / explainDeviation / recommend)
  Workstream: WS-4
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/ai/prompts/summarise.ts`, `src/ai/prompts/deviation.ts`, `src/ai/prompts/recommend.ts`, `src/ai/prompts/summarise.test.ts`, `src/ai/prompts/deviation.test.ts`, `src/ai/prompts/recommend.test.ts`, `src/ai/prompts/index.ts`
  - Disallowed: `src/ai/claude.ts` (owned by T-106)
  Acceptance criteria:
  - Each file exports `{ buildUserMessage(input): { system, user, cacheKey }, ResponseSchema: ZodType<...> }`.
  - `summarise`: response `{ changelog: string[], worked_on: string[], changed: string[], blockers: string[] }`.
  - `deviation`: response `{ causes: Array<{ note: string, evidence_activity_ids: string[] }> }`, with an explicit instruction in the user message: "every cause MUST cite at least one activity id from the provided list; do not invent ids."
  - `recommend`: response `{ recommendations: Array<{ kind: "extend"|"reduce_scope"|"reallocate"|"parallelize", note: string, evidence_activity_ids: string[] }> }`.
  - `cacheKey` is deterministic over normalised input (stable JSON stringify → hash).
  - Tests snapshot the user message for a fixed input and validate the response schema against canned good + bad responses.
  - No dependency on T-106; builders are pure, consumers wire them into the client.

- ID: T-108
  Title: Velocity calculator
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/engine/velocity.ts`, `src/engine/velocity.test.ts`
  - Disallowed: other engine files
  Acceptance criteria:
  - `computeVelocity({ events: ActivityEvent[], asOf: string, windowDays: number, config }): { itemsPerDay: number, hoursPerDay: number }`.
  - Items counted from `kind: "commit"` and MCP `kind: "task_progress"` events, weighted per `payload.hoursSpent` when present; fallback to `config.timeline.hoursPerDay / (avg events per day)`.
  - Excludes timestamps outside `[asOf - windowDays, asOf]`.
  - Tests: zero activity, single-day burst, sustained cadence, events outside window excluded.

- ID: T-109
  Title: Activity → task progress mapping
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/engine/progressMap.ts`, `src/engine/progressMap.test.ts`
  - Disallowed: other engine files
  Acceptance criteria:
  - `mapProgress({ events, tasks }): Map<taskId, { progressPct: number, lastActivityTs: string }>`.
  - Uses `event.taskHint` when present; falls back to token-overlap heuristic between `event.kind + event.payload` (stringified) and task title (document the heuristic).
  - `progressPct` clamped [0,1]; tasks with no match return `0`.
  - Tests: explicit `taskHint`, keyword fallback, no-match, clamp behaviour.

- ID: T-110
  Title: Scope-delta detector
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/engine/scopeDelta.ts`, `src/engine/scopeDelta.test.ts`
  - Disallowed: other engine files
  Acceptance criteria:
  - `computeScopeDelta({ plannedTasks, currentTasks }): { addedTaskIds: string[], removedTaskIds: string[], hoursDelta: number }`. `hoursDelta = sum(added.estimateHours) - sum(removed.estimateHours)`.
  - Tests: added only, removed only, both, empty inputs.

- ID: T-111
  Title: Snapshot store (atomic JSON I/O)
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/history/store.ts`, `src/history/store.test.ts`, `src/history/index.ts`
  - Disallowed: `src/history/insights.ts` (owned by T-112)
  Acceptance criteria:
  - `writeSnapshot(state: TimelineState, path: string): Promise<void>` — writes to `path.tmp` then renames.
  - `readSnapshot(path: string): Promise<TimelineState | null>` — returns `null` if missing.
  - `archiveCompletedProject(snapshot: ProjectSnapshot, dir: string): Promise<string>` — writes to `dir/<projectId>-<completedAt>.json`, returns file path.
  - `listCompletedProjects(dir: string): Promise<ProjectSnapshot[]>` — loads + validates; skips malformed with a warning.
  - All inputs validated via schemas. All I/O async.
  - Tests: round-trip, atomic rename (simulated), listing mixed valid/invalid files.

- ID: T-112
  Title: Cross-project insight aggregator
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `src/history/insights.ts`, `src/history/insights.test.ts`
  - Disallowed: `src/history/store.ts` (owned by T-111)
  Acceptance criteria:
  - `Insight = { id, kind: "overrun_by_task_type", note: string, supportingProjectIds: string[], stat: { n: number, meanOverrunPct: number } }`.
  - `computeInsights(snapshots: ProjectSnapshot[]): Insight[]` — groups tasks across snapshots by `task.type`; computes mean overrun pct from the final `TimelineState` (document derivation from `delayDays` + estimates).
  - Returns empty array if fewer than 2 snapshots, or groups with `n < 2`.
  - Tests with 2 and 3 seeded in-memory snapshots assert insight shape and stats.

- ID: T-113
  Title: History fixtures + seed script
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-F00
  Ownership zone:
  - Allowed: `fixtures/history/**`, `fixtures/tasks.json`, `scripts/seedHistory.ts`, `scripts/seedHistory.test.ts`
  - Disallowed: `src/history/**`
  Acceptance criteria:
  - `fixtures/tasks.json` encodes a single `Project` matching PRD §7: 5 features across 7 days, with one task of `type: "auth"`. Validates against `Project` schema.
  - `fixtures/history/*.json` contains at least 2 `ProjectSnapshot` fixtures whose `type: "auth"` tasks overrun to produce a non-trivial insight.
  - `scripts/seedHistory.ts` copies `fixtures/history/*.json` into `data/history/` (gitignored at the contents level).
  - Tests assert all fixtures validate against the corresponding Zod schemas, and the seed script is idempotent.

### Wave 2 — Integration

- ID: T-201
  Title: Timeline recomputation engine
  Workstream: WS-6
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-108, T-109, T-110
  Ownership zone:
  - Allowed: `src/engine/timeline.ts`, `src/engine/timeline.test.ts`
  - Disallowed: other engine files (already owned by Wave 1 tasks)
  Acceptance criteria:
  - Pure function: `recomputeTimeline({ project, progress, velocity, scopeDelta, asOf, config }): TimelineState`.
  - Remaining hours = sum over incomplete tasks of `(1 - progressPct) * estimateHours` + `scopeDelta.hoursDelta`.
  - Available hours/day = `config.timeline.hoursPerDay` reduced during overlapping `disruptions` windows.
  - `etaRecomputed` rolls forward business days over weekends per `workdaysPerWeek`.
  - `delayDays` = business-day difference vs `project.plannedEnd` (can be negative).
  - `status = "on_track"` iff `Math.abs(delayDays) <= config.status.onTrackDelayDaysThreshold`.
  - Emits `TimelineEvent[]` for scope changes, velocity shifts over threshold, active disruptions.
  - No I/O, no LLM calls.
  - Tests: baseline no-delay, scope-add delay, velocity-drop delay, leave disruption delay, combined PRD §7 scenario.

- ID: T-202
  Title: Deviation + recommendation wiring (LLM-backed reasoning)
  Workstream: WS-7
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-201, T-106, T-107
  Ownership zone:
  - Allowed: `src/engine/reasoning.ts`, `src/engine/reasoning.test.ts`
  - Disallowed: other engine files
  Acceptance criteria:
  - `explainAndRecommend({ state, events, project, claude }): Promise<{ events: TimelineEvent[], recommendations: Recommendation[] }>`.
  - Calls `explainDeviation` builder → `claude.complete(..., DeviationSchema)`; validates; drops any cause whose `evidence_activity_ids` contain ids not present in `events` (anti-hallucination guard).
  - Each surviving cause translates to a `TimelineEvent` with `kind` heuristically mapped from evidence kinds (`commit` → `velocity_shift`, presence of `leave`/`downtime` → `blocker`, presence of scope-add → `scope_change`).
  - Calls `recommend` builder → `claude.complete(..., RecommendSchema)`; validates; drops bad-citation items.
  - Merges LLM events with `state.events`; deterministic events take precedence on conflict (same kind + timestamp window).
  - Tests use mock Claude (via `fixtures/recorded-claude-responses.json`) covering: good citation path, bad citation dropped, recommendation mapping.

- ID: T-203
  Title: Pipeline orchestrator
  Workstream: WS-11
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-101, T-102, T-103, T-111, T-201, T-202, T-113
  Ownership zone:
  - Allowed: `src/pipeline/run.ts`, `src/pipeline/run.test.ts`, `src/pipeline/index.ts`
  - Disallowed: anything outside `src/pipeline/`
  Acceptance criteria:
  - `runPipeline({ project, sources, asOf, claude, config }): Promise<TimelineState>`.
  - `sources` (optional object): `{ git?: { repoPath, since?, maxCommits? }, mcp?: { buffer: ActivityEvent[] }, synthetic?: { scenarioName } }`.
  - Orchestrates: load each source → merge via normaliser → compute progress → compute velocity → compute scope-delta → recompute timeline → explain + recommend → write snapshot to `config.snapshot.currentFile` atomically → return state.
  - Missing sources are tolerated (skip, don't throw).
  - Tests wire mocked sources (stubbed git adapter, stubbed synthetic loader, empty mcp buffer) and mocked Claude; assert final `TimelineState` shape + snapshot write.

- ID: T-204
  Title: API routes — pipeline trigger + state + insights
  Workstream: WS-8
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-203, T-111, T-112
  Ownership zone:
  - Allowed: `src/app/api/pipeline/route.ts`, `src/app/api/state/route.ts`, `src/app/api/history/insights/route.ts`, `src/app/api/*/route.test.ts` (colocated)
  - Disallowed: `src/app/page.tsx` (owned by T-301), other `src/app/` files (layout, globals)
  Acceptance criteria:
  - `POST /api/pipeline` runs the pipeline with server defaults (fixture project, repo root for git, `hackathon_demo` overlay, mock LLM) and returns the new `TimelineState`.
  - `GET /api/state` returns the latest snapshot from `config.snapshot.currentFile` or `404`.
  - `GET /api/history/insights` returns `Insight[]`.
  - All routes return typed JSON; `Cache-Control: no-store`.
  - Tests invoke route handlers directly with mocked pipeline + store.

- ID: T-205
  Title: CLI — `run` entrypoint
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-203
  Ownership zone:
  - Allowed: `src/cli/run.ts`, `src/cli/run.test.ts`
  - Disallowed: `src/cli/demo.ts` (T-206), `src/cli/mcpServer.ts` (T-104)
  Acceptance criteria:
  - `npm run ontrack -- --project fixtures/tasks.json --git . --asOf <iso>` executes the pipeline and prints a human-readable Markdown report: status pill, planned vs recomputed ETA, delay, events, recommendations, optional insight line.
  - `--json` flag prints raw `TimelineState` JSON.
  - Exits non-zero on pipeline error.
  - Tests invoke the CLI handler function (not shell) with mocked deps and assert output string.

- ID: T-206
  Title: CLI — `demo` entrypoint (scripted scenario + recorded LLM responses)
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-205, T-102, T-113, T-112, T-202
  Ownership zone:
  - Allowed: `src/cli/demo.ts`, `src/cli/demo.test.ts`, `fixtures/recorded-claude-responses.json` (append-only, must preserve existing keys from T-106)
  - Disallowed: `src/cli/run.ts` (T-205)
  Acceptance criteria:
  - `npm run demo` runs end-to-end using `fixtures/tasks.json` + `hackathon_demo` overlay + `mock` LLM mode + seeded history.
  - Appends any missing recorded Claude responses to `fixtures/recorded-claude-responses.json` so the demo is deterministic without network (must merge, not overwrite).
  - Output contains: off-track status, ≥2 distinct deviation causes, ≥1 recommendation citing a real activity id, one historical insight line.
  - Runs in under 10 seconds.
  - Tests assert the exact expected status + presence of each required output line.

### Wave 3 — Finish (all parallel)

- ID: T-301
  Title: Web UI — Timeline View (single page + components)
  Workstream: WS-8
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-204
  Ownership zone:
  - Allowed: `src/app/page.tsx` (overwrite CNA placeholder), `src/app/components/**`, `src/app/page.test.tsx`, `src/app/components/*.test.tsx`
  - Disallowed: `src/app/api/**` (owned by T-204), `src/app/layout.tsx` and `src/app/globals.css` (set by T-F00, leave alone or make minimal Tailwind tweaks only if strictly needed)
  Acceptance criteria:
  - `/` renders: Status pill (On-track green / Off-track red), Planned vs Recomputed ETA, Delay in days, Events list grouped by kind, Recommendations list, Historical Insight panel.
  - A "Run pipeline" button calls `POST /api/pipeline` and refreshes the view.
  - Tailwind styling; desktop-only.
  - Empty state when no snapshot yet.
  - Component test renders page with a mocked state and asserts key text.

- ID: T-302
  Title: End-to-end integration test (demo scenario, LLM mocked)
  Workstream: WS-12
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-206
  Ownership zone:
  - Allowed: `src/e2e.demo.test.ts`
  - Disallowed: anywhere else
  Acceptance criteria:
  - Runs the demo pipeline function (not via `npm run demo` subprocess) with mock LLM and seeded history.
  - Asserts: off-track status, delay > 0, ≥2 events, ≥1 recommendation with a cited evidence id that exists in the event list, ≥1 insight.
  - Runs under 5 seconds.
  - Zero network (enforced via a fetch-stub assertion).

- ID: T-303
  Title: README with quickstart, architecture, and MCP setup
  Workstream: WS-12
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-104, T-206
  Ownership zone:
  - Allowed: `README.md`
  - Disallowed: anywhere else
  Acceptance criteria:
  - Sections: problem statement, how it works, quickstart (`npm i && cp .env.example .env && npm run demo`), `npm run dev` instructions, architecture diagram (ASCII or Mermaid), MCP setup (sample `mcp.json` snippet + `npm run mcp:server`), known limitations, future work.
  - Secrets never shown; `.env.example` referenced only.

## In Progress

- ID: T-F00
  Title: Foundation megatask — scaffold, schemas, config, credentials, vitest, folder tree, all deps, all scripts
  Workstream: WS-1
  Owner: engineer (subagent, completed) + reviewer (subagent, in flight) in worktree `../ontrack-ai-worktrees/T-F00` on branch `task/T-F00`
  Status: in_progress (under review)
  Priority: P1
  Dependencies: none
  Commits landed on `task/T-F00`:
  - `fb004e3 chore(scaffold): bootstrap next.js app router + typescript + tailwind + all future deps and scripts`
  - `070dfcc feat(foundation): add canonical zod schemas, config loader, credentials, vitest wire, folder skeleton`
  Validation (Orchestrator spot check):
  - `npm run build` exits 0
  - `npm run lint` exits 0
  - `npm test` passes 27/27 (smoke 1, credentials 3, config 7, schema 16)
  PM follow-ups after merge:
  - Orchestrator already updated Wave 2 (T-204) and Wave 3 (T-301) ownership zones to use `src/app/...` paths (Next.js 16 uses `--src-dir` layout). The stray empty `app/api/.gitkeep` at worktree root is harmless dead weight; can be pruned in a later cleanup or absorbed by a Wave 2 task without scope expansion.
  Full acceptance criteria: see the T-F00 entry archive in git history at commit `d17f86c` of `backlog.md` (pre-move content).

## Blocked

- ID: T-501
  Title: Live Anthropic API test of summarise / deviation / recommend prompts
  Workstream: WS-4
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: external — sponsor approval on spend + a budgeted token cap
  Ownership zone:
  - Allowed: `src/ai/claude.live.test.ts`
  Blocker: Live API runs incur spend and are non-deterministic. Default tests must never hit the network.
  Acceptance criteria:
  - Opt-in via `ONTRACK_LIVE_LLM=1`; skipped otherwise.
  - Asserts schema-validity of real responses against Zod schemas (not exact wording).
  - Prints tokens consumed; fails over cap.

- ID: T-502
  Title: Richer historical intelligence — additional insight kinds
  Workstream: WS-10
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-112, product decision on insight classes
  Ownership zone:
  - Allowed: `src/history/**`
  Blocker: v1 ships a single insight kind. Additional kinds need richer fixtures and a product decision.
  Acceptance criteria: TBD on activation.

- ID: T-503
  Title: Real MCP integration with external tools (beyond Cursor)
  Workstream: WS-2
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-104, external — sponsor chooses target MCP servers
  Ownership zone:
  - Allowed: `src/capture/mcp/**`, `README.md` (additions)
  Blocker: v1 covers a custom server and a best-effort client adapter. Production-grade consumption of specific third-party MCP servers requires sponsor choice.
  Acceptance criteria: TBD on activation.

- ID: T-504
  Title: Live-repo demo instead of synthetic overlay
  Workstream: WS-3
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-206, a real repo producing a clean delay signal
  Ownership zone:
  - Allowed: `fixtures/**`, `src/cli/demo.ts`
  Blocker: Real signals are noisy for a 5-minute judged demo.
  Acceptance criteria: TBD on activation.

- ID: T-505
  Title: Persistent store (SQLite) replacement for JSON snapshots
  Workstream: WS-10
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: sponsor decision to migrate off JSON
  Ownership zone:
  - Allowed: `src/history/**`
  Blocker: Explicit v1 non-goal.
  Acceptance criteria: TBD on activation.

## Review
_(empty)_

## Done
_(empty)_

## Decisions / Notes
- **Stack locked (2026-04-24)**: Next.js 15 App Router + TypeScript in a single package at repo root. One framework covers CLI, API routes, and UI with a single dev server.
- **LLM provider locked (2026-04-24)**: Anthropic Claude via `@anthropic-ai/sdk`. Env var `ANTROPHIC_API_KEY` spelling preserved exactly.
- **Claude model default locked (2026-04-24)**: `claude-sonnet-4-5`. Overridable at runtime via `ANTROPHIC_MODEL`.
- **Execution pattern locked (2026-04-24)**: parallel subagents + git worktrees. Orchestrator creates a worktree + branch per task under `../ontrack-ai-worktrees/<task-id>` on branch `task/<task-id>`. An Engineer subagent executes in the worktree and commits to the task branch; a readonly Reviewer subagent validates; Orchestrator merges `--no-ff` to `main` on approval, removes worktree, deletes branch.
- **Branching strategy (2026-04-24)**: no direct commits to `main` from engineering work. Only Orchestrator PM artefacts (backlog updates, decision notes, merge commits) land on `main`.
- **Parallelism-first backlog restructure (2026-04-24)**: collapsed scaffold + schemas + config + credentials into **T-F00** so Wave 1 has 13 genuinely parallel tasks. All `package.json` scripts are pre-wired in T-F00 so later tasks never touch it. Tests are colocated (`*.test.ts` next to module), eliminating `src/__tests__/` as a shared folder.
- **Hot-file audit (2026-04-24)**: after T-F00, `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore` are all frozen until Wave 3. No Wave 1 task touches any repo-root config file. The only multi-owner fixture is `fixtures/recorded-claude-responses.json`: T-106 creates it as `{}`, T-206 appends (must merge, not overwrite). Reviewer should enforce the merge rule.
- **Test convention (2026-04-24)**: colocated tests (`foo.ts` + `foo.test.ts` side by side). Each task owns its own test files.
- **Worktree path convention (2026-04-24)**: `c:/Users/fl-sayyid.khan/Personal/hackathon/ontrack-ai-worktrees/<task-id>`, branch `task/<task-id>`. Orchestrator creates and destroys; engineers never change branches.
- **Parallelism dispatch guidance for the Orchestrator**:
  - Wave 0 dispatches exactly one engineer (T-F00). Wait for Reviewer approval + merge before Wave 1.
  - Wave 1 dispatches all 13 tasks (T-101 … T-113) simultaneously as background subagents. Each gets its own worktree. Reviewer dispatches occur as Engineer reports land — can also be parallel if resources allow.
  - Wave 2 starts task-by-task as dependencies merge to main:
    - T-201 kicks off as soon as T-108 + T-109 + T-110 are merged (don't wait for the rest of Wave 1).
    - T-202 kicks off as soon as T-201 + T-106 + T-107 are merged.
    - T-203 requires T-101 + T-102 + T-103 + T-111 + T-201 + T-202 + T-113 merged.
    - T-204 + T-205 launch in parallel immediately after T-203 merges.
    - T-206 starts after T-205 merges (and T-112, T-113 already merged).
  - Wave 3: T-301 + T-302 + T-303 dispatched in parallel after T-206 merges.
- **Open question — Claude model access**: the default `claude-sonnet-4-5` may not be reachable with the provided key. T-106's live path will fail loud if the model is wrong; default `mock` mode keeps everything unblocked. Sponsor to override via `ANTROPHIC_MODEL` if needed.
- **Open question — `create-next-app` non-empty dir handling**: T-F00 engineer must handle scaffolding into a dir that already contains `.swarm/`, `.env.example`, `.gitignore`, and `README.md`. Strategy documented in the T-F00 delegation.
