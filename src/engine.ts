export const whPerKm = { Light: 34, Medium: 41, Heavy: 49 };
export type Load = keyof typeof whPerKm;
export type Vehicle = "E-rickshaw" | "E-cart";
export type Trip = { km: number; load: Load; vehicle: Vehicle };
export type Pack = {
  id: string;
  bay: string;
  charge: number;
  health: number;
  cycles: number;
  mount: Vehicle | "Dual";
  status: "Ready" | "Inspection" | "Charging" | "Issued";
};
export const ratedWh = 3000;
export const reserve = 0.1;
export const allowance = 0.1;

export function eligible(p: Pack) {
  return (
    p.status === "Ready" &&
    [p.charge, p.health].every(
      (x) => Number.isFinite(x) && x > 0 && x <= 100,
    ) &&
    Number.isInteger(p.cycles) &&
    p.cycles >= 0
  );
}

export function fits(p: Pack, t: Trip) {
  return p.mount === "Dual" || p.mount === t.vehicle;
}
export function range(p: Pack, load: Load) {
  const usable = ratedWh * (p.charge / 100) * (p.health / 100) * (1 - reserve);
  return Math.floor(usable / (whPerKm[load] * (1 + allowance)));
}
function validate(t: Trip) {
  if (!["E-rickshaw", "E-cart"].includes(t.vehicle))
    throw Error("Unknown vehicle");
  if (
    !Object.hasOwn(whPerKm, t.load) ||
    !Number.isInteger(t.km) ||
    t.km < 1 ||
    t.km > 100
  )
    throw Error("Choose a distance between 1 and 100 km and a valid load.");
}

// Maximum bipartite matching. Reassign earlier tentative choices along
// augmenting paths, so a flexible pack isn't wasted on a driver with options.
export function coverage(packs: Pack[], waiting: Trip[]) {
  const owners = new Map<Pack, Trip>();
  function assign(t: Trip, seen: Set<Pack>): boolean {
    for (const p of packs) {
      if (seen.has(p) || !eligible(p) || !fits(p, t) || range(p, t.load) < t.km)
        continue;
      seen.add(p);
      const previous = owners.get(p);
      if (!previous || assign(previous, seen)) {
        owners.set(p, t);
        return true;
      }
    }
    return false;
  }
  for (const t of waiting) assign(t, new Set());
  return owners.size;
}

export function decide(packs: Pack[], trip: Trip, waiting: Trip[] = []) {
  [trip, ...waiting].forEach(validate);
  if (new Set(packs.map((p) => p.id)).size !== packs.length)
    throw Error("Duplicate battery ID");
  const ready = packs.filter((p) => eligible(p) && fits(p, trip));
  const candidates = ready
    .map((pack) => ({ pack, km: range(pack, trip.load) }))
    .filter((c) => c.km >= trip.km)
    .map((c) => ({
      ...c,
      served: coverage(
        packs.filter((p) => p !== c.pack),
        waiting,
      ),
    }))
    .sort(
      (a, b) =>
        b.served - a.served ||
        Number(a.pack.mount === "Dual") - Number(b.pack.mount === "Dual") ||
        a.km - b.km ||
        a.pack.cycles - b.pack.cycles ||
        a.pack.id.localeCompare(b.pack.id),
    );
  const best = candidates.at(0);
  const strongest = ready
    .toSorted((a, b) => range(b, trip.load) - range(a, trip.load))
    .at(0);
  return {
    best,
    candidates,
    strongest,
    maximum: strongest ? range(strongest, trip.load) : 0,
  };
}
