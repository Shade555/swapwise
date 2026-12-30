import { decide, type Trip, type Pack } from "./engine.ts";

export type Driver = Trip & { name: string; id: string };
export type Receipt = {
  driver: Driver;
  pack: Pack;
  km: number;
  served: number;
  waiting: number;
  time: number;
};
export type Station = {
  inventory: Pack[];
  queue: Driver[];
  log: Receipt[];
  revision: string;
};
export const drivers: Driver[] = [
  {
    vehicle: "E-rickshaw",
    name: "Ravi Kumar",
    id: "DR-1042",
    km: 38,
    load: "Medium",
  },
  {
    vehicle: "E-rickshaw",
    name: "Priya Singh",
    id: "DR-1073",
    km: 56,
    load: "Medium",
  },
  {
    vehicle: "E-cart",
    name: "Amit Yadav",
    id: "DR-1096",
    km: 47,
    load: "Light",
  },
  {
    vehicle: "E-cart",
    name: "Neha Verma",
    id: "DR-1125",
    km: 46,
    load: "Heavy",
  },
];
export function initial(): Station {
  return {
    revision: "start",
    log: [],
    queue: drivers,
    inventory: [
      {
        mount: "E-rickshaw",
        id: "B-204",
        bay: "04",
        charge: 94,
        health: 92,
        cycles: 304,
        status: "Ready",
      },
      {
        mount: "E-rickshaw",
        id: "B-107",
        bay: "01",
        charge: 100,
        health: 99,
        cycles: 80,
        status: "Ready",
      },
      {
        mount: "Dual",
        id: "B-318",
        bay: "03",
        charge: 87,
        health: 86,
        cycles: 412,
        status: "Ready",
      },
      {
        mount: "E-cart",
        id: "B-512",
        bay: "05",
        charge: 89,
        health: 83,
        cycles: 535,
        status: "Ready",
      },
      {
        mount: "E-rickshaw",
        id: "B-406",
        bay: "02",
        charge: 78,
        health: 80,
        cycles: 618,
        status: "Ready",
      },
      {
        mount: "Dual",
        id: "B-625",
        bay: "06",
        charge: 64,
        health: 96,
        cycles: 198,
        status: "Charging",
      },
      {
        mount: "Dual",
        id: "B-729",
        bay: "07",
        charge: 98,
        health: 95,
        cycles: 226,
        status: "Inspection",
      },
    ],
  };
}
export function issue(
  state: Station,
  driver: Driver,
  expectedId: string,
): Station {
  const queue = state.queue.filter((d) => d.id !== driver.id);
  if (queue.length === state.queue.length)
    throw Error("Driver already served.");
  const { best } = decide(state.inventory, driver, queue);
  if (!best || best.pack.id !== expectedId)
    throw Error("Match changed. Review the new recommendation.");
  const receipt = { driver, ...best, time: Date.now(), waiting: queue.length };
  return {
    queue,
    inventory: state.inventory.map((p) =>
      p === best.pack ? { ...p, status: "Issued" } : p,
    ),
    log: [receipt, ...state.log],
    revision: crypto.randomUUID(),
  };
}

export const spare: Pack = {
  mount: "Dual",
  id: "B-810",
  bay: "08",
  charge: 98,
  health: 98,
  cycles: 121,
  status: "Ready",
};
export function canDeliver(state: Station, driver: Driver) {
  return (
    state.queue.some((d) => d.id === driver.id) &&
    !state.inventory.some((p) => p.id === spare.id) &&
    !decide(state.inventory, driver).best &&
    !!decide([spare], driver).best
  );
}
export function deliver(state: Station, driver: Driver): Station {
  if (!canDeliver(state, driver)) throw Error("Transfer unavailable.");
  return {
    ...state,
    inventory: [...state.inventory, spare],
    revision: crypto.randomUUID(),
  };
}
