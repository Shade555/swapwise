export const whPerKm = {
  "E-scooter": { Light: 17, Medium: 20, Heavy: 24 },
  "E-rickshaw": { Light: 42, Medium: 50, Heavy: 60 },
};
export type Vehicle = keyof typeof whPerKm;
export type Load = keyof (typeof whPerKm)[Vehicle];
export type Trip = { km: number; load: Load; vehicle: Vehicle };
export type Pack = {
  id: string;
  bay: string;
  charge: number;
  health: number;
  cycles: number;
  status: "Ready" | "Inspection" | "Charging" | "Issued";
  // Upstream release and field capacity are simulated, never inferred from voltage.
  release: "Cleared" | "Review" | "Stale";
  fieldWh: number;
};
export const ratedWh = 2500;
export const reservePct = 10;
export const overheadPct = 10;
// A second, illustrative demand scenario for ranking feasible sets.
export const stressPct = 20;
export const required = (t: Trip) => (t.vehicle === "E-scooter" ? 1 : 2);
export const consumption = (t: Trip) => whPerKm[t.vehicle][t.load];
export const budget = (p: Pack) =>
  Math.min((ratedWh * p.health) / 100, p.fieldWh);
export function blockReason(p: Pack) {
  if (p.status !== "Ready") return p.status || "Check data";
  if (p.release !== "Cleared")
    return p.release === "Stale" ? "Stale reading" : "Review";
  if (
    ![p.health, p.charge, p.fieldWh].every(
      (n) => Number.isFinite(n) && n > 0,
    ) ||
    p.health > 100 ||
    p.charge > 100 ||
    p.fieldWh > ratedWh ||
    !Number.isInteger(p.cycles) ||
    p.cycles < 0
  )
    return "Check data";
  if (p.charge !== 100) return "Not full";
  return null;
}
export const eligible = (p: Pack) => blockReason(p) === null;
export function validate(t: Trip) {
  if (
    !Object.hasOwn(whPerKm, t.vehicle) ||
    !Object.hasOwn(whPerKm[t.vehicle], t.load) ||
    !Number.isInteger(t.km) ||
    t.km < 1 ||
    t.km > 100
  )
    throw Error("Invalid trip request.");
}
// Equal contribution is a conservative modelling assumption. A stronger
// pack cannot compensate for a weak partner in this demo.
export function range(set: Pack[], t: Trip, extra = overheadPct) {
  if (
    set.length !== required(t) ||
    set.some((p) => !eligible(p)) ||
    new Set(set.map((p) => p.id)).size !== set.length
  )
    return 0;
  return Math.floor(
    (Math.min(...set.map(budget)) * set.length * (100 - reservePct)) /
      (consumption(t) * (100 + extra)),
  );
}
const threshold = (t: Trip, extra: number) =>
  (t.km * consumption(t) * (100 + extra)) / (required(t) * (100 - reservePct));

// Each driver needs one or two packs above an energy threshold. Process
// strictest requirements first. All previously assigned packs also meet the
// next threshold, so it suffices to track the number of packs consumed.
// dp[n] is the fewest packs that can serve n drivers so far.
function queueScorer(stock: Pack[], waiting: Trip[], extra = overheadPct) {
  const demands = waiting
    .map((t) => {
      const min = threshold(t, extra);
      return {
        min,
        count: required(t),
        available: stock.filter((p) => budget(p) >= min).length,
      };
    })
    .sort((a, b) => b.min - a.min);
  return (removed: Pack[]) => {
    const dp = [0];
    for (const d of demands) {
      let available = d.available;
      for (const p of removed) if (budget(p) >= d.min) available--;
      for (let n = dp.length - 1; n >= 0; n--) {
        const needed = dp[n] + d.count;
        if (needed <= available)
          dp[n + 1] = Math.min(dp[n + 1] ?? Infinity, needed);
      }
    }
    return dp.length - 1;
  };
}
function readyStock(packs: Pack[]) {
  if (
    new Set(packs.map((p) => p.id)).size !== packs.length ||
    packs.some((p) => !p.id)
  )
    throw Error("Duplicate or missing battery ID");
  return packs.filter(eligible).sort((a, b) => a.id.localeCompare(b.id));
}
export function coverage(packs: Pack[], waiting: Trip[]) {
  waiting.forEach(validate);
  return queueScorer(readyStock(packs), waiting)([]);
}
export type Match = {
  packs: Pack[];
  km: number;
  served: number;
  stressKm: number;
  stressServed: number;
  spread: number;
  cycles: number;
};
export function decide(packs: Pack[], trip: Trip, waiting: Trip[] = []) {
  validate(trip);
  waiting.forEach(validate);
  const stock = readyStock(packs);
  const score = queueScorer(stock, waiting);
  const stress = queueScorer(stock, waiting, stressPct);
  const candidates: Match[] = [];
  let maximum = 0;
  function consider(set: Pack[]) {
    const km = range(set, trip);
    maximum = Math.max(maximum, km);
    if (km < trip.km) return;
    const stressKm = range(set, trip, stressPct);
    candidates.push({
      packs: set,
      km,
      served: score(set),
      stressKm,
      stressServed: stress(set) + Number(stressKm >= trip.km),
      spread: set.length === 2 ? Math.abs(budget(set[0]) - budget(set[1])) : 0,
      cycles: set.reduce((n, p) => n + p.cycles, 0),
    });
  }
  for (let i = 0; i < stock.length; i++) {
    if (required(trip) === 1) consider([stock[i]]);
    else
      for (let j = i + 1; j < stock.length; j++) consider([stock[i], stock[j]]);
  }
  candidates.sort(
    (a, b) =>
      b.served - a.served ||
      b.stressServed - a.stressServed ||
      Math.min(b.stressKm, trip.km) - Math.min(a.stressKm, trip.km) ||
      a.spread - b.spread ||
      a.km - b.km ||
      a.cycles - b.cycles,
  );
  return { best: candidates.at(0), candidates, maximum };
}
export const ids = (packs: Pack[]) => packs.map((p) => p.id).join(" + ");
