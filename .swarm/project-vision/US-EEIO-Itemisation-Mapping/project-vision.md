# Project Vision: US-EEIO-Itemisation-Mapping

## Summary
Migrate the Python Langflow-based US EEIO itemisation mapping pipeline (UrbanOS Case 2.2 / "CASE_2.3") from a Langflow flow graph into a standalone TypeScript library inside this backend, focused on end-to-end parity for Stage 1, Stage 2, and Stage 3 matching against a known test workbook.

## Context
Today, the US EEIO itemisation matching pipeline runs as a Langflow graph composed of custom Python nodes. A user uploads an Excel workbook (e.g. `CASE_2.3.xlsm`) containing a main transactions sheet and a reference sheet; the flow fills in the `US EEIO Name` column on the main sheet using a three-stage matching cascade:

1. **Stage 1 — Historical Cache Hit:** Bulk Azure OpenAI embeddings + a hybrid Vector + Full-Text Search lookup against a PostgreSQL table of previously mapped items (`ius.historical_purchase_items`), fused with Reciprocal Rank Fusion (RRF) at the application level. Rows whose top winner has cosine similarity `>= 0.95` are labelled `HISTORICAL_MATCH_95`.
2. **Stage 2 — Reference Cache Hit:** For rows Stage 1 did not fill, embed each unmapped purchase text and each reference row's composite text (concatenation of `US EEIO Name`, `Examples`, `US EEIO Category`, `US EEIO Description`, `Broad Category`), then take the best cosine match. If `>= 0.85`, label `REFERENCE_MATCH_85` and copy fields; otherwise label `REQUIRES_AGENT_REVIEW`.
3. **Stage 3 — Batch LLM Review:** For stubborn rows still marked `REQUIRES_AGENT_REVIEW`, retrieve top-K reference candidates by cosine similarity, ask Azure OpenAI chat completions (bounded parallel, non-agent) to pick exactly one candidate, and write back `AGENT_REVIEWED` with the selected fields.

The Python implementation depends on the Langflow runtime (`langflow.custom`, `langflow.schema.dataframe`), pandas, psycopg2, and a Langflow-provided credentials sub-flow. It is tightly coupled to Langflow's DataFrame type and UI-driven configuration. Operations want this logic to run natively inside the existing Node.js backend service so it can be triggered programmatically, unit-tested deterministically, and eventually exposed via the service's gRPC/REST surface — without requiring a Langflow deployment.

This project delivers the **migration as a library**. Wiring it into the wider service (gRPC handlers, REST endpoints, Stage 4 persistence) is explicitly deferred.

## Outcomes
- A self-contained TypeScript library under `backend/src/services/genai/` that performs Stage 1, Stage 2, and Stage 3 matching against a provided Excel workbook and produces a result equivalent to the Langflow output `result_df_v3`.
- A runnable pipeline entrypoint that takes a workbook path (e.g. `CASE_2.3.xlsm`), runs the three stages in sequence, and returns the enriched main-sheet rows plus per-stage execution reports.
- A `genai_config.json` file that centralises all non-secret generation parameters: thresholds, top-K, batch sizes, concurrency, Azure deployment names, schema locations, column mappings, status tokens.
- Secret credentials (Postgres connection, Azure OpenAI endpoint/key) are sourced from `backend/.env` or `backend/.env.local` only — never committed to the repo or to `genai_config.json`.
- A parity test suite that exercises Stage 1, Stage 2, and Stage 3 matching end-to-end using the checked-in workbook `backend/src/services/genai/test-dataset/input/CASE_2.3.xlsm`, plus targeted unit tests for deterministic sub-components (RRF fusion, cosine similarity, status transitions, column resolution).
- Documentation inside `backend/src/services/genai/` that describes the module's public API, how to run the tests, how to extend column mappings, and where each Python node's logic maps to the TypeScript code.

## Non-goals
- **No service wire-up**: no gRPC handlers, no REST endpoints, no Express routes, no changes to `src/index.ts` or the proto definitions. The library must be consumable programmatically but is not yet integrated.
- **No Stage 4 persistence in v1**: SQL build and write-back to `ius.goods_services_file_content` is tracked as a backlog item but is not required for the initial vertical slice.
- **No Azure Files / cloud blob ingestion**: the Python pipeline reads via an `azure-mounted-xlsx-reader` node. The JS version reads from the local filesystem only (the checked-in test workbook). Cloud ingestion is a follow-up.
- **No Langflow compatibility**: the TypeScript code does not need to be loadable or syncable back into Langflow. This is a clean-break port, not a bridge.
- **No new UI**: no changes to any frontend or Langflow UI.
- **No database schema changes**: the project consumes `ius.historical_purchase_items` as it exists today; it does not migrate, re-seed, or reshape that table.
- **No support for alternate workbooks yet**: the parity target is `CASE_2.3.xlsm` specifically. Generalising to other workbooks is a follow-up.
- **No prompt redesign**: Stage 3 reuses the existing business rules verbatim; improving prompt quality is out of scope.

## Constraints
- **Language / runtime**: TypeScript on Node.js, matching the existing backend (`backend/package.json` — CommonJS, Node >= 18, `tsx` for dev). No switch to ESM for this slice.
- **Dependencies already available**: `pg`, `xlsx`, `express`, `@grpc/grpc-js`, `dotenv`, `winston`. Prefer reuse. New dependencies should be justified; candidates include `openai` (Azure OpenAI SDK for chat), `p-limit` or equivalent for bounded concurrency, and a testing framework (`vitest` or `jest`) — pick one and stick with it.
- **Database**: PostgreSQL with the `pgvector` extension. Read-only during Stage 1 (SELECT against `ius.historical_purchase_items`). Table already has an `embedding vector(...)` column and a full-text-search `fts` column; the migration does not change this.
- **Secrets source**: `backend/.env` (Docker) and `backend/.env.local` (local dev) are authoritative. Load via the existing `dotenv` pattern or `--env-file=.env.local` as already used in the `dev` script. Never read or write credentials elsewhere.
- **Non-secret config**: `backend/src/services/genai/genai_config.json`. Versioned file, committed to the repo.
- **Azure OpenAI**: `text-embedding-3-large` for embeddings (L2-normalized, so cosine similarity = dot product), a chat deployment for Stage 3 (configurable). Must support both `max_tokens` and fallback to `max_completion_tokens` for newer chat deployments (mirrors Python behaviour).
- **Concurrency**: Stage 1 and 2 use bulk embedding with batched + parallel HTTP requests. Stage 3 uses bounded parallel chat completions with RPM spacing. Defaults mirror Python: batch size 16, 5 embedding workers, 7 concurrent chat calls, 120 RPM.
- **DataFrame representation**: plain `Array<Record<string, unknown>>` with small typed helpers. Do not introduce a full DataFrame library (`danfojs` etc.) unless a concrete need emerges.
- **Header matching**: Excel headers contain bilingual text, embedded whitespace, and newlines. Column resolution must normalize (collapse whitespace, lowercase) before comparing, and fall back to substring match — matching the Python helpers.
- **Closed-set output**: Stage 2 and Stage 3 must only write `US EEIO Name` values that exist verbatim in the reference sheet. No invention, no paraphrasing.
- **Status column tolerance**: `MAPPING_STATUS` vs `Mapping_Status` must resolve to the same column across stages; the library must not create duplicate status columns.
- **No breaking changes to backend**: the new folder must not alter existing routes, services, or build output until wire-up is separately scheduled.

## Success criteria
- Running the pipeline entrypoint with `backend/src/services/genai/test-dataset/input/CASE_2.3.xlsm` produces a result where:
  - Every row that Stage 1 resolves has `MAPPING_STATUS = HISTORICAL_MATCH_95` and populated target columns.
  - Every row that Stage 2 resolves has `MAPPING_STATUS = REFERENCE_MATCH_85` and a populated `df_reference_matcher_confidence` value.
  - Every row that Stage 3 resolves has `MAPPING_STATUS = AGENT_REVIEWED`, a populated `df_llm_matcher_confidence` value, and a `US EEIO Name` value that exists verbatim in the reference sheet.
  - Every row that ends up with `MAPPING_STATUS = REQUIRES_AGENT_REVIEW` has documented reasons in the execution report.
- Unit tests pass for: header normalization, RRF fusion scoring, cosine similarity, status-to-is_new_entry derivation, JSON response parsing (including fenced code blocks), and column-mapping resolution.
- Integration test passes end-to-end on `CASE_2.3.xlsm` with deterministic Stage 1/2 behaviour and Stage 3 mocked or recorded.
- `genai_config.json` fully describes thresholds (0.95, 0.85), top-K (5), RRF k (60), concurrency defaults, deployment name keys, column mappings, reference embedding column list, and status tokens — with no secret values inside.
- No new dependency is added that is not listed in the public design doc; added dependencies pass a security and licence check.
- No file outside `backend/src/services/genai/`, `backend/package.json` (for added deps), and the `.swarm/project-vision/US-EEIO-Itemisation-Mapping/` folder is modified.

## Stakeholders
- **Sponsor / primary consumer**: backend engineering team that will later wire the library into gRPC/REST handlers.
- **Downstream consumers**: the existing `helper` services in `backend/src/services/helper/` (e.g. `execute-goods-services-classification.ts`) will eventually call this library — but not in this project.
- **Operations**: whoever runs the pipeline against production workbooks once wire-up happens.
- **Data owners**: the team that maintains `ius.historical_purchase_items` and the US EEIO reference sheet.

## Key risks and unknowns
- **Parity validation**: there is no baseline JSON of "expected Stage 1/2/3 outputs" for `CASE_2.3.xlsm` checked in. We need to either capture a Langflow run's output as a golden file, or accept behavioural (rather than byte-identical) parity for Stage 3 (since LLM outputs are non-deterministic even at temperature 0).
- **Stage 3 non-determinism**: unlike Stage 1 and 2, Stage 3 depends on live Azure OpenAI chat responses. Tests must use either a mocked client (preferred) or recorded fixtures; assertions focus on *contract* (JSON shape, closed-set pick, writeback correctness) not exact wording.
- **pgvector availability**: Stage 1 tests that hit a real Postgres need a DB with pgvector and seed rows. Without that, Stage 1 integration tests must run against a mocked `pg` client. Need to decide test strategy early.
- **Embedding reproducibility**: Azure embeddings are treated as L2-normalized by the Python code (dot product = cosine). Must verify this assumption still holds for `text-embedding-3-large` in the target resource; otherwise cosine must be computed explicitly.
- **Column header drift**: `CASE_2.3.xlsm` headers contain bilingual text and embedded newlines. A seemingly small header change upstream silently routes writes to the wrong column. Normalization plus explicit "longest matching header wins" logic from Python must be ported faithfully.
- **Azure chat deployment compatibility**: some deployments reject `max_tokens` and require `max_completion_tokens`. Port must carry the same retry fallback.
- **Config secret leakage**: `genai_config.json` is committed — any accidental inclusion of keys must be caught by review. CI lint is a potential follow-up.
- **Scale / cost**: embedding the whole reference sheet on every run is cheap for one workbook, but future workbooks or batched jobs may warrant caching. Out of scope now but noted for backlog.
- **Chinese text handling**: purchase descriptions may be Chinese, English, or mixed. Tokenization and FTS behave differently for CJK; document any observed regressions versus the Python baseline.

## References
- `CASE_2.3.xlsm` test workbook — expected location: `backend/src/services/genai/test-dataset/input/CASE_2.3.xlsm`.
- `backend/.env` / `backend/.env.local` — source of `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, `DB_SSL`, and Azure OpenAI credentials.
- Target code folder (new, to be created): `backend/src/services/genai/`.
- Non-secret config (new, to be created): `backend/src/services/genai/genai_config.json`.
- Existing helper services (consumers for later wire-up, read-only during this project): `backend/src/services/helper/*.ts`, `backend/src/services/api/*.ts`.

## Architecture snapshot (JS target)
Logical modules expected inside `backend/src/services/genai/`:
- `config/` — `genai_config.json` + loader + schema validation.
- `credentials/` — `.env`-backed secret access (Postgres URL, Azure endpoint/key/deployments).
- `io/excel.ts` — read `.xlsm` / `.xlsx` workbook into per-sheet row arrays.
- `io/headers.ts` — header normalization and fuzzy resolution.
- `azure/embeddings.ts` — bulk Azure OpenAI embeddings via REST with batching + bounded concurrency.
- `azure/chat.ts` — Azure OpenAI chat client with semaphore + RPM pacing + `max_tokens` fallback.
- `db/pg.ts` — Postgres pool from env; query helpers for vector/FTS/similarity lookups.
- `stages/stage1HistoricalMatcher.ts` — port of `df-hybrid-matcher.py`.
- `stages/stage2ReferenceMatcher.ts` — port of `df-reference-matcher.py`.
- `stages/stage3BatchLLMReview.ts` — port of `df-batch-llm-review.py`.
- `pipeline/runPipeline.ts` — orchestrates stages 1 → 2 → 3, yields final rows + reports.
- `util/rrf.ts`, `util/cosine.ts`, `util/dataframe.ts`, `util/jsonParse.ts` — pure helpers.
- `test-dataset/` — `input/CASE_2.3.xlsm`, `output/` (local write tests), optional recorded fixtures.
- `__tests__/` — unit + integration tests.
- `genai_config_docs.md` — module-level usage + config + migration map.

Status tokens preserved verbatim from the Python implementation:
- `HISTORICAL_MATCH_95` — Stage 1 winner.
- `REFERENCE_MATCH_85` — Stage 2 winner.
- `REQUIRES_AGENT_REVIEW` — Stage 2 low-confidence, escalated to Stage 3.
- `AGENT_REVIEWED` — Stage 3 LLM winner.

Auxiliary columns preserved:
- `is_new_entry` — derived boolean, `false` iff status begins with `HISTORICAL_MATCH_`.
- `df_reference_matcher_confidence` — Stage 2 cosine score for the chosen reference row.
- `df_llm_matcher_confidence` — Stage 3 cosine score of the reference row the LLM picked.
