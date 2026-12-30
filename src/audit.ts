import {
  range,
  validate,
  required,
  ratedWh,
  reservePct,
  type Trip,
  type Pack,
} from "./engine.ts";
export const csvHeader =
  "vehicle,load,km,capacity1Wh,capacity2Wh,used1Wh,used2Wh";
export const sampleCSV = [
  csvHeader,
  "E-rickshaw,Medium,58,2200,2150,1470,1540",
  "E-rickshaw,Medium,78,2420,2400,2070,2170",
  "E-scooter,Medium,81,2050,,1670,",
  "E-rickshaw,Heavy,67,2480,2470,2100,2140",
  "E-scooter,Heavy,85,2100,,2050,",
  "E-rickshaw,Light,90,2200,2250,1880,1850",
].join("\n");

// Strict numeric-only fields and fixed categories. No names, timestamps,
// routes, or free-text columns are needed to test the range gate.
export function auditCSV(text: string) {
  if (text.length > 500000)
    throw Error("Use a sample under 500,000 characters.");
  const [head, ...lines] = text.trim().split(/\r?\n/);
  if (head !== csvHeader || !lines.length)
    throw Error("Use the sample header and at least one trip.");
  if (lines.length > 5000) throw Error("Use at most 5,000 trips.");
  return lines.map((line, index) => {
    const fields = line.split(",").map((s) => s.trim());
    const [vehicle, load, km, c1, c2, u1, u2] = fields;
    const invalid = () =>
      Error(
        "Check row " +
          (index + 2) +
          ". Use the listed vehicle, load and distance, with one capacity and usage per pack.",
      );
    if (fields.length !== 7 || !/^\d+$/.test(km)) throw invalid();
    const trip = { vehicle, load, km: Number(km) } as Trip;
    try {
      validate(trip);
    } catch {
      throw invalid();
    }
    const single = required(trip) === 1;
    if (single && (c2 !== "" || u2 !== "")) throw invalid();
    function energy(s: string) {
      if (!/^\d+(\.\d+)?$/.test(s) || Number(s) <= 0 || Number(s) > ratedWh)
        throw invalid();
      return Number(s);
    }
    const capacities = (single ? [c1] : [c1, c2]).map(energy);
    const used = (single ? [u1] : [u1, u2]).map(energy);
    // Full-charge capacities are already net of health and field correction.
    const packs: Pack[] = capacities.map((fieldWh, i) => ({
      id: String(i),
      bay: "",
      charge: 100,
      health: 100,
      cycles: 0,
      fieldWh,
      status: "Ready",
      release: "Cleared",
    }));
    const predicted = range(packs, trip);
    const pass = predicted >= trip.km;
    const retained = used.every(
      (wh, i) => wh * 100 <= capacities[i] * (100 - reservePct),
    );
    return { row: index + 2, trip, predicted, pass, retained };
  });
}
