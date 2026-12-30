import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleCSV, auditCSV, csvHeader } from "../src/audit.ts";
test("readings expose misses and conservative holds", () => {
  const rows = auditCSV(sampleCSV);
  assert.equal(rows.length, 6);
  assert.equal(rows.filter((r) => r.pass).length, 4);
  assert.deepEqual(
    rows.filter((r) => r.pass && !r.retained).map((r) => r.row),
    [3],
  );
  assert.deepEqual(
    rows.filter((r) => !r.pass && r.retained).map((r) => r.row),
    [7],
  );
});
test("reserve is checked per pack and includes the exact boundary", () => {
  const [a, b] = auditCSV(
    csvHeader +
      "\nE-rickshaw,Medium,60,2000,2000,1800,1800\nE-rickshaw,Medium,60,2000,2000,1700,1801",
  );
  assert.ok(a.retained);
  assert.ok(!b.retained);
});
test("reject malformed readings and extra columns", () => {
  for (const row of [
    "E-scooter,Light,50,2000,2200,1700,",
    "E-rickshaw,Medium,40,2200,,1100,",
    "E-scooter,Light,50,2501,,900,",
    "E-scooter,Heavy,44,2100,,0,",
    "E-scooter,Heavy,44,2100,,1000,,name",
    "Other,Heavy,44,2100,,1000,",
  ])
    assert.throws(() => auditCSV(csvHeader + "\n" + row));
  assert.throws(() => auditCSV(csvHeader));
});
