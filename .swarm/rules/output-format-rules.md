# Output Format Rules

Keep outputs concise, deterministic, and parseable.

## PM output format
```markdown
## PM Update
- Objective:
- Selected work:
- Delegations:
  - <task-id> | owner | scope | ownership-zone
- Parallelization:
  - <yes/no + rationale>
- Risks:
- Backlog updates:
- Next checkpoint:
```

## Engineer output format
```markdown
## Engineer Task Report
- Task:
- Changes made:
  - <file>: <change>
- Validation:
  - <check>: <result>
- Risks / follow-ups:
```

## Reviewer output format
```markdown
## Reviewer Report
- Result: <approved|approved_with_followups|changes_requested>
- Findings:
- Required fixes:
- Follow-ups:
```
