'use strict';

// Tests for the Bronze-layer schema (medallion architecture, RAW tier).
//
// There is no SQL engine in this environment, so instead of executing the DDL
// these tests parse bronze/schema.sql and bronze/seed_data.sql and assert the
// *contract* a bronze table must honour:
//   - every documented MemberInformation source attribute is present
//   - source attributes land as raw TEXT (no type coercion in bronze)
//   - ingestion / lineage metadata columns exist
//   - the seed INSERT column list matches the table definition
//   - bronze preserves "dirty" reality (duplicate keys, malformed values)
//
// Run with:  node --test bronze/test/

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const bronzeDir = path.join(__dirname, '..');
const schemaSql = fs.readFileSync(path.join(bronzeDir, 'schema.sql'), 'utf8');
const seedSql = fs.readFileSync(path.join(bronzeDir, 'seed_data.sql'), 'utf8');

// ---- tiny helpers to pull structure out of the DDL --------------------------

function extractCreateBody(sql, table) {
  const re = new RegExp(`CREATE TABLE ${table}\\s*\\(([\\s\\S]*?)\\);`, 'i');
  const m = sql.match(re);
  assert.ok(m, `CREATE TABLE ${table} not found`);
  return m[1];
}

// Returns [{ name, type }] for real column definitions, skipping comments,
// blank lines, and table-level constructs (indexes live outside the body).
function parseColumns(body) {
  const cols = [];
  for (let line of body.split('\n')) {
    line = line.replace(/--.*$/, '').trim().replace(/,+$/, '').trim();
    if (!line) continue;
    const m = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s+([A-Za-z]+)/);
    if (!m) continue;
    cols.push({ name: m[1], type: m[2].toUpperCase() });
  }
  return cols;
}

const body = extractCreateBody(schemaSql, 'bronze_member_information');
const columns = parseColumns(body);
const byName = Object.fromEntries(columns.map((c) => [c.name, c]));

// The 17 source attributes from the SP/D/0181 MemberInformation response.
const SOURCE_ATTRS = [
  'account_id', 'fb_member_id', 'fb_card_number', 'name',
  'address_name', 'address_line1', 'address_line2', 'address_line3',
  'address_line4', 'post_code', 'email', 'phone_number',
  'issue_date', 'season_id', 'area', 'row', 'seat',
];

const META_COLS = [
  '_bronze_id', '_source_system', '_source_endpoint', '_source_file',
  '_batch_id', '_ingested_at_utc', '_record_hash', '_raw_payload',
];

test('all documented source attributes are present', () => {
  for (const attr of SOURCE_ATTRS) {
    assert.ok(byName[attr], `missing source column: ${attr}`);
  }
});

test('source attributes land as raw TEXT (no coercion in bronze)', () => {
  // Numeric-looking source fields (FBCardNumber, SeasonID) and dates
  // (IssueDate) must still be TEXT in bronze so bad values survive ingestion.
  for (const attr of SOURCE_ATTRS) {
    assert.strictEqual(
      byName[attr].type, 'TEXT',
      `${attr} should be TEXT in bronze, got ${byName[attr].type}`,
    );
  }
});

test('ingestion / lineage metadata columns exist', () => {
  for (const col of META_COLS) {
    assert.ok(byName[col], `missing metadata column: ${col}`);
  }
  // raw payload must be retained verbatim for reprocessability
  assert.ok(byName['_raw_payload'], 'bronze must keep the raw source payload');
});

test('bronze imposes no business NOT NULL constraints', () => {
  // Only metadata may be NOT NULL; source attributes must all be nullable so
  // partial/blank source records still land.
  for (const attr of SOURCE_ATTRS) {
    const def = body
      .split('\n')
      .find((l) => new RegExp(`^\\s*${attr}\\s`).test(l)) || '';
    assert.ok(
      !/NOT NULL/i.test(def),
      `source column ${attr} must be nullable in bronze`,
    );
  }
});

test('seed INSERT column list matches the table columns', () => {
  const m = seedSql.match(
    /INSERT INTO bronze_member_information\s*\(([\s\S]*?)\)\s*VALUES/i,
  );
  assert.ok(m, 'seed INSERT not found');
  const insertCols = m[1]
    .split(',')
    .map((c) => c.replace(/--.*$/, '').trim())
    .filter(Boolean);
  const tableCols = columns.map((c) => c.name);
  assert.deepStrictEqual(
    [...insertCols].sort(),
    [...tableCols].sort(),
    'seed columns and table columns diverge',
  );
});

test('seed data preserves dirty reality (duplicate + malformed kept)', () => {
  // Duplicate AccountID CIN-1001 must appear twice — bronze does not dedupe.
  const dupCount = (seedSql.match(/'CIN-1001'/g) || []).length;
  assert.ok(dupCount >= 2, 'expected duplicate AccountID to be retained');
  // A malformed card number and a malformed date must survive ingestion.
  assert.ok(/'N\/A'/.test(seedSql), 'malformed card number should be kept as-is');
  assert.ok(/'14\/03\/2021'/.test(seedSql), 'malformed date should be kept as-is');
});
