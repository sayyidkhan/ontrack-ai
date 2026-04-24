# Backlog: US-EEIO-Itemisation-Mapping

## Overview
Migration project: port the UrbanOS Case 2.2 / CASE_2.3 three-stage matching pipeline from Python Langflow custom nodes into a standalone TypeScript library under `backend/src/services/genai/`. This backlog is seeded by the sponsor before the Orchestrator takes over; it is comprehensive on purpose so the PM agent does not have to invent scope. Priorities: delivery of Stage 1/2/3 matching parity against `CASE_2.3.xlsm` with strong test coverage. No service wire-up. Stage 4 persistence and cloud ingestion are explicitly deferred.

**See also (enhancement, post-v1):** [goods_services_file_content v2 + swarm waves](enhancement-backlog-goods-services-v2.md) — table swap, allowlist, confidence→DB map, append-only persistence.

## Workstreams
- **WS-1: Scaffolding & config** — folder layout, `genai_config.json`, credential loading, dependency additions, module conventions.
- **WS-2: Shared utilities** — Excel I/O, header normalization, DataFrame helpers, cosine / RRF math, JSON parsing, logger.
- **WS-3: Azure adapters** — bulk embeddings REST client, chat completions client with concurrency and RPM pacing.
- **WS-4: Postgres adapter** — pg pool, vector + FTS query helpers for `ius.historical_purchase_items`.
- **WS-5: Stage 1 — Historical Matcher** — port of `df-hybrid-matcher.py`.
- **WS-6: Stage 2 — Reference Matcher** — port of `df-reference-matcher.py`.
- **WS-7: Stage 3 — Batch LLM Review** — port of `df-batch-llm-review.py`.
- **WS-8: Pipeline orchestration** — `runPipeline` entrypoint, execution report aggregation.
- **WS-9: Test harness & parity** — test framework, fixtures, golden files, unit + integration + Stage 1/2/3 matching tests.
- **WS-10: Documentation** — module `genai_config_docs.md`, ADR-style notes, contributor guide.
- **WS-11 (deferred): Stage 4 — SQL build + persistence** — port of `df-sql-builder.py` + `postgres-persistence.py` targeting `ius.goods_services_file_content`. Kept in backlog, not scheduled for v1.

## Ready

- ID: T-001
  Title: Create `genai` folder skeleton and module conventions
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: none
  Ownership zone:
  - Allowed: `backend/src/services/genai/**`
  - Disallowed: everything outside `backend/src/services/genai/**`
  Acceptance criteria:
  - Folder tree exists: `config/`, `credentials/`, `io/`, `azure/`, `db/`, `stages/`, `pipeline/`, `util/`, `test-dataset/`, `__tests__/`.
  - Each folder has a placeholder `index.ts` or `README.md` so structure is browsable.
  - No files outside `backend/src/services/genai/` are touched.

- ID: T-002
  Title: Add `genai_config.json` with full non-secret config schema
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/genai_config.json`, `backend/src/services/genai/config/**`
  Acceptance criteria:
  - File contains: `stage1.similarityThreshold=0.95`, `stage1.topK=5`, `stage1.rrfK=60`, `stage1.tableName="ius.historical_purchase_items"`, `stage2.referenceThreshold=0.85`, `stage2.referenceEmbeddingColumns`, `stage3.topKCandidates=5`, `stage3.maxConcurrentLlm=7`, `stage3.maxRpm=120`, `stage3.chatTemperature=0.0`, `stage3.chatMaxTokens=400`, `stage3.reviewStatusValue="REQUIRES_AGENT_REVIEW"`, `stage3.resolvedStatusValue="AGENT_REVIEWED"`, `embeddings.batchSize=16`, `embeddings.maxWorkers=5`, `embeddings.apiVersion="2023-05-15"`, `chat.apiVersion="2024-12-01-preview"`, `azureKeys.endpointKey="AZURE_ENDPOINT"`, `azureKeys.apiKeyKey="AZURE_CPTS_KEY"`, `azureKeys.embeddingDeploymentKey="AZURE_3LARGE_EMBEDDED_MODEL"`, `azureKeys.chatDeploymentKey="AZURE_GPT_DEPLOYMENT_NAME"`, `searchColumn`, `statusColumn="MAPPING_STATUS"`, `columnMappings.stage1`, `columnMappings.stage2`, `columnMappings.stage3`, `sheetNames.main` and `sheetNames.reference` as **1-based sheet indices** (default `1` and `2`).
  - No secret values present (no URLs with keys, no tokens).
  - Config loader module validates shape on load and throws on missing required fields.

- ID: T-003
  Title: Implement credentials loader backed by `.env` / `.env.local`
  Workstream: WS-1
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/credentials/**`
  Acceptance criteria:
  - Reads `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, `DB_SSL` plus the Azure key names declared in `genai_config.json` (`AZURE_ENDPOINT`, `AZURE_CPTS_KEY`, `AZURE_3LARGE_EMBEDDED_MODEL`, `AZURE_GPT_DEPLOYMENT_NAME`) from `process.env`.
  - Exposes typed accessors: `getPostgresConfig()`, `getAzureCredentials()`.
  - Throws a clear error when a required var is missing, naming the missing key.
  - Never logs or returns secret values in error messages.
  - Unit tests cover missing-var and present-var cases using env injection.

- ID: T-004
  Title: Choose and install test framework
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: none
  Ownership zone:
  - Allowed: `backend/package.json`, `backend/tsconfig.json` (test config only), `backend/src/services/genai/__tests__/**`, `backend/vitest.config.ts` or `backend/jest.config.ts`
  Acceptance criteria:
  - Either `vitest` or `jest` is installed as a devDependency with a decision note recorded in `backend/src/services/genai/genai_config_docs.md` (why).
  - `npm test` runs from `backend/` and executes a trivial smoke test in `backend/src/services/genai/__tests__/`.
  - Test runner tolerates TypeScript via existing `tsx` or its own transformer; does not break the existing `npm run dev` / `npm run build` scripts.

- ID: T-005
  Title: Implement Excel reader for `CASE_2.3.xlsm`
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/io/excel.ts`, related tests
  Acceptance criteria:
  - Function signature: `readWorkbook(path: string): { sheetName: string; rows: Record<string, unknown>[] }[]`.
  - Uses `xlsx` (already in deps). Reads all sheets, preserves original header names (including newlines, bilingual text).
  - Dates are returned as ISO strings, not Excel serials (or as a typed date — document the choice).
  - Helper `selectSheet(workbook, name)` resolves sheet name with whitespace/case tolerance.
  - Unit test reads the checked-in `CASE_2.3.xlsm` and asserts at least one row on the main sheet and on the reference sheet.

- ID: T-006
  Title: Implement header normalization and fuzzy column resolution
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/io/headers.ts`, tests
  Acceptance criteria:
  - `normalizeHeader(s)`: lowercases and removes all whitespace (`\s+`), matching Python `re.sub(r"\s+", "", s).lower()`.
  - `resolveColumn(row, requested)`: returns the actual key whose normalized form equals `normalizeHeader(requested)`, else `null`.
  - `resolveResultSheetColumn(row, requested)`: exact-or-prefix match, longest match wins when multiple candidates (ports the Python `_resolve_result_sheet_column` behaviour).
  - Unit tests cover: bilingual header with newline inside, ASCII header with trailing spaces, exact match precedence over prefix, longest-prefix win when two candidates.

- ID: T-007
  Title: Implement pure math helpers — cosine, RRF, L2 check
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/util/cosine.ts`, `backend/src/services/genai/util/rrf.ts`, tests
  Acceptance criteria:
  - `cosineSimilarity(a, b)`: dot product for L2-normalized vectors with optional explicit normalization path.
  - `reciprocalRankFusion(rankedLists, k=60)`: given one or more ranked arrays of IDs, returns `[{id, score}, ...]` sorted desc by fused score. Matches Python formula `score += 1 / (k + rank)` with 1-based ranks.
  - `assertNormalized(vec, tolerance)`: dev-time check used to gate "dot product = cosine" assumption.
  - Unit tests cover: known vector pairs, empty inputs, ties in RRF, single list RRF, multi-list RRF parity against hand-computed values.

- ID: T-008
  Title: Implement JSON response parser with fenced-block tolerance
  Workstream: WS-2
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/util/jsonParse.ts`, tests
  Acceptance criteria:
  - Ports Python `_parse_json_response`: strips ```` ```json ```` fences, finds first `{`, tolerates trailing prose after JSON, returns `null` on failure.
  - Unit tests: raw JSON, fenced JSON, JSON-with-prefix, JSON-with-trailing-garbage, malformed JSON → null.

- ID: T-009
  Title: Implement Azure OpenAI bulk embeddings client
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-003
  Ownership zone:
  - Allowed: `backend/src/services/genai/azure/embeddings.ts`, tests
  Acceptance criteria:
  - Function: `getEmbeddingsBulk(texts, {endpoint, apiKey, deployment, apiVersion, batchSize, maxWorkers})`.
  - POSTs to `{endpoint}/openai/deployments/{deployment}/embeddings?api-version=...` with `{input: batch}` body.
  - Respects `batchSize` and runs `maxWorkers` batches concurrently (use `p-limit` or a minimal semaphore; do not pull in heavy deps).
  - Preserves input order in the returned array.
  - Empty input returns `[]`.
  - Unit test mocks fetch and verifies: batching, order preservation, concurrency cap, error propagation.

- ID: T-010
  Title: Implement Azure OpenAI chat client with RPM pacing + `max_tokens` fallback
  Workstream: WS-3
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-003
  Ownership zone:
  - Allowed: `backend/src/services/genai/azure/chat.ts`, tests
  Acceptance criteria:
  - Function: `createChatClient({endpoint, apiKey, deployment, apiVersion, maxConcurrent, maxRpm, temperature, maxTokens})`.
  - Returns a `completeOne(messages)` helper that is semaphore-bounded and rate-limited (min interval = `60/maxRpm` seconds).
  - On Azure error mentioning `max_completion_tokens not supported` (mirror Python check), retries the request once with `max_completion_tokens` instead of `max_tokens`.
  - Uses the official `openai` SDK's `AzureOpenAI` client (new dep — justify in decision note).
  - Unit test mocks the SDK to verify: pacing enforced, concurrency cap, fallback path triggered on the specific error substring.

- ID: T-011
  Title: Implement Postgres pool + query helpers for Stage 1
  Workstream: WS-4
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-003
  Ownership zone:
  - Allowed: `backend/src/services/genai/db/pg.ts`, tests
  Acceptance criteria:
  - Creates a `pg` Pool from `getPostgresConfig()` results. Handles `DB_SSL` values `true`, `false`, `require`, `require_no_verify` (match `backend/src/env.ts` if present; otherwise document the mapping).
  - Helpers:
    - `vectorTopK(table, queryVec, topK)` — returns `{id, broad_category, us_eeio_name, similarity}` rows using `1 - (embedding <=> $1::vector)`.
    - `ftsTopK(table, text, topK)` — returns `{id, broad_category, us_eeio_name, fts_score}` using `plainto_tsquery('simple', $1)`.
    - `similarityById(table, queryVec, id)` — returns single cosine similarity.
  - All queries parameterized; `table` is validated against an allowlist (default `ius.historical_purchase_items`) to prevent injection.
  - Converts a `postgresql+psycopg2://...` URL to `postgresql://...` for node-postgres (mirrors Python fallback).
  - Unit tests use a pg mock to assert SQL shape and parameter binding.

- ID: T-012
  Title: Port Stage 1 — Historical Matcher (`df-hybrid-matcher.py`)
  Workstream: WS-5
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-002, T-005, T-006, T-007, T-009, T-011
  Ownership zone:
  - Allowed: `backend/src/services/genai/stages/stage1HistoricalMatcher.ts`, tests
  Acceptance criteria:
  - Function: `runStage1(rows, { config, credentials, deps })` → `{ rows, report }`.
  - Extracts unique non-empty search strings from the search column (resolved via `headers.ts`); bulk-embeds via `azure/embeddings.ts`.
  - For each row with a valid embedding: runs vector top-K and FTS top-K from `db/pg.ts`; applies RRF from `util/rrf.ts`; if winner has `similarity >= threshold`, writes target columns per `columnMappings.stage1` without overwriting non-blank existing values, sets `MAPPING_STATUS = HISTORICAL_MATCH_95`, sets `is_new_entry = false`.
  - If winner is below threshold or no results, leaves cells blank; reports item in low-confidence or no-results list.
  - Maintains `is_new_entry` derivation: `false` iff status begins with `HISTORICAL_MATCH_`.
  - Execution report matches Python text format (counts + sample of skipped items).
  - Unit tests with pg + fetch fully mocked assert: matched vs below-threshold vs no-results branches, RRF merge with overlapping vector/FTS IDs, non-overwrite behaviour on pre-filled cells, case/whitespace-insensitive header resolution.

- ID: T-013
  Title: Port Stage 2 — Reference Matcher (`df-reference-matcher.py`)
  Workstream: WS-6
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-002, T-005, T-006, T-007, T-009
  Ownership zone:
  - Allowed: `backend/src/services/genai/stages/stage2ReferenceMatcher.ts`, tests
  Acceptance criteria:
  - Function: `runStage2({ rows, refRows, config, credentials, deps })` → `{ rows, report }`.
  - Operates only on rows with empty `MAPPING_STATUS` (cache misses from Stage 1).
  - Builds composite reference embedding text from `referenceEmbeddingColumns` (labelled concatenation: `"US EEIO Name: ... Examples: ..."`).
  - Bulk-embeds both unique purchase strings and unique reference strings; computes cosine via dot product.
  - For each miss row: writes cosine score to `df_reference_matcher_confidence`; if `>= 0.85` sets `MAPPING_STATUS = REFERENCE_MATCH_85` and copies reference fields per `columnMappings.stage2` (with non-overwrite guard); else sets `MAPPING_STATUS = REQUIRES_AGENT_REVIEW`.
  - Throws clear error if any configured reference embedding column is missing from ref sheet.
  - Unit tests cover: skip-when-no-misses, above-threshold writeback, below-threshold escalation, missing reference column error, composite text assembly with empty fields.

- ID: T-014
  Title: Port Stage 3 — Batch LLM Review (`df-batch-llm-review.py`)
  Workstream: WS-7
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-002, T-005, T-006, T-007, T-008, T-009, T-010, T-013
  Ownership zone:
  - Allowed: `backend/src/services/genai/stages/stage3BatchLLMReview.ts`, tests
  Acceptance criteria:
  - Function: `runStage3({ rows, refRows, config, credentials, deps })` → `{ rows, resolvedRows, unresolvedRows, report }`.
  - Picks up rows whose status equals `reviewStatusValue` (`REQUIRES_AGENT_REVIEW`); status column header resolution tolerant (`MAPPING_STATUS` vs `Mapping_Status`).
  - For each stubborn row: top-K reference candidates by cosine; builds the same numbered candidate block and user message as the Python node; calls chat completion with `temperature`, `max_tokens`, fallback to `max_completion_tokens` on the specific error.
  - Parses JSON (via `util/jsonParse.ts`), validates `us_eeio_name` is verbatim in top-K candidates (case-insensitive match, canonicalized to the ref value).
  - On success: copies mapped fields from the canonical ref row; sets status to `AGENT_REVIEWED`; sets `df_llm_matcher_confidence` to the cosine score of the chosen candidate.
  - On failure: classifies into reason codes `no_embedding | no_candidates | bad_json | not_in_candidates | llm_error:<msg>`; leaves status as `REQUIRES_AGENT_REVIEW`.
  - Returns three row sets: full, resolved, unresolved — identical split semantics to Python.
  - Unit tests with mocked chat client cover each reason code plus the success path; assert concurrency cap and RPM pacing via a fake timer.

- ID: T-015
  Title: Implement pipeline orchestrator `runPipeline`
  Workstream: WS-8
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-012, T-013, T-014
  Ownership zone:
  - Allowed: `backend/src/services/genai/pipeline/runPipeline.ts`, tests
  Acceptance criteria:
  - Function: `runPipeline({ workbookPath, config, credentials, deps? })` → `{ rows, resolvedRows, unresolvedRows, reports: { stage1, stage2, stage3 } }`.
  - Loads workbook, extracts main sheet (`raw_df`) and reference sheet (`ref_df`) per `sheetNames` config.
  - Runs Stage 1 → Stage 2 → Stage 3 sequentially, carrying row array forward.
  - Surfaces any stage-level error with clear attribution (which stage, which row index if applicable).
  - Does not mutate caller-provided rows; operates on an internal copy.
  - Unit test mocks all three stage runners and asserts sequencing + error propagation.

- ID: T-016
  Title: Place test workbook and document test-dataset contract
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-001
  Ownership zone:
  - Allowed: `backend/src/services/genai/test-dataset/**`, related README snippet
  Acceptance criteria:
  - `CASE_2.3.xlsm` is present at `backend/src/services/genai/test-dataset/input/CASE_2.3.xlsm`.
  - `backend/src/services/genai/test-dataset/README.md` documents sheet names, required columns, size, and how to refresh.
  - A `.gitattributes` entry or note confirms the `.xlsm` is treated as binary.

- ID: T-017
  Title: Parity test — Stage 1 matching on `CASE_2.3.xlsm`
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-012, T-016
  Ownership zone:
  - Allowed: `backend/src/services/genai/__tests__/stage1.*`
  Acceptance criteria:
  - Reads the test workbook, builds a mocked pg client seeded with a small, deterministic set of `ius.historical_purchase_items` candidates (captured fixture) and a mocked embeddings client (deterministic fake vectors per input text).
  - Asserts: expected rows transition to `HISTORICAL_MATCH_95`, their target columns are populated from the matched DB row, `is_new_entry` is `false` for those rows, and the execution report counts match the fixture.
  - Asserts non-matching rows remain blank in status and target columns.

- ID: T-018
  Title: Parity test — Stage 2 matching on `CASE_2.3.xlsm`
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-013, T-016
  Ownership zone:
  - Allowed: `backend/src/services/genai/__tests__/stage2.*`
  Acceptance criteria:
  - Uses Stage 1-output fixture (rows with some already mapped, some blank) plus the actual `Reference` sheet from the test workbook.
  - Mocked embeddings client returns deterministic vectors crafted to produce known top matches for known purchase strings.
  - Asserts: rows whose best cosine ≥ 0.85 transition to `REFERENCE_MATCH_85` with correct writeback; rows below threshold transition to `REQUIRES_AGENT_REVIEW`; `df_reference_matcher_confidence` is populated for every processed row.

- ID: T-019
  Title: Parity test — Stage 3 matching on `CASE_2.3.xlsm`
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P1
  Dependencies: T-014, T-016
  Ownership zone:
  - Allowed: `backend/src/services/genai/__tests__/stage3.*`
  Acceptance criteria:
  - Uses Stage 2-output fixture with at least 3 rows marked `REQUIRES_AGENT_REVIEW`.
  - Mocked chat client returns pre-scripted JSON responses covering: valid pick inside candidates, valid pick mismatched in case, invalid pick outside candidates, malformed JSON, network/LLM error, token-param fallback path triggered once.
  - Asserts: resolved rows flip to `AGENT_REVIEWED` with correct writeback and `df_llm_matcher_confidence`; each failure class is represented in the unresolved bucket and in the report with its reason code.

- ID: T-020
  Title: Integration test — end-to-end `runPipeline` on the test workbook
  Workstream: WS-9
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-015, T-017, T-018, T-019
  Ownership zone:
  - Allowed: `backend/src/services/genai/__tests__/pipeline.*`
  Acceptance criteria:
  - Wires all three stages together with the shared mocks from T-017/18/19.
  - Asserts: final rows have one of `HISTORICAL_MATCH_95 | REFERENCE_MATCH_85 | AGENT_REVIEWED | REQUIRES_AGENT_REVIEW`; counts add up to total main-sheet rows minus blank-purchase rows.
  - Asserts execution reports are produced for each stage and combined into the final output.

- ID: T-021
  Title: Module `genai_config_docs.md` with usage, config reference, and migration map
  Workstream: WS-10
  Owner: unassigned
  Status: ready
  Priority: P2
  Dependencies: T-001, T-002
  Ownership zone:
  - Allowed: `backend/src/services/genai/genai_config_docs.md`
  Acceptance criteria:
  - Sections: overview, install/test, public API, config reference (every key in `genai_config.json` documented with type + default + origin), secrets checklist, Python-to-TS migration map (one row per Python node → TS module), known non-goals.
  - Contains a copy-paste "how to run tests" recipe.
  - Contains a "known gaps versus Python" section that is allowed to be empty but must exist.

## In Progress
_(empty at seed time)_

## Blocked

- ID: T-030
  Title: Capture Langflow golden output for `CASE_2.3.xlsm` to use as parity baseline
  Workstream: WS-9
  Owner: unassigned
  Status: blocked
  Priority: P2
  Dependencies: external — access to a working Langflow deployment running Case 2.2.3 on the same workbook
  Ownership zone:
  - Allowed: `backend/src/services/genai/test-dataset/**`
  Blocker: Requires sponsor to run the current Python flow against `CASE_2.3.xlsm` and export a JSON snapshot of `result_df_v3` (rows with status + filled columns). Without this, Stage 1 and Stage 2 test expectations are hand-authored from fixtures rather than observed outputs.
  Acceptance criteria:
  - A checked-in `test-dataset/CASE_2.3.golden.json` file exists with per-row expected status and filled target columns.
  - Documented note in `test-dataset/README.md` about when and how this file was generated.

- ID: T-031
  Title: Live Postgres / pgvector integration test for Stage 1
  Workstream: WS-4
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: external — a reachable dev Postgres with `pgvector` and seeded `ius.historical_purchase_items`
  Ownership zone:
  - Allowed: `backend/src/services/genai/__tests__/stage1.integration.*`
  Blocker: No dev DB credentials or seed procedure documented yet. Need sponsor decision on whether a Docker Compose fixture or a shared dev DB is used.
  Acceptance criteria:
  - Skipped by default; opt-in via env var (e.g. `GENAI_LIVE_DB=1`).
  - When enabled, hits a real DB and asserts at least one `HISTORICAL_MATCH_95` is produced for a known seeded string.

- ID: T-032
  Title: Live Azure OpenAI integration test for Stage 2 / Stage 3
  Workstream: WS-9
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: external — approved quota and creds in `.env.local`
  Ownership zone:
  - Allowed: `backend/src/services/genai/__tests__/stage3.live.*`
  Blocker: Needs sponsor sign-off on cost and which deployment names to target.
  Acceptance criteria:
  - Skipped by default; opt-in via `GENAI_LIVE_AZURE=1`.
  - Asserts shape-level contract (JSON parsed, closed-set respected) on a tiny sample — not exact strings.

- ID: T-040 (deferred)
  Title: Port Stage 4 — SQL build + Postgres persistence (`df-sql-builder.py` + `postgres-persistence.py`)
  Workstream: WS-11
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-015, sponsor decision to enable persistence
  Ownership zone:
  - Allowed: `backend/src/services/genai/stages/stage4Persist.ts`, `backend/src/services/genai/db/persist.ts`
  Blocker: Sponsor explicitly deferred wire-up and persistence from v1. Keeps the backlog item visible so it is not forgotten.
  Acceptance criteria:
  - Builds parameterized INSERT against `ius.goods_services_file_content` with the same field list as `insert_goods_services_file_content_from_df_template.sql`.
  - Derives `is_new_entry` from `MAPPING_STATUS` (startswith `HISTORICAL_MATCH_` → false).
  - Supports dry-run vs commit mode.
  - Unit tests only; no live DB write in v1.

- ID: T-041 (deferred)
  Title: Service wire-up (gRPC / REST handlers invoking `runPipeline`)
  Workstream: WS-8
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-015, separate scoping with sponsor
  Ownership zone:
  - Allowed: TBD at scoping time (expected: `backend/src/services/api/**`, `backend/src/grpc-server/**`, `backend/src/proto/**`).
  Blocker: Explicit non-goal in vision for v1. Kept in backlog.
  Acceptance criteria: TBD — defined when this item is activated.

- ID: T-042 (deferred)
  Title: Azure Files / cloud workbook ingestion adapter
  Workstream: WS-2
  Owner: unassigned
  Status: blocked
  Priority: P3
  Dependencies: T-005, separate scoping
  Blocker: v1 only reads local filesystem.
  Acceptance criteria: TBD.

## Review
_(empty)_

## Done
- **2026-04-23** — v1 library vertical slice on branch `pre-dev-sayyid`:
  - **T-001..T-016, T-021** — done (skeleton, config, credentials, I/O, utils, Azure, Postgres, all three stages, `runPipeline`, test dataset, `genai_config_docs.md`).
  - **T-004** — `vitest` + `npm test` in `backend/package.json`.
  - **T-009..T-011** — embeddings, chat, `db/pg` helpers with unit tests.
  - **T-012..T-015** — `runStage1`, `runStage2`, `runStage3`, `runPipeline` (+ `stageOverrides` for tests).
  - **T-020** — `__tests__/pipeline.test.ts` exercises orchestration with mocked stages and real workbook read.
  - **Parity (T-017, T-018, T-019)** — not split into separate `stage1/2/3` parity files; full CASE_2.3 row-level assertions with mocked Azure+pg remain a follow-up (T-030 golden file still blocked).

## Decisions / Notes
- **Scope gate**: v1 is library-only. No changes to existing `backend/src/services/api/**`, `backend/src/services/helper/**`, `backend/src/grpc-server/**`, or proto files. Enforced by Ownership zones on every ready item.
- **DataFrame strategy**: `Array<Record<string, unknown>>` with small typed helpers. No `danfojs` or pandas equivalent. Revisit if a concrete perf or ergonomics gap emerges.
- **Config split**: all non-secret tunables live in `backend/src/services/genai/genai_config.json`; all secrets live in `backend/.env` / `backend/.env.local` and are accessed only through `credentials/`.
- **Test framework choice**: **vitest** (T-004). Recorded in `backend/src/services/genai/genai_config_docs.md`.
- **New runtime deps expected**: `openai` (Azure chat client), optionally `p-limit` (concurrency). Anything else requires a ready-item acceptance note.
- **Closed-set invariant**: Stage 2 and Stage 3 writes must be verbatim values from the reference sheet. Treat violations as test failures.
- **Status column identity**: `MAPPING_STATUS` is the single logical status column; `Mapping_Status` and other casings must normalize to the same column. No duplicate empty status columns allowed in the output.
- **Stage 3 determinism**: LLM outputs are non-deterministic. Tests mock the chat client. Any future live test is opt-in and asserts only contract-level properties.
- **Parity target is behavioural**: byte-identical match against a Python golden is nice-to-have (see T-030) but not a hard gate. Gate is: every row ends with a valid status + correct closed-set value + populated confidence columns as specified.
- **Open question — golden file**: sponsor to decide whether T-030 is a prerequisite before T-017/18/19 merge. Default: hand-authored fixtures are acceptable.
- **Test runner**: `npm test` in `backend/package.json` runs `vitest run` (genai module tests are the primary consumer).
- **Open question — pg client extension**: confirm whether the target DB already has `pgvector` enabled for the user configured via `.env` / `.env.local`.
