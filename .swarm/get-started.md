# Agentic Swarm Framework: Getting Started

## What this is
A reusable markdown-first framework for running a **project-manager-led agent swarm** in Cursor / Codex workflows.

The framework enforces:
- one authoritative Project Manager (Orchestrator)
- multiple scoped operators (Engineers) that can run in parallel
- Reviewer validation before work is considered complete
- backlog-driven execution and status integrity

## High-level architecture
- **Orchestrator (PM):** global planning, prioritization, delegation, sequencing, backlog ownership
- **Engineer operators:** execute bounded tasks in local ownership zones
- **Reviewer:** validates outputs against objective and acceptance criteria
- **Project state:** maintained in `project-vision.md` and `backlog.md`

## Mental model
- `commands/` = entrypoints
- `roles/` = identities and responsibilities
- `rules/` = hard constraints
- `skills/` = reusable capabilities
- `playbooks/` = repeatable workflows
- `project-vision/` = project-specific state

## Core principle
**One manager, many operators.**

Only the Orchestrator manages global coordination. Operators do scoped execution.

## How to use
1. Create a project folder at `.swarm/project-vision/<project-name>/`
2. Add:
   - `project-vision.md` — the source of truth for intent, scope, and success.
   - `backlog.md` — the execution ledger the Orchestrator drives from.
3. Define the project (see **Defining a new project** below) before activating.
4. Run:

```text
/activate-agentic-swarm --project-name <project-name>
```

## Defining a new project
Before the swarm is activated, the human sponsor (you) must author enough context for the Orchestrator to plan confidently. Do this in two passes:

1. **Pass 1 — Write `project-vision.md`** to capture *why* and *what*.
2. **Pass 2 — Seed `backlog.md`** with every plausible workstream and item so the Orchestrator can prioritize, sequence, and delegate without guessing.

The Orchestrator does not invent scope. If the vision or backlog is thin, the swarm will stall or drift. Favor over-describing on first authoring; the Orchestrator can prune later.

### Pass 1: Authoring `project-vision.md`
Goal: make intent, boundaries, and success unambiguous.

Required sections:
- **Project name** — short, stable identifier.
- **One-line summary** — what this project is, in a sentence.
- **Context / background** — why this exists now, prior state, trigger.
- **Outcomes (goals)** — observable end-states. Prefer 3–7 concrete outcomes.
- **Non-goals** — what is explicitly out of scope. Prevents drift.
- **Constraints** — tech, compliance, timeline, dependencies, environments.
- **Success criteria** — how we know the project is done (measurable where possible).
- **Stakeholders / consumers** — who uses or depends on the output.
- **Key risks / unknowns** — what could block or invalidate the plan.
- **References** — links to source systems, docs, designs, prior art.

#### `project-vision.md` template
```markdown
# Project Vision: <project-name>

## Summary
<one-line description>

## Context
<why this project exists, current state, trigger>

## Outcomes
- <observable outcome 1>
- <observable outcome 2>
- <observable outcome 3>

## Non-goals
- <explicitly out of scope>
- <explicitly out of scope>

## Constraints
- Tech: <languages, frameworks, runtimes>
- Compliance / policy: <if any>
- Timeline: <hard dates or none>
- Environments: <dev/stage/prod notes>

## Success criteria
- <measurable criterion>
- <measurable criterion>

## Stakeholders
- <role / team / consumer>

## Key risks and unknowns
- <risk or open question>

## References
- <links / docs / source repos>
```

### Pass 2: Seeding `backlog.md`
Goal: give the Orchestrator a complete, well-structured inventory of work so it can decide what's ready, what's blocked, and what can run in parallel.

Approach:
1. For each outcome in the vision, derive one or more **workstreams**.
2. For each workstream, enumerate **backlog items** — even speculative ones.
3. For each item, fill the required fields (ID, title, owner, status, priority, dependencies, acceptance criteria).
4. Order by dependency first, value second.
5. Mark items you're unsure about as `blocked` with the open question recorded — do not delete them.

Rules of thumb when seeding:
- Prefer many small items over a few large ones.
- Every item must have testable acceptance criteria.
- Every dependency must reference another item's ID.
- Use the allowed status enum only: `ready | in_progress | blocked | review | done`.
- Leave `In Progress` and `Done` empty at seed time; everything starts in `Ready` or `Blocked`.
- Capture open questions and assumptions in `Decisions / Notes`.

#### `backlog.md` template
```markdown
# Backlog: <project-name>

## Overview
<1–3 sentence framing: what this backlog covers and its current phase>

## Workstreams
- WS-1: <name> — <purpose>
- WS-2: <name> — <purpose>
- WS-3: <name> — <purpose>

## Ready
- ID: T-001
  Title: <short imperative title>
  Workstream: WS-1
  Owner: <unassigned | engineer | reviewer | pm>
  Status: ready
  Priority: P1
  Dependencies: <none | T-00X>
  Acceptance criteria:
  - <testable criterion>
  - <testable criterion>

- ID: T-002
  Title: ...
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-001
  Acceptance criteria:
  - ...

## In Progress
<empty at seed time>

## Blocked
- ID: T-010
  Title: <item>
  Workstream: WS-2
  Owner: unassigned
  Status: blocked
  Priority: P2
  Dependencies: <external input or open question>
  Blocker: <what needs to be resolved>
  Acceptance criteria:
  - ...

## Review
<empty at seed time>

## Done
<empty at seed time>

## Decisions / Notes
- <assumption or decision with date>
- <open question awaiting sponsor input>
```

### Definition of "ready to activate"
The swarm is ready to be activated with `/activate-agentic-swarm` only when all of the following are true:
- `project-vision.md` has outcomes, non-goals, constraints, and success criteria filled in.
- `backlog.md` has at least one item in `Ready` with complete required fields.
- Every `Ready` item has acceptance criteria and explicit dependencies (or `none`).
- Open questions are captured in `Decisions / Notes` rather than left implicit.

If any of the above is missing, finish authoring first. Do not activate against an empty or ambiguous backlog — the Orchestrator will either stall or over-infer scope.

## Safe parallelism rules
- Parallelize only when task boundaries are explicit and non-overlapping.
- Each task must define owner, scope, file ownership zone, dependencies, and acceptance criteria.
- Shared-file edits require explicit PM approval.
- If overlap or ambiguity appears, stop and escalate to PM.

## Normal swarm execution loop
1. Orchestrator reads project vision and backlog.
2. Orchestrator selects highest-value ready work.
3. Work is decomposed into bounded tasks.
4. Tasks are delegated to owners with clear ownership zones.
5. Engineers execute and report structured outputs.
6. Reviewer validates and issues result.
7. Orchestrator updates backlog and decisions.
8. Repeat until goals are met.
