import {
  decide,
  range,
  budget,
  type Pack,
  type Trip,
  type Load,
} from "./engine.ts";
export function randomSource(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
export function sample(rng: () => number, size: number) {
  const integer = (low: number, high: number) =>
    low + Math.floor(rng() * (high - low + 1));
  const packs: Pack[] = [],
    trips: Trip[] = [];
  const loads: Load[] = ["Light", "Medium", "Heavy"];
  for (let i = 0; i < size; i++) {
    const cycles = integer(40, 700);
    const health = Math.min(
      100,
      100 - Math.floor(cycles / 34) + integer(-3, 3),
    );
    packs.push({
      id: String(i),
      bay: String(i),
      charge: 100,
      health,
      cycles,
      status: "Ready",
      release: "Cleared",
      fieldWh: health * 25 - integer(0, 120),
    });
    const scooter = rng() < 0.5;
    trips.push({
      vehicle: scooter ? "E-scooter" : "E-rickshaw",
      load: loads[integer(0, 2)],
      km: integer(35, scooter ? 100 : 85),
    });
  }
  return { packs, trips };
}

export const policies = ["Longest range", "Shortest fit", "Swapwise"] as const;
export type Policy = (typeof policies)[number];
export function replay(
  policy: Policy,
  packs: Pack[],
  trips: Trip[],
  lookahead: number,
  extra: number,
) {
  let stock = [...packs];
  let served = 0,
    issued = 0;
  for (const [i, t] of trips.entries()) {
    const preview =
      policy === "Swapwise" ? trips.slice(i + 1, i + 1 + lookahead) : [];
    const { candidates, best } = decide(stock, t, preview);
    // The shortest fit baseline preserves as much aggregate energy as possible.
    const cost = (p: Pack[]) => p.reduce((n, item) => n + budget(item), 0);
    const pick =
      policy === "Shortest fit"
        ? candidates.sort((a, b) => cost(a.packs) - cost(b.packs))[0]
        : policy === "Longest range"
          ? candidates.sort((a, b) => b.km - a.km || a.spread - b.spread)[0]
          : best;
    if (!pick) continue;
    issued++;
    if (range(pick.packs, t, extra) >= t.km) served++;
    stock = stock.filter((p) => !pick.packs.includes(p));
  }
  return { served, issued };
}
export function simulate(
  seed = 42,
  lookahead = 3,
  runs = 250,
  size = 12,
  extra = 15,
) {
  const rng = randomSource(seed);
  const batches = Array.from({ length: runs }, () => sample(rng, size));
  return policies.map((policy) => {
    let served = 0,
      issued = 0;
    for (const { packs, trips } of batches) {
      const result = replay(policy, packs, trips, lookahead, extra);
      served += result.served;
      issued += result.issued;
    }
    return {
      policy,
      served,
      issued,
      belowReserve: issued - served,
      held: runs * size - issued,
      total: runs * size,
      rate: (100 * served) / (runs * size),
    };
  });
}
