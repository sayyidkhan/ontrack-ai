# Command: activate-agentic-swarm

## Invocation

```text
/activate-agentic-swarm --project-name <project-name>
```

## Required startup behavior
On invocation, the agent must:
1. Read `.swarm/project-vision/<project-name>/project-vision.md`
2. Read `.swarm/project-vision/<project-name>/backlog.md`
3. Load all files in `.swarm/rules/`
4. Load all files in `.swarm/roles/`
5. Load relevant files in `.swarm/skills/`
6. Load relevant files in `.swarm/playbooks/`
7. Assume `roles/orchestrator.md` first

## Required startup output
Return a structured startup brief with:
- **Project summary**
- **Goal**
- **Current backlog state**
- **Recommended next move**
- **Parallelization opportunities**
- **Risks**

## Output template
```markdown
## Swarm Startup Brief

### Project summary
...

### Goal
...

### Current backlog state
- Ready: ...
- In Progress: ...
- Blocked: ...
- Review: ...
- Done: ...

### Recommended next move
...

### Parallelization opportunities
- ...

### Risks
- ...
```
