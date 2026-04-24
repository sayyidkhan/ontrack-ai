# Skill: Langflow to JavaScript Migration

## Migration sequence
1. Inventory flows, nodes, prompts, tools, outputs.
2. Identify runtime behavior and dependencies.
3. Map artifacts to backend primitives.
4. Implement smallest viable parity path.
5. Add validation for behavior parity.
6. Document parity gaps and follow-ups.

## Artifact inventory checklist
- Flow IDs and entrypoints
- Node responsibilities
- Prompt templates and variables
- Tool integrations and credentials model
- Output parsers and expected schema

## Delivery guidance
- Start with one end-to-end vertical slice.
- Keep adapters isolated from orchestration core.
- Validate before broad expansion.
