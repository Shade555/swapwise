import { simulate, sample, randomSource } from "../src/sim.ts";
import { decide } from "../src/engine.ts";
for (const mixed of [true, false]) {
  console.log(mixed ? "Mixed mounts" : "Universal mounts");
  console.table(simulate(42, 3, 250, 12, mixed));
}
const rng = randomSource(42);
for (const size of [12, 50, 100]) {
  const ms = [];
  for (let i = 0; i < 1100; i++) {
    const { packs, trips } = sample(rng, size);
    const start = performance.now();
    decide(packs, trips[0], trips.slice(1, 4));
    if (i >= 100) ms.push(performance.now() - start);
  }
  ms.sort((a, b) => a - b);
  console.log(
    size,
    "packs, three waiting, 1,000 decisions, p95",
    ms[949].toFixed(3),
    "ms",
  );
}
