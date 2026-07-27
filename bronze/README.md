# Bronze Schema (Medallion Architecture — RAW tier)

A **test** bronze schema demonstrating the raw landing tier of the
[medallion architecture](../MEDALLION_ARCHITECTURE.md).

It models the `MemberInformation` response from the *API CRM Export Data
Integration FC Cincinnati* spec (`SP/D/0181`, see `vault/md`).

## Files

| File | Purpose |
| --- | --- |
| `schema.sql` | DDL for `bronze_member_information` — raw source attributes + ingestion/lineage metadata. |
| `seed_data.sql` | Intentionally "dirty" test records (blanks, malformed values, a duplicate key). |
| `test/bronze_schema.test.js` | Contract tests for the bronze layer. |

## Bronze principles applied

- **As-is ingestion** — every source attribute is stored as `TEXT`, exactly as
  received. Numeric/date fields are *not* coerced, so malformed source values
  survive for later inspection.
- **Immutable raw record** — the untouched source payload is retained in
  `_raw_payload`.
- **Lineage metadata** — `_source_system`, `_source_endpoint`, `_source_file`,
  `_batch_id`, `_ingested_at_utc`, `_record_hash` capture where/when each row
  landed.
- **No cleaning or dedup** — validation, type enforcement, and de-duplication
  are deferred to the Silver layer. The seed data deliberately includes a
  duplicate `AccountID` to prove bronze keeps both.

## Run the tests

```bash
node --test bronze/test/
```

## Apply the schema (any SQLite/ANSI-SQL engine)

```bash
sqlite3 bronze.db < bronze/schema.sql
sqlite3 bronze.db < bronze/seed_data.sql
```
