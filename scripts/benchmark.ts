import { simulate, sample, randomSource } from "../src/sim.ts";
import { decide } from "../src/engine.ts";
for (const extra of [0, 15, 25]) {
  console.log("Demand above the base rate", extra, "%");
  console.table(simulate(42, 3, 250, 12, extra));
}
const rng = randomSource(42);
if (process.argv.includes("--sweep")) {
  for (const extra of [0, 15, 25]) {
    const totals = [0, 0, 0];
    for (let seed = 1; seed <= 30; seed++) {
      simulate(seed, 3, 250, 12, extra).forEach(
        (r, i) => (totals[i] += r.served),
      );
    }
    console.log(extra, "% above base across seeds 1-30, out of 90000", totals);
  }
}
for (const size of [12, 50, 100]) {
  const ms = [];
  for (let i = 0; i < 330; i++) {
    const { packs, trips } = sample(rng, size);
    const start = performance.now();
    decide(packs, trips[0], trips.slice(1, 4));
    if (i >= 30) ms.push(performance.now() - start);
  }
  ms.sort((a, b) => a - b);
  console.log(
    size,
    "packs, three waiting, 300 decisions, p95",
    ms[284].toFixed(3),
    "ms",
  );
}
