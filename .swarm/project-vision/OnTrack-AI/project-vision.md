# Project Vision: OnTrack-AI

## Summary
Build a hackathon-scope, self-updating execution intelligence system that passively captures developer activity via MCP + git, uses Claude to reconstruct project state, continuously recomputes timelines, and explains deviations — delivered as a single TypeScript (Next.js 15) app with a CLI pipeline and a minimal web timeline view.

## Context
Teams miss timelines not for lack of effort but because tracking relies on manual, delayed, biased updates. The source PRD (`ontrack-ai.proposal.md`) defines OnTrack AI as a system that eliminates manual updates by consuming real activity signals (commits, PRs, IDE/MCP events), building an AI-derived ground truth of execution, and continuously recomputing delivery expectations.

This project delivers the **hackathon vertical slice** of that vision: one developer, one repo, one mock project plan, captured activity → AI-summarised changelog → execution understanding → dynamic timeline → deviation explanation → recommendations, viewable via both CLI and a minimal web UI. The Historical Intelligence Layer is in-scope at minimum-viable depth (store completed projects, surface one cross-project insight in the demo). Full Jira integration, multi-team scaling, and enterprise UI/UX are explicit non-goals.

The repo is effectively empty (`.swarm/` framework + this vision + `.env`). We start clean. The `.env` file provides the Anthropic API key as `ANTROPHIC_API_KEY` (spelling preserved from the sponsor-provided file).

## Outcomes
- **Passive capture**: a working MCP-based activity capture layer plus a git ingestion adapter that together produce a structured, timestamped activity stream for a target repo with zero manual input from the developer.
- **AI summarisation**: a Claude-backed pipeline that converts raw activity into a daily changelog describing what was worked on, what progressed, what changed, and any detectable blockers.
- **Execution understanding**: a module that maps captured activity onto a mock task list and produces per-task progress percentages, a running velocity metric, and a scope-change log.
- **Dynamic timeline**: a recomputation engine that takes planned tasks, actual velocity, scope deltas, and scripted disruptions (leave / downtime) and outputs an updated delivery estimate with a delay value (positive or negative).
- **Deviation explanation**: structured LLM-generated explanations of *why* the timeline moved, grounded only in captured evidence (no hallucinated causes), and a recommendations set (extend, reduce scope, reallocate, parallelise) each tied to a cited signal.
- **Unified timeline view**: a web UI page that renders current status (On-track / Off-track), the evolving timeline, and key events (scope changes, velocity shifts, blockers); plus a CLI that prints the same report as Markdown/JSON.
- **Historical intelligence (minimum viable)**: completed project snapshots persist to JSON on disk; at least one cross-project insight (e.g. "Tasks of type X took N% longer on average") is computed and surfaced in both the CLI and UI.
- **Demo-ready scenario**: a scripted scenario matching PRD §7 runs end-to-end deterministically against a synthetic overlay and produces the expected "delay + explanation + recommendation" output.
- **Test coverage on critical paths**: unit tests for the timeline engine, deviation detection prompt contract, activity normaliser, and historical-insight aggregator; integration test for the end-to-end demo scenario with the LLM mocked.

## Non-goals
- **No full Jira integration** — task data is a local JSON mock (`tasks.json`). Jira/Linear adapters are future work.
- **No enterprise dashboard** — only one timeline page; no auth, no multi-project switcher beyond a simple dropdown, no role-based views.
- **No multi-team scaling** — single project, single developer persona in the demo.
- **No production hardening** — no auth, no rate limiting, no observability stack, no CI beyond local `npm test`.
- **No database** — in-memory state with JSON snapshot files on disk is authoritative. No Postgres, no SQLite, no pgvector.
- **No Slack / Docs / Meetings integrations** — listed in PRD §11 as future; not in v1.
- **No real-time push** — the UI reads snapshots on refresh/poll; no WebSockets.
- **No custom model training** — Claude is the reasoning engine via API; no fine-tuning, no embeddings-based retrieval in v1 (Historical Intelligence does straight aggregation).
- **No mobile/responsive polish** — desktop-only minimal UI.
- **No i18n** — English-only.
- **No Azure OpenAI** — Anthropic API only for this project.

## Constraints
- **Language / runtime**: TypeScript on Node.js ≥ 20. Single package at repo root. `tsx` for dev scripts.
- **Framework**: Next.js 15 (App Router) as the single full-stack framework — API routes for backend surfaces, React Server Components + client components for UI. Rationale: one install, one dev server, leanest stack for CLI + UI + API in one codebase.
- **CLI**: invoked via `npm run <script>` entries calling `tsx` on files under `scripts/` or `src/cli/`. No heavy CLI framework; `commander` is acceptable if argv parsing grows.
- **Package manager**: `npm` (keep default; no pnpm/yarn switch for hackathon).
- **MCP**: use `@modelcontextprotocol/sdk` (official TS SDK). OnTrack AI exposes a **custom MCP server** that Cursor (or any MCP client) connects to — it receives tool calls / resource reads representing developer IDE activity. A client-side MCP adapter may also *consume* events from configured MCP servers (e.g. git, filesystem) for capture.
- **LLM**: Anthropic Claude via the `@anthropic-ai/sdk` package. Credential source: `ANTROPHIC_API_KEY` in `.env` / `.env.local` (sponsor-provided spelling preserved — do not rename).
- **State**: in-memory (Node process) with JSON snapshot files on disk under `data/` (gitignored) for replay, persistence across restarts, and historical intelligence storage. No DB driver dependencies.
- **Determinism for demo**: the demo scenario must run without hitting the live Anthropic API by default — provide a mocked/recorded Claude response path selectable via env var (`ONTRACK_LLM_MODE=mock|live`, default `mock` in tests, `live` in dev).
- **Testing**: `vitest` (consistent with sibling swarm project). Tests must not require network or a real repo beyond fixtures.
- **Secret hygiene**: no keys in committed files. `.env.example` is canonical; `.env` is gitignored.
- **File layout contract**: application code under `src/`, scripts under `scripts/`, fixtures under `fixtures/`, snapshots under `data/` (gitignored), tests colocated as `*.test.ts` or under `src/__tests__/`.
- **Timeline**: hackathon week. Each backlog item must be completable by one engineer in one bounded session.
- **No breaking changes to `.swarm/`**: only `.swarm/project-vision/OnTrack-AI/**` is writable by this project; all other `.swarm/**` files are read-only.

## Success criteria
- `npm run demo` runs the scripted hackathon scenario end-to-end against fixtures and prints a report where:
  - Planned delivery date is shown alongside the recomputed delivery date.
  - The delta is non-zero (delay detected) and is explained by **at least two distinct cited causes** (e.g. scope increase, velocity drop, leave).
  - At least one recommendation is emitted with a reference to the signal that motivated it.
- `npm run dev` launches the Next.js app and the `/` page renders the same report visually — status pill (On-track / Off-track), timeline block, events list, recommendations list.
- `npm test` passes with coverage on:
  - Timeline recomputation math (velocity, scope delta, disruption windows).
  - Activity normaliser (git commit → ActivityEvent; MCP event → ActivityEvent).
  - Deviation detection prompt contract (structured JSON output validated).
  - Historical insight aggregator (given N completed project snapshots, produces the expected pattern).
  - End-to-end demo integration test with LLM mocked.
- Historical intelligence: at least **one** cross-project insight is computed from at least two seeded completed-project snapshots and is visible in both CLI and UI output.
- No secret value is ever logged, committed, or included in snapshots.
- Repo root contains a `README.md` with: problem statement, 60-second quickstart (`npm i && cp .env.example .env && npm run demo`), architecture diagram (ASCII or Mermaid), and a "how the MCP capture works" section.
- The custom MCP server is runnable (`npm run mcp:server`) and a sample Cursor `mcp.json` entry is documented.
- The demo video / live walkthrough can be completed in under 5 minutes without leaving the terminal + browser.

## Stakeholders
- **Sponsor**: the user (hackathon participant). Final decision authority on scope and demo direction.
- **Judges**: hackathon audience. Need to understand the problem, solution, differentiator, and see the scripted scenario work live.
- **Future consumers** (out of scope): product teams, ops, non-technical knowledge workers — referenced only in vision, not delivered to.

## Key risks and unknowns
- **MCP scope ambiguity**: "MCP capture" can mean many things (Cursor's built-in MCP servers, a custom server, MCP client integration). v1 commits to **both** a custom MCP server (OnTrack receives IDE tool-call events) **and** a client-side adapter that consumes events from configured MCP servers. If time pressure hits, the custom server is the demo-critical path; client adapter is deferrable.
- **Claude rate limits / cost**: default to mocked LLM for tests and demos; live mode only for manual dev. Cap token usage per run with a hard limit in config.
- **Non-determinism of LLM outputs**: deviation explanations are LLM-generated. Tests assert *shape* (JSON contract, cited signals are real IDs) not exact wording. Recorded fixtures pin demo output.
- **Synthetic vs real activity**: a real repo's git history might not produce a clean "delay" signal in the hackathon window. The demo therefore overlays synthetic events (scope add, leave window) on top of a small real repo or a seeded fixture repo. This is an intentional design choice, not a gap.
- **Timeline math correctness**: velocity and ETA calculations are the core technical claim. Must be unit-tested with edge cases: zero activity days, overlapping scope changes, mid-project leave.
- **MCP SDK maturity**: the official TS SDK is still evolving. Pin a version; document the minimum tested version.
- **In-memory state loss on restart**: mitigated by JSON snapshots after each capture → process cycle. Snapshot I/O must be atomic (write tmp + rename) to survive crashes during demo.
- **Historical intelligence with low N**: with only 2–3 seeded projects, pattern detection is trivially overfit. v1 ships a single aggregation ("average overrun for task type X") with a disclaimer in the UI; richer analysis is explicitly future work.
- **Env var spelling**: `.env.example` uses `ANTROPHIC_API_KEY` (not `ANTHROPIC_API_KEY`). This is intentional per sponsor — the credentials loader must read this exact key.
- **Repo footprint**: Next.js 15 brings a significant install. Budget `node_modules` size and cold-install time in the quickstart doc.

## References
- `ontrack-ai.proposal.md` — source PRD.
- `.swarm/get-started.md`, `.swarm/rules/**`, `.swarm/roles/**`, `.swarm/playbooks/**` — framework contracts this project operates under.
- `.swarm/project-vision/US-EEIO-Itemisation-Mapping/project-vision.md` — sibling project, reference for vision structure and rigor.
- Anthropic TS SDK: `@anthropic-ai/sdk`.
- Model Context Protocol TS SDK: `@modelcontextprotocol/sdk`.
- Next.js 15 App Router docs.

## Architecture snapshot (hackathon target)
Single Next.js app at repo root. Logical modules under `src/`:

- `src/config/` — `ontrack.config.ts` (non-secret tunables: thresholds, LLM model, token caps, snapshot paths) + loader with shape validation.
- `src/credentials/` — `.env`-backed Anthropic key accessor; throws with named missing key.
- `src/capture/`
  - `mcp/server.ts` — custom MCP server exposing tools like `record_activity`, `record_blocker`, and resources for current project state. Consumed by Cursor via `mcp.json`.
  - `mcp/client.ts` — adapter that connects out to configured MCP servers and pulls events.
  - `git/ingest.ts` — git log → `ActivityEvent[]` via `simple-git` or `git log --pretty` subprocess.
  - `synthetic/overlay.ts` — loads scripted overlay events for deterministic demo.
  - `normalize.ts` — all sources → canonical `ActivityEvent` schema.
- `src/plan/`
  - `tasks.ts` — load `fixtures/tasks.json`, types for `Task`, `Project`.
  - `schema.ts` — Zod schemas for `ActivityEvent`, `Task`, `Project`, `TimelineState`.
- `src/engine/`
  - `velocity.ts` — rolling velocity from activity stream.
  - `progressMap.ts` — map activity → per-task progress %.
  - `scopeDelta.ts` — detect scope changes from task-list diffs.
  - `timeline.ts` — core recomputation: inputs (planned, velocity, scope, disruptions) → outputs (ETA, delay, events).
- `src/ai/`
  - `claude.ts` — Anthropic client wrapper with mock/live mode toggle, token cap, structured-output contract.
  - `prompts/summarise.ts`, `prompts/deviation.ts`, `prompts/recommend.ts` — versioned prompt templates.
  - `responses.ts` — JSON response validators (Zod).
- `src/history/`
  - `store.ts` — JSON snapshot read/write (atomic).
  - `insights.ts` — cross-project aggregation.
- `src/pipeline/run.ts` — orchestrates capture → normalise → understand → recompute → explain → recommend → snapshot.
- `src/cli/demo.ts`, `src/cli/run.ts`, `src/cli/mcpServer.ts` — CLI entrypoints wired into `package.json` scripts.
- `app/` (Next.js App Router)
  - `app/page.tsx` — Timeline View.
  - `app/api/pipeline/route.ts` — POST to trigger a pipeline run.
  - `app/api/state/route.ts` — GET latest snapshot.
  - `app/api/history/insights/route.ts` — GET cross-project insight.
- `fixtures/` — `tasks.json`, `activity.json`, `overlay.scenarios.json`, `recorded-claude-responses.json`.
- `data/` (gitignored) — runtime snapshots.
- `scripts/` — small dev utilities (seed, reset, record-llm).
- `__tests__/` or colocated `*.test.ts` — vitest suites.
- `README.md` — quickstart + architecture + MCP setup.

## Canonical schemas (informative, finalised in WS-1)
- `ActivityEvent`: `{ id, ts, source: "git"|"mcp"|"synthetic", actor, kind, payload, taskHint? }`
- `Task`: `{ id, title, type, estimateHours, dependsOn[], status, owner }`
- `Project`: `{ id, title, tasks: Task[], plannedStart, plannedEnd, disruptions: Disruption[] }`
- `TimelineState`: `{ projectId, asOf, velocity, scopeDelta, etaOriginal, etaRecomputed, delayDays, events, recommendations }`
- `ProjectSnapshot`: `{ project, finalState, completedAt }` — persisted for historical intelligence.
