import {
  decide,
  required,
  ids,
  type Trip,
  type Pack,
  type Match,
} from "./engine.ts";
export type Driver = Trip & { name: string; id: string; returnIds: string[] };
export type Receipt = Match & {
  driver: Driver;
  returned: string[];
  time: number;
  waiting: number;
};
export type Station = {
  inventory: Pack[];
  queue: Driver[];
  log: Receipt[];
  revision: string;
  elapsed: number;
};
export const drivers: Driver[] = [
  {
    vehicle: "E-rickshaw",
    name: "Ravi Kumar",
    id: "DR-1042",
    km: 58,
    load: "Medium",
    returnIds: ["R-110", "R-111"],
  },
  {
    vehicle: "E-rickshaw",
    name: "Priya Singh",
    id: "DR-1073",
    km: 78,
    load: "Medium",
    returnIds: ["R-243", "R-244"],
  },
  {
    vehicle: "E-scooter",
    name: "Amit Yadav",
    id: "DR-1096",
    km: 81,
    load: "Medium",
    returnIds: ["R-312"],
  },
  {
    vehicle: "E-rickshaw",
    name: "Neha Verma",
    id: "DR-1125",
    km: 67,
    load: "Heavy",
    returnIds: ["R-480", "R-481"],
  },
];
function pack(
  id: string,
  bay: string,
  health: number,
  fieldWh: number,
  cycles: number,
  charge = 100,
  status: Pack["status"] = "Ready",
  release: Pack["release"] = "Cleared",
): Pack {
  return { id, bay, charge, health, cycles, fieldWh, status, release };
}
export function initial(): Station {
  return {
    revision: "start",
    elapsed: 0,
    log: [],
    queue: structuredClone(drivers),
    inventory: [
      pack("B-204", "04", 92, 2200, 304),
      pack("B-107", "01", 99, 2420, 80),
      pack("B-318", "03", 88, 2150, 412),
      pack("B-512", "05", 97, 2400, 135),
      pack("B-406", "02", 84, 2050, 518),
      pack("B-625", "06", 100, 2480, 38, 93, "Charging", "Review"),
      pack("B-810", "08", 99, 2470, 56, 89, "Charging", "Review"),
      pack("B-729", "07", 95, 2210, 226, 100, "Inspection", "Review"),
      pack("B-933", "09", 98, 2290, 156, 100, "Ready", "Stale"),
    ],
  };
}
export function sameIds(actual: string[], expected: string[]) {
  return (
    actual.length === expected.length &&
    new Set(actual).size === actual.length &&
    expected.every((id) => actual.includes(id)) &&
    new Set(expected).size === expected.length
  );
}
export function issue(
  state: Station,
  driver: Driver,
  outgoing: string[],
  returned: string[],
): Station {
  const current = state.queue.find((d) => d.id === driver.id);
  if (!current) throw Error("Driver already served.");
  if (
    current.km !== driver.km ||
    current.vehicle !== driver.vehicle ||
    current.load !== driver.load
  )
    throw Error("Trip changed. Review the request.");
  if (
    returned.length !== required(current) ||
    !sameIds(returned, current.returnIds) ||
    returned.some(
      (id) =>
        !id ||
        state.inventory.some((p) => p.id === id) ||
        state.log.some((item) => item.returned.includes(id)),
    )
  )
    throw Error("Return set does not match the driver.");
  const queue = state.queue.filter((d) => d.id !== current.id);
  const { best } = decide(state.inventory, current, queue);
  if (
    !best ||
    !sameIds(
      outgoing,
      best.packs.map((p) => p.id),
    )
  )
    throw Error("Match changed. Review the new recommendation.");
  const receipt = {
    driver: current,
    ...best,
    returned: [...returned],
    time: Date.now(),
    waiting: queue.length,
  };
  return {
    ...state,
    queue,
    inventory: state.inventory.map((p) =>
      outgoing.includes(p.id) ? { ...p, status: "Issued" } : p,
    ),
    log: [receipt, ...state.log],
    revision: crypto.randomUUID(),
  };
}
// Simulated future upstream events. No pack becomes eligible from elapsed
// time alone. In production, fresh release events must come from the operator.
const events = [
  { id: "B-625", minute: 8 },
  { id: "B-810", minute: 14 },
];
function snapshot(state: Station, minute: number) {
  return state.inventory.map((p) =>
    p.status === "Charging" &&
    events.some((e) => e.id === p.id && e.minute <= minute)
      ? {
          ...p,
          charge: 100,
          status: "Ready" as const,
          release: "Cleared" as const,
        }
      : p,
  );
}
export function forecast(state: Station, driver: Driver) {
  if (
    !state.queue.some((d) => d.id === driver.id) ||
    decide(state.inventory, driver).best
  )
    return;
  for (const event of events) {
    if (event.minute <= state.elapsed) continue;
    const inventory = snapshot(state, event.minute);
    const { best } = decide(
      inventory,
      driver,
      state.queue.filter((d) => d.id !== driver.id),
    );
    if (best)
      return {
        minute: event.minute,
        wait: event.minute - state.elapsed,
        inventory,
        best,
      };
  }
}
export function advance(
  state: Station,
  driver: Driver,
  expected: string,
): Station {
  const current = state.queue.find((d) => d.id === driver.id);
  const next = current && forecast(state, current);
  if (!next || ids(next.best.packs) !== expected)
    throw Error("Forecast changed. Review availability.");
  return {
    ...state,
    inventory: next.inventory,
    elapsed: next.minute,
    revision: crypto.randomUUID(),
  };
}
