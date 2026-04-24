# Enhancement backlog: `ius.goods_services_file_content_v2` + 3-stage alignment

## Overview
The **`ius.goods_services_file_content_v2`** table is created in PostgreSQL (DDL: `backend/src/services/genai/db/goods_services_file_content_v2.sql`). This backlog tracks **code** work to: (1) use **v2** for **Stage 1** hybrid search instead of `ius.historical_purchase_items`, (2) keep **Stage 2 / 3** behaviour while ensuring **confidence** columns line up for persistence, and (3) add **persistence** (append-only INSERT, embedding+vector write path) and **refactors** (naming, docs, tests).

**Product decisions (locked):**
- Stage 1 search is **global** (no `file_id` filter in vector/FTS).
- Status when Stage 1 wins: **`HISTORICAL_MATCH_95`** (unchanged label).
- DB writes: **append-only** INSERT; duplicates allowed; **`id`** is the row key.
- **`broad_category`** kept on the row.
- **Confidence:** sheet columns map to `confidence_history` (S1), `confidence_matrix` (S2), `confidence_llm` (S3) — see SQL comments in the DDL.

## Workstreams (agent swarm)
Use **parallel owners** on disjoint paths; merge in dependency order. **Orchestrator** merges to `main` / integration branch after each wave’s review.

| Track | Focus | Main paths |
|-------|--------|------------|
| **V2-A: DB read path** | Allowlist, `vectorTopK` / `similarityById` / `ftsTopK` contracts for nullable `embedding` on v2 | `backend/src/services/genai/db/pg.ts`, `__tests__/pg.test.ts` |
| **V2-B: Config & Stage 1** | `genai_config.json` + loader defaults, Stage 1 table name, tests | `genai_config.json`, `config/loader.ts`, `stages/stage1HistoricalMatcher.ts`, `__tests__/config.loader.test.ts` |
| **V2-C: Stage 2/3 + export** | Confirm confidence columns; `resultExport.database.tableName` → v2; dry-run + future INSERT shape | `pipeline/resultExport.ts`, `genai_config.json`, `genai_config_docs.md` |
| **V2-D: Persistence (Stage 4 light)** | Append-only INSERT from pipeline rows, `file_id` from `RunPipelineOptions`, pre-insert embedding; Excel `-` for `embedding` | `pipeline/runPipeline.ts`, new `persistence/*` or `db/insert*.ts` |

**Wave order**
1. **Wave 0** (foundation): V2-A + V2-B — no Stage 4 yet.
2. **Wave 1** (export alignment): V2-C — point dry-run and docs at v2.
3. **Wave 2** (persistence): V2-D — INSERT path behind flag / `dryRun: false` when ready.

## Ready (Wave 0)

- **ID: V2-001**  
  **Title:** Expand genai `DEFAULT_TABLE_ALLOWLIST` and add `WHERE embedding IS NOT NULL` to vector search  
  **Workstream:** V2-A  
  **Status:** done  
  **Priority:** P1  
  **Dependencies:** none (DB DDL already applied)  
  **Acceptance criteria:**
  - `assertAllowedTableName` allows `ius.goods_services_file_content_v2` (via allowlist that includes v2; keep historical in list or replace per config—**config-driven table** already passed into helpers).
  - `vectorTopK` and `similarityById` SQL include `AND embedding IS NOT NULL` (or equivalent) so rows pending backfill do not break ordering or return null similarity confusions.
  - `pg.test.ts` updated to assert the new `WHERE` fragment where applicable.
  - `ftsTopK` unchanged or documented: FTS can still return rows with null `embedding`; Stage 1 code already handles missing similarity for fused candidates.

- **ID: V2-002**  
  **Title:** Point Stage 1 at `ius.goods_services_file_content_v2` in `genai_config.json`  
  **Workstream:** V2-B  
  **Status:** done  
  **Priority:** P1  
  **Dependencies:** V2-001  
  **Acceptance criteria:**
  - `stage1.tableName` and `stage1.tableAllowlist[0]` reference `ius.goods_services_file_content_v2`.
  - `loadConfig()` tests in `config.loader.test.ts` expect the new table name.
  - No change to `historicalStatusValue` / sheet column contract beyond existing `historyConfidenceColumn`.

## Ready (Wave 1)

- **ID: V2-010**  
  **Title:** Default `resultExport.database.tableName` to v2; align docs  
  **Workstream:** V2-C  
  **Status:** done  
  **Priority:** P2  
  **Dependencies:** V2-002  
  **Acceptance criteria:**
  - `genai_config.json` and `config/loader.ts` default `resultExport.database.tableName` = `ius.goods_services_file_content_v2`.
  - `genai_config_docs.md` mentions v2 and links to the DDL file.

- **ID: V2-011**  
  **Title:** Review Stage 2/3: confidence columns already map to DB field names in docs  
  **Workstream:** V2-C  
  **Status:** done  
  **Priority:** P3  
  **Dependencies:** V2-010  
  **Acceptance criteria:**
  - One short subsection in `genai_config_docs.md`: S1 → `df_history_matcher_confidence` → `confidence_history`, S2 → `df_reference_matcher_confidence` → `confidence_matrix`, S3 → `df_llm_matcher_confidence` → `confidence_llm`. No code change if stages already write the right sheet columns (they do).

## Ready (Wave 2 — deferred until product enables writes)

- **ID: V2-020**  
  **Title:** Append-only `INSERT` into `ius.goods_services_file_content_v2`  
  **Workstream:** V2-D  
  **Status:** ready  
  **Priority:** P2  
  **Dependencies:** V2-010, design for `file_id` + row mapping from main sheet  
  **Acceptance criteria:**
  - `RunPipelineOptions` (or call site) provides **`fileId`** (and other required NOT NULL fields or defaults).
  - For each result row, compute `embedding` from `purchased_item_name` (or agreed text) before INSERT; `fts` remains generated in DB.
  - No UPSERT; duplicates allowed.
  - Feature gated: `resultExport.database.dryRun: false` path throws until implemented, or is replaced with a clear implementation behind a flag (document in backlog T-040 spirit).

- **ID: V2-021**  
  **Title:** Excel export: use `-` for `embedding` / `fts` (or omit columns) per product note  
  **Workstream:** V2-D  
  **Status:** ready  
  **Priority:** P3  
  **Dependencies:** V2-020 (optional)  
  **Acceptance criteria:** Documented in `io/excel` or `resultExport`—either strip heavy columns on Excel export or write placeholder `-`.

## Decisions / notes
- **Out of scope (for this enhancement):** Changing `helper-goods-services-classification` / API services to use v2 — track as a follow-up if the monolith should migrate off `ius.goods_services_file_content` v1.
- **Swarm handoff:** After Wave 0 merge, a second agent can take V2-C only; persistence agent takes V2-D with API contract for `fileId`.

## Changelog
- **2026-04-23:** Initial backlog. **Wave 0** merged: V2-001, V2-002, V2-010, V2-011 (`pg.ts`, `genai_config.json`, loader defaults, tests, `genai_config_docs.md`). **Wave 2** (V2-020, V2-021) still open.
