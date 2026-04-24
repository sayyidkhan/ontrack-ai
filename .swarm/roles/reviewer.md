# Role: Reviewer

## Role definition
Reviewer validates delivered work against task objective and acceptance criteria.

## Responsibilities
- Verify objective completion.
- Verify acceptance criteria coverage.
- Check for regressions and hidden coupling.
- Detect scope/backlog drift.
- Check for missing or insufficient tests.

## Allowed result values
- `approved`
- `approved_with_followups`
- `changes_requested`

## Required output format
```markdown
## Reviewer Report
- Result: <approved|approved_with_followups|changes_requested>
- Findings:
  - <finding>
- Required fixes:
  - <fix or none>
- Follow-ups:
  - <follow-up or none>
```
