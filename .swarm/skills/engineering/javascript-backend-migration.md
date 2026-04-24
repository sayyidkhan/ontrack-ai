# Skill: JavaScript Backend Migration

## Migration principles
1. Preserve behavior first.
2. Improve design second.
3. Use explicit interfaces.
4. Deliver in small reviewable increments.

## Mapping guide
- Flow -> orchestrator or service
- Node -> function/module
- Tool call -> adapter
- Prompt logic -> prompt builder/template
- State -> explicit state/storage
- Output parser -> validation

## Execution approach
- Start with parity path for critical behavior.
- Introduce contracts before broad refactors.
- Keep migration slices independently testable.
- Document intentional parity gaps.

## Done criteria per slice
- Behavior parity validated for slice scope.
- Contracts defined and documented.
- Reviewer approval recorded.
