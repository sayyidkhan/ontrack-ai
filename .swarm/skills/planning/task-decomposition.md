# Skill: Task Decomposition

## Purpose
Split larger work into small, parallel-safe tasks.

## Decomposition strategies
- Split by ownership zone (files/modules)
- Split by dependency boundary (producer before consumer)
- Split by concern (contracts, implementation, validation)

## Rules
- Keep tasks independently testable.
- Avoid tasks requiring constant cross-editing.
- Ensure each task has explicit acceptance criteria.
- Prefer smaller reviewable increments over large batches.

## Decomposition template
```markdown
- Task ID:
- Title:
- Objective:
- Scope:
- Owner:
- Ownership zone:
- Dependencies:
- Acceptance criteria:
```
