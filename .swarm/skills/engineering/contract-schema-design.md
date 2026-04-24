# Skill: Contract Schema Design

## Purpose
Define clear, versionable contracts for inter-agent and runtime boundaries.

## Contract types
- Task payload
- Task result
- Agent handoff
- Orchestration status
- Adapter I/O

## Design rules
- Keep schemas explicit and minimal.
- Use stable field names and required/optional clarity.
- Include status enums and error shapes.
- Version contract changes.
- Validate at boundaries.

## Suggested schema sections
- `id` / `type`
- `version`
- `inputs`
- `outputs`
- `status`
- `errors`
- `meta`

## Validation checklist
- Producers and consumers agree on fields.
- Error paths are modeled, not implicit.
- Backward compatibility impact is documented.
