import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decide,
  coverage,
  range,
  eligible,
  ids,
  required,
  type Pack,
  type Trip,
} from "../src/engine.ts";
import { initial, issue, forecast, advance } from "../src/station.ts";
import { simulate, randomSource, sample } from "../src/sim.ts";
const station = initial();
const [ravi, priya, amit, neha] = station.queue;
const packs = station.inventory;
const recommended = ["B-204", "B-318"];
test("protect the only long-range pair and a singleton", () => {
  const { best, candidates } = decide(packs, ravi, station.queue.slice(1));
  assert.deepEqual(
    best?.packs.map((p) => p.id),
    recommended,
  );
  assert.equal(best?.km, 70);
  assert.equal(best?.served, 2);
  assert.equal(
    candidates.find((c) => ids(c.packs) === "B-107 + B-512")?.served,
    1,
  );
  assert.equal(decide(packs, priya).candidates.length, 1);
  assert.equal(decide(packs, amit).best?.packs.length, 1);
});
test("no partial or reused sets, even with abundant single-pack range", () => {
  assert.equal(decide([packs[0]], ravi).best, undefined);
  assert.equal(range([packs[0], packs[0]], ravi), 0);
  assert.equal(range([packs[0], packs[1]], amit), 0);
  assert.equal(coverage([packs[0], packs[1]], [ravi, amit]), 1);
  assert.equal(coverage([packs[0], packs[1]], [ravi, amit, amit]), 2);
});
test("hold until the second pack is available and recheck both", () => {
  assert.equal(decide(packs, neha).best, undefined);
  const plan = forecast(station, neha)!;
  assert.equal(plan.wait, 14);
  assert.equal(ids(plan.best.packs), "B-625 + B-810");
  assert.throws(() => advance(station, neha, "B-625"));
  const next = advance(station, neha, ids(plan.best.packs));
  assert.equal(decide(next.inventory, neha).best?.km, 67);
  assert.throws(() => advance(next, neha, ids(plan.best.packs)));
  assert.equal(forecast(station, { ...neha, km: 100 }), undefined);
  assert.equal(
    forecast(
      { ...station, inventory: packs.filter((p) => p.id !== "B-810") },
      neha,
    ),
    undefined,
  );
});
test("return and issue are checked as complete, distinct sets", () => {
  for (const returns of [[], ["R-110"], ["R-110", "R-110"], ["R-110", "R-244"]])
    assert.throws(() => issue(station, ravi, recommended, returns));
  for (const outgoing of [["B-204"], ["B-204", "B-204"], ["B-107", "B-512"]])
    assert.throws(() => issue(station, ravi, outgoing, ravi.returnIds));
  assert.throws(() =>
    issue(station, { ...ravi, km: 75 }, recommended, ravi.returnIds),
  );
  const next = issue(
    station,
    ravi,
    [...recommended].reverse(),
    [...ravi.returnIds].reverse(),
  );
  assert.equal(next.inventory.filter((p) => p.status === "Issued").length, 2);
  assert.equal(next.log[0].packs[0].status, "Ready");
  assert.throws(() => issue(next, ravi, recommended, ravi.returnIds));
  assert.equal(ids(decide(next.inventory, priya).best!.packs), "B-107 + B-512");
});
test("complete demo sequence never reuses a pack or receipt", () => {
  let s = initial();
  while (s.queue.length) {
    const [d, ...rest] = s.queue;
    const plan = forecast(s, d);
    if (plan) s = advance(s, d, ids(plan.best.packs));
    const pick = decide(s.inventory, d, rest).best!;
    s = issue(
      s,
      d,
      pick.packs.map((p) => p.id),
      d.returnIds,
    );
  }
  assert.equal(s.log.length, 4);
  assert.equal(new Set(s.log.flatMap((r) => r.packs.map((p) => p.id))).size, 7);
  assert.equal(s.elapsed, 14);
});
test("only full, cleared, valid stock qualifies", () => {
  for (const n of [0, -1, NaN, Infinity, 99, 101])
    assert.equal(eligible({ ...packs[0], charge: n }), false);
  for (const n of [-1, NaN, Infinity, 2501])
    assert.equal(eligible({ ...packs[0], fieldWh: n }), false);
  assert.equal(packs.slice(5).some(eligible), false);
  assert.equal(decide([], neha).maximum, 0);
  assert.throws(() => decide(packs, { ...ravi, km: 0 }));
  assert.throws(() => decide([packs[0], packs[0]], ravi));
});
test("the weaker estimate limits the set", () => {
  const pair = [packs[0], packs[2]];
  assert.equal(range(pair, ravi), 70);
  assert.equal(range(pair, ravi, 20), 64);
  assert.ok(decide(pair, { ...ravi, km: 70 }).best);
  assert.equal(decide(pair, { ...ravi, km: 71 }).best, undefined);
  assert.equal(range([{ ...packs[0], fieldWh: 1100 }, packs[2]], ravi), 36);
});
function brute(stock: Pack[], waiting: Trip[]): number {
  if (!waiting.length) return 0;
  const [t, ...rest] = waiting;
  let best = brute(stock, rest);
  for (const [i, p] of stock.entries()) {
    const choices =
      required(t) === 1 ? [[p]] : stock.slice(i + 1).map((q) => [p, q]);
    for (const choice of choices)
      if (range(choice, t) >= t.km)
        best = Math.max(
          best,
          1 +
            brute(
              stock.filter((x) => !choice.includes(x)),
              rest,
            ),
        );
  }
  return best;
}
test("queue score equals exhaustive enumeration for 200 mixed-size samples", () => {
  const rng = randomSource(73);
  for (let i = 0; i < 200; i++) {
    const { packs, trips } = sample(rng, 5);
    assert.equal(coverage(packs, trips), brute(packs, trips));
    const d = decide(packs, trips[0], trips.slice(1));
    assert.deepEqual(
      d.best,
      decide([...packs].reverse(), trips[0], trips.slice(1)).best,
    );
  }
});
test("replay is reproducible and evaluation stress cannot change assignment", () => {
  const results = simulate();
  assert.deepEqual(
    results.map((r) => r.served),
    [1840, 1687, 1909],
  );
  assert.deepEqual(
    simulate(42, 3, 250, 12, 0).map((r) => r.served),
    results.map((r) => r.issued),
  );
  for (const r of results)
    assert.equal(r.held + r.belowReserve + r.served, r.total);
});
