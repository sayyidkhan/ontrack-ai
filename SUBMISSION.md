# OnTrack AI — Hackathon Submission

> Self-updating execution intelligence for software teams. It passively captures developer activity, uses Claude to reconstruct what actually happened, continuously recomputes delivery timelines, and explains deviations with evidence-grounded recommendations.

---

## The problem we're solving

Teams miss deadlines not because people aren't working, but because **project tracking is broken**.

- Status updates are **manual, delayed, and biased**. By the time a "red" status reaches leadership, the slip already happened.
- Jira tickets, standups, and retros describe *intentions and narratives*, not the *real execution signal* sitting in commits, PRs, IDE actions, and design docs.
- When a timeline slips, nobody can reconstruct **why** with evidence — causes are guessed in retros, not traced to the activity that caused them.
- Each new project starts from zero. Lessons from past overruns (which task types blow up, which dependencies always slip) are trapped in memory, not data.

The cost is real: missed launches, avoidable firefighting, and eroded trust between engineering and the business.

## How we're solving it

OnTrack AI is a **passive execution intelligence layer** that removes the human from the status-reporting loop.

1. **Capture real activity, automatically.** A custom MCP server (plus a git ingestion adapter and an MCP client for external tools) listens to what the developer actually does — commits, IDE tool calls, scope changes, blockers — and normalises it into a canonical `ActivityEvent` stream. Zero manual updates.
2. **Reconstruct ground truth with Claude.** Claude summarises the raw activity stream into a daily changelog (what was worked on, what progressed, what changed, what's blocked), grounded only in the captured evidence.
3. **Recompute the timeline continuously.** A deterministic engine combines velocity, per-task progress, scope deltas, and scripted disruptions (leave, downtime) to produce an updated ETA and a delay value — positive or negative — every cycle.
4. **Explain deviations, don't just flag them.** Claude generates structured, cited explanations of *why* the timeline moved and produces recommendations (extend, reduce scope, reallocate, parallelise), each tied to a real activity ID. Anti-hallucination guards drop any cause or recommendation whose evidence IDs don't exist in the captured stream.
5. **Learn across projects.** Completed projects are snapshotted and fed into a cross-project insight aggregator — e.g. *"Auth-type tasks overrun estimates by 42% on average across your last 3 projects."* Surfaced in both CLI and UI.
6. **View it anywhere.** One Next.js app serves a web Timeline View (status pill, planned vs. recomputed ETA, events, recommendations, historical insights), an HTTP API, and a CLI (`npm run demo`, `npm run ontrack`) — all from the same codebase.

The demo scenario runs end-to-end in under 10 seconds, deterministically, with the LLM mocked via recorded responses — so judges see exactly the same story every time.

## Use of Genspark

Genspark was used as an AI super-agent / research partner throughout the hackathon:

- **Problem discovery & framing** — used Genspark to research the landscape of project-tracking pain points, existing tools (Jira, Linear, Shortcut), and where AI-native execution intelligence could credibly win.
- **Rapid ideation & scoping** — generated and stress-tested candidate architectures for the MCP + git capture pipeline, the deviation-detection prompt contract, and the historical intelligence aggregation approach.
- **Design validation** — cross-checked the structured-JSON output contracts for Claude (deviation causes must cite real activity IDs) against prior art to avoid hallucination pitfalls.
- **Demo narrative** — produced and refined the hackathon pitch, the problem statement, and the scripted PRD §7 demo scenario (scope-add + leave + downtime) used to guarantee a reproducible "delay + explanation + recommendation" story on stage.

> Edit this section with your specific Genspark prompts / artefacts if judges ask for evidence.

## Use of Claude

Claude (Anthropic `claude-sonnet-4-5` via `@anthropic-ai/sdk`) is the **reasoning brain** of OnTrack AI. It's wired in behind a thin client (`src/ai/claude.ts`) with a mock/live toggle, a hard per-call token cap, and strict Zod-validated structured outputs so the rest of the system can treat Claude as a typed function.

Three purpose-built prompt templates:

1. **`summarise`** — turns the raw `ActivityEvent[]` stream into a structured daily changelog: `{ changelog, worked_on, changed, blockers }`. This is the "what actually happened today" layer.
2. **`deviation`** — explains *why* the timeline moved. Every cause must cite one or more `evidence_activity_ids` drawn from the actual event list. Any cause citing an unknown ID is dropped before it ever reaches the user — hard anti-hallucination guard.
3. **`recommend`** — produces actionable recommendations (`extend`, `reduce_scope`, `reallocate`, `parallelize`), each tied to cited evidence. Same anti-hallucination guard applies.

Other design choices:

- **Mock-first**: default mode is `mock`, reading from `fixtures/recorded-claude-responses.json`. Tests and demos never hit the network; the scripted scenario is deterministic.
- **Live mode**: opt-in via `ONTRACK_LLM_MODE=live`, honours `ANTROPHIC_MODEL` env override, caps `max_tokens` and `temperature=0` for reproducibility.
- **Secret hygiene**: Claude prompt and response bodies are never logged — only length and mode. API key read from `ANTROPHIC_API_KEY` via a typed credentials accessor that throws on missing key.
- **Cost discipline**: prompt inputs are normalised and hashed into a deterministic `cacheKey`, so identical inputs reuse recorded responses.

Claude sits *between* deterministic engine outputs (velocity, scope delta, ETA) and the user-facing narrative — never the source of truth for numbers, always the source of truth for *why*.

## Technologies used

| Layer | Tech |
|---|---|
| Language / runtime | TypeScript, Node.js ≥ 20 |
| Framework | **Next.js 16 (App Router)** — single full-stack app: UI, API routes, and CLI in one repo |
| UI | React 19, Tailwind CSS 4 |
| AI reasoning | **Anthropic Claude** (`@anthropic-ai/sdk`, default model `claude-sonnet-4-5`) |
| Activity capture | **Model Context Protocol** (`@modelcontextprotocol/sdk`) — custom MCP server + client adapter |
| Git ingestion | `simple-git` |
| Validation / schemas | **Zod** (canonical schemas for `ActivityEvent`, `Task`, `Project`, `TimelineState`, `ProjectSnapshot`) |
| CLI | `commander` + `tsx` |
| Testing | `vitest` + `jsdom` + `@vitejs/plugin-react` |
| Storage | JSON snapshot files on disk (`data/`, gitignored) — no DB, atomic write-then-rename |
| Config / env | `dotenv`, typed `OntrackConfig` loader with Zod validation |
| AI tooling (dev) | **Genspark** (research, ideation, demo-narrative), **Claude** (reasoning) |

## Platform

**Web** (Next.js 15 App Router, desktop-optimised).

- `npm run dev` — launches the web UI at `http://localhost:3000`
- `/` — Timeline View: status pill (On-track / Off-track), planned vs. recomputed ETA, delay in days, events grouped by kind, recommendations, historical insight panel, and a **Run pipeline** button
- HTTP API: `POST /api/pipeline`, `GET /api/state`, `GET /api/history/insights`
- Also ships a CLI (`npm run demo`, `npm run ontrack`) and a custom MCP server (`npm run mcp:server`) — all from the same codebase

## Demo video

> Paste your demo video link here (YouTube / Loom / Google Drive).

**Link:** _TBD — record a <5 min walkthrough covering: (1) problem, (2) `npm run demo` end-to-end, (3) web UI Timeline View, (4) MCP server wired into Cursor, (5) historical insight line._
