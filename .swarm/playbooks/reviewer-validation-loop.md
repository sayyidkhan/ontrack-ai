# Playbook: Reviewer Validation Loop

## Steps
1. Read task intent and acceptance criteria.
2. Inspect delivered changes.
3. Verify acceptance criteria.
4. Identify regressions or drift.
5. Issue result: `approved`, `approved_with_followups`, or `changes_requested`.

## Report format
```markdown
## Reviewer Report
- Result:
- Findings:
- Required fixes:
- Follow-ups:
```
