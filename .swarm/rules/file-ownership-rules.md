# File Ownership Rules

## Core policy
- Each task must define a primary ownership zone.
- Engineers should avoid edits outside their zone.
- Shared files require PM approval before edits.
- Backlog files are PM-owned.

## Conflict handling
If overlap is discovered:
1. Stop active edits outside owned zone.
2. Escalate to PM with impacted files and reason.
3. Wait for re-scoping or reassignment.

## Ownership zone format
```text
Ownership zone:
- Allowed: <paths/globs>
- Disallowed: <paths/globs>
- Shared (PM approval required): <paths/globs>
```
