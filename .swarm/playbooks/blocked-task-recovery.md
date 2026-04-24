# Playbook: Blocked Task Recovery

## Steps
1. Classify blocker:
   - scope ambiguity
   - dependency unavailable
   - ownership conflict
   - environment/tooling issue
2. Choose action:
   - unblock
   - split task
   - reorder backlog
   - defer item
3. Update backlog with blocker details and decision.
4. Reassign alternative ready work if useful.

## Output template
```markdown
## Blocker Recovery Update
- Blocked task:
- Blocker class:
- Decision: <unblock|split|reorder|defer>
- Backlog updates:
- Alternative assignment:
- Next checkpoint:
```
