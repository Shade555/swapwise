import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decide,
  coverage,
  range,
  eligible,
  fits,
  type Pack,
  type Trip,
} from "../src/engine.ts";
import { initial, issue, deliver, canDeliver } from "../src/station.ts";
import { simulate, randomSource, sample } from "../src/sim.ts";
const station = initial();
const [ravi, priya, , neha] = station.queue;
const packs = station.inventory;
test("preserve the only long-range pack", () => {
  const { best, candidates } = decide(packs, ravi, station.queue.slice(1));
  assert.equal(best?.pack.id, "B-204");
  assert.equal(best?.km, 51);
  assert.equal(best?.served, 2);
  assert.equal(candidates.find((c) => c.pack.id === "B-107")?.served, 1);
  assert.equal(decide(packs, priya).best?.pack.id, "B-107");
});
test("no false matches or duplicate transfer", () => {
  assert.equal(decide(packs, neha).best, undefined);
  assert.throws(() => issue(station, neha, "B-107"));
  const next = deliver(station, neha);
  assert.equal(decide(next.inventory, neha).best?.pack.id, "B-810");
  assert.throws(() => deliver(next, neha));
  assert.equal(canDeliver(station, { ...neha, km: 100 }), false);
  assert.equal(decide([], neha).maximum, 0);
});
test("issue once, reject stale pick, and preserve the decision snapshot", () => {
  assert.throws(() => issue(station, ravi, "B-107"));
  const next = issue(station, ravi, "B-204");
  assert.equal(next.inventory[0].status, "Issued");
  assert.equal(next.log[0].pack.status, "Ready");
  assert.throws(() => issue(next, ravi, "B-204"));
  assert.ok(
    !decide(next.inventory, ravi).candidates.some((c) => c.pack.id === "B-204"),
  );
});
test("exact threshold, invalid telemetry, blocked packs and duplicate IDs", () => {
  assert.ok(decide([packs[0]], { ...ravi, km: 51 }).best);
  assert.equal(decide([packs[0]], { ...ravi, km: 52 }).best, undefined);
  for (const charge of [0, -1, NaN, Infinity, 101])
    assert.equal(decide([{ ...packs[0], charge }], ravi).best, undefined);
  assert.equal(decide(packs.slice(-2), ravi).best, undefined);
  assert.throws(() => decide(packs, { ...ravi, km: 0 }));
  assert.throws(() => decide([packs[0], packs[0]], ravi));
});
function brute(stock: Pack[], waiting: Trip[]): number {
  if (!waiting.length) return 0;
  const [t, ...rest] = waiting;
  const choices = stock.filter(
    (p) => eligible(p) && fits(p, t) && range(p, t.load) >= t.km,
  );
  return Math.max(
    brute(stock, rest),
    ...choices.map(
      (p) =>
        1 +
        brute(
          stock.filter((x) => x !== p),
          rest,
        ),
    ),
  );
}
test("queue coverage equals exhaustive search for 200 small random instances", () => {
  const rng = randomSource(73);
  for (let i = 0; i < 200; i++) {
    const { packs, trips } = sample(rng, 5);
    assert.equal(coverage(packs, trips), brute(packs, trips));
    const d = decide(packs, trips[0], trips.slice(1));
    assert.equal(
      d.best?.pack.id,
      decide([...packs].reverse(), trips[0], trips.slice(1)).best?.pack.id,
    );
  }
});
test("benchmark replay is deterministic", () => {
  assert.deepEqual(
    simulate().map((r) => r.served),
    [2204, 2362, 2401],
  );
  assert.deepEqual(
    simulate(42, 3, 250, 12, false).map((r) => r.served),
    [2300, 2525, 2525],
  );
});
