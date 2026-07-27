-- =============================================================================
-- Bronze layer schema  (Medallion Architecture — RAW tier)
-- =============================================================================
-- Source: "API CRM Export Data Integration FC Cincinnati" (SP/D/0181)
--         MemberInformation web service (see vault/md spec).
--
-- Bronze principles applied here (see MEDALLION_ARCHITECTURE.md):
--   * Land source data "as-is" — no cleaning, dedup, or type coercion.
--   * Every source attribute is stored as text, exactly as received, so the
--     layer is an immutable, reprocessable historical record.
--   * The untouched source record is also preserved verbatim in `_raw_payload`.
--   * Rich ingestion metadata (prefixed with `_`) captures lineage: where the
--     record came from, when it landed, and which batch/file produced it.
--   * No business constraints (FKs, NOT NULLs on business columns, enums). If
--     the source sends garbage, Bronze keeps the garbage. Validation and
--     conforming happen downstream in Silver.
-- =============================================================================

-- Written in portable ANSI SQL; verified to load in SQLite. Adjust the
-- `TEXT`/`TIMESTAMP` types for your engine (e.g. VARCHAR/DATETIME2) as needed.

DROP TABLE IF EXISTS bronze_member_information;

CREATE TABLE bronze_member_information (
    -- ---- Ingestion / lineage metadata (added by the ingestion job) ----------
    _bronze_id        INTEGER PRIMARY KEY,        -- surrogate landing id
    _source_system    TEXT    NOT NULL,           -- e.g. 'fortress_crm'
    _source_endpoint  TEXT    NOT NULL,           -- e.g. 'MemberInformation'
    _source_file      TEXT,                        -- batch file / API page ref
    _batch_id         TEXT    NOT NULL,           -- ingestion run identifier
    _ingested_at_utc  TIMESTAMP NOT NULL,          -- when it landed in Bronze
    _record_hash      TEXT,                        -- hash of source record (dedupe aid for Silver)
    _raw_payload      TEXT,                        -- full untouched source record (JSON/XML)

    -- ---- Source attributes, kept RAW as text (bronze = as-is) ---------------
    -- Field names & order mirror the SP/D/0181 MemberInformation response.
    account_id        TEXT,   -- 01. AccountID       String(100)  Ticketing system customer ID
    fb_member_id      TEXT,   -- 02. FBMemberID      String(100)  Fortress ID for seat/member
    fb_card_number    TEXT,   -- 03. FBCardNumber    Int          current active card number
    name              TEXT,   -- 04. Name            String(100)  member name
    address_name      TEXT,   -- 08. AddressName     String(100)  house/street name
    address_line1     TEXT,   -- 09. AddressLine1    String(100)  street name
    address_line2     TEXT,   -- 10. AddressLine2    String(100)  town / city
    address_line3     TEXT,   -- 11. AddressLine3    String(100)  county / state / province
    address_line4     TEXT,   -- 12. AddressLine4    String(100)  country
    post_code         TEXT,   -- 13. PostCode        String(50)   postal / zip code
    email             TEXT,   -- 14. Email           String(100)  email address
    phone_number      TEXT,   -- 15. PhoneNumber     String(100)  primary phone
    issue_date        TEXT,   -- 17. IssueDate       DateTime     account creation date/time
    season_id         TEXT,   -- 18. SeasonID        Int          season the record belongs to
    area              TEXT,   -- 19. Area            String(100)  area member is located
    row               TEXT,   -- 20. Row             String(100)  row member is located
    seat              TEXT    -- 21. Seat            String(100)  seat member is located
);

-- Metadata indexes only — support incremental reprocessing / lineage lookups.
-- No business indexes in Bronze; the raw tier is optimized for write, not read.
CREATE INDEX idx_bmi_batch      ON bronze_member_information (_batch_id);
CREATE INDEX idx_bmi_ingested   ON bronze_member_information (_ingested_at_utc);
