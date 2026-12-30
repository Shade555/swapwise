import {
  decide,
  eligible,
  fits,
  range,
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

export function sample(rng: () => number, size: number, mixed = true) {
  const integer = (low: number, high: number) =>
    low + Math.floor(rng() * (high - low + 1));
  const packs: Pack[] = [],
    trips: Trip[] = [];
  const loads: Load[] = ["Light", "Medium", "Heavy"];
  for (let i = 0; i < size; i++) {
    const cycles = integer(40, 700);
    const mount = integer(1, 3);
    packs.push({
      id: String(i),
      bay: String(i),
      mount:
        !mixed || mount === 1 ? "Dual" : mount === 2 ? "E-rickshaw" : "E-cart",
      charge: integer(78, 100),
      health: Math.min(100, 100 - Math.floor(cycles / 34) + integer(-3, 3)),
      cycles,
      status: "Ready",
    });
    trips.push({
      vehicle: rng() < 0.5 ? "E-rickshaw" : "E-cart",
      load: loads[integer(0, 2)],
      km: integer(20, 60),
    });
  }
  return { packs, trips };
}

export const policies = ["Highest charge", "Shortest fit", "Swapwise"] as const;
export type Policy = (typeof policies)[number];
export function replay(
  policy: Policy,
  packs: Pack[],
  trips: Trip[],
  lookahead: number,
) {
  const stock = packs.filter(eligible);
  let served = 0,
    cycles = 0;
  trips.forEach((t, i) => {
    const pick =
      policy === "Swapwise"
        ? decide(stock, t, trips.slice(i + 1, i + 1 + lookahead)).best?.pack
        : stock
            .filter((p) => fits(p, t) && range(p, t.load) >= t.km)
            .sort((a, b) =>
              policy === "Highest charge"
                ? b.charge - a.charge
                : range(a, t.load) - range(b, t.load),
            )[0];
    if (pick) {
      served++;
      cycles += pick.cycles;
      stock.splice(stock.indexOf(pick), 1);
    }
  });
  return { served, cycles };
}
export function simulate(
  seed = 42,
  lookahead = 3,
  runs = 250,
  size = 12,
  mixed = true,
) {
  const rng = randomSource(seed);
  const batches = Array.from({ length: runs }, () => sample(rng, size, mixed));
  return policies.map((policy) => {
    let served = 0,
      cycles = 0;
    for (const { packs, trips } of batches) {
      const result = replay(policy, packs, trips, lookahead);
      served += result.served;
      cycles += result.cycles;
    }
    return {
      policy,
      served,
      total: runs * size,
      meanCycles: Math.round(cycles / served),
      rate: (100 * served) / (runs * size),
    };
  });
}
