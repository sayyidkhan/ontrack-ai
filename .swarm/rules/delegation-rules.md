# Delegation Rules

## Required task payload
Every delegated task must include:
- Title
- Objective
- Scope (in-scope / out-of-scope)
- Explicit owner
- File ownership zone
- Acceptance criteria
- Dependencies
- Expected output format

## When to parallelize
Parallelize when:
- ownership zones do not overlap
- dependency order is explicit
- tasks can be validated independently
- merge risk is low

## When not to parallelize
Do not parallelize when:
- tasks co-edit the same core files
- one task defines contracts needed by the others
- acceptance criteria rely on combined unfinished work
- blocker risk is high and unresolved

## Escalation rules
Escalate to PM immediately when:
- scope is unclear
- ownership overlaps
- dependency assumptions fail
- shared-file edits are required
- acceptance criteria conflict with project vision
