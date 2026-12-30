import { useState } from "react";
import {
  ArrowRight,
  BatteryFull,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Layers3,
  Minus,
  Plus,
  Route,
  UserRound,
  Zap,
  Info,
  TriangleAlert,
  SlidersHorizontal,
  Check,
  Clock3,
  HeartPulse,
  CircleHelp,
} from "lucide-react";

import {
  decide,
  whPerKm,
  eligible,
  blockReason,
  budget,
  required,
  consumption,
  ids,
  type Pack,
} from "./engine.ts";
import { type Driver, type Station, forecast } from "./station.ts";
import { Dialog } from "./Dialog";
import { Handover } from "./Handover";
type Props = {
  station: Station;
  driver: Driver;
  select: (id: string) => void;
  edit: (d: Driver) => void;
  confirm: (outgoing: string[], returned: string[]) => void;
  advance: (expected: string) => void;
};
const loads = ["Light", "Medium", "Heavy"] as const;
export function Desk({
  station,
  driver,
  select,
  edit,
  confirm,
  advance,
}: Props) {
  const { inventory, queue } = station;
  const others = queue.filter((d) => d.id !== driver.id);
  const { best, maximum, candidates } = decide(inventory, driver, others);
  const [dialog, open] = useState<
    "queue" | "why" | "load" | "handover" | Pack
  >();
  const [filter, setFilter] = useState("All batteries");
  const count = required(driver);
  const pair = count === 2;
  const plan = !best && forecast(station, driver);
  const alternative = candidates.find((c) => best && c.served < best.served);
  const protectedDriver =
    alternative &&
    others.find(
      (d) =>
        decide(
          inventory.filter((p) => !best?.packs.includes(p)),
          d,
        ).best &&
        !decide(
          inventory.filter((p) => !alternative.packs.includes(p)),
          d,
        ).best,
    );
  const description = protectedDriver
    ? "Keeps a set for " +
      protectedDriver.name.split(" ")[0] +
      "’s " +
      protectedDriver.km +
      " km trip."
    : best && others.length
      ? "Leaves matches for " +
        best.served +
        " of " +
        others.length +
        " other drivers."
      : "Includes a 10% energy reserve.";
  const setKm = (n: number) =>
    edit({ ...driver, km: Math.min(100, Math.max(1, n)) });
  const selected = (p: Pack) => best?.packs.includes(p);
  const matchable = (p: Pack) => candidates.some((c) => c.packs.includes(p));
  function status(p: Pack) {
    const reason = blockReason(p);
    if (reason) return reason;
    if (selected(p)) return "Best match";
    if (matchable(p)) return "Eligible";
    return pair ? "No fitting pair" : "Short range";
  }
  const rows = inventory
    .filter(
      (p) =>
        filter === "All batteries" ||
        (filter === "Ready only" ? eligible(p) : matchable(p)),
    )
    .sort((a, b) => Number(!!selected(b)) - Number(!!selected(a)));
  return (
    <>
      <div className="panels">
        <section className="panel request">
          <div className="row">
            <h2>
              <UserRound />
              Driver request
            </h2>
            <button className="link" onClick={() => open("queue")}>
              {queue.length} in queue
              <ChevronRight />
            </button>
          </div>
          <button className="driver" onClick={() => open("queue")}>
            <span className="avatar">
              {driver.name
                .split(" ")
                .map((s) => s[0])
                .join("")}
            </span>
            <span>
              <strong>{driver.name}</strong>
              <small>
                {driver.id} <b>·</b> {driver.vehicle} · {count}{" "}
                {pair ? "packs" : "pack"}
              </small>
            </span>
            <ChevronDown />
          </button>
          <div className="row distance">
            <label htmlFor="distance">Trip distance</label>
            <div className="counter">
              <button
                disabled={driver.km === 1}
                aria-label="Decrease distance"
                onClick={() => setKm(driver.km - 1)}
              >
                <Minus />
              </button>
              <strong>{driver.km} km</strong>
              <button
                disabled={driver.km === 100}
                aria-label="Increase distance"
                onClick={() => setKm(driver.km + 1)}
              >
                <Plus />
              </button>
            </div>
          </div>
          <input
            id="distance"
            type="range"
            min="1"
            max="100"
            value={driver.km}
            style={{
              background:
                "linear-gradient(to right,var(--accent) " +
                ((driver.km - 1) / 99) * 100 +
                "%,#e3e8e6 0%)",
            }}
            onChange={(e) => setKm(Number(e.target.value))}
          />
          <div className="row limits">
            <span>1 km</span>
            <span>100 km</span>
          </div>
          <button className="label" onClick={() => open("load")}>
            Vehicle load <CircleHelp />
          </button>
          <div className="loads">
            {loads.map((l, i) => (
              <button
                aria-pressed={l === driver.load}
                key={l}
                onClick={() => edit({ ...driver, load: l })}
              >
                <span className={"bars level" + i}>
                  <i />
                  <i />
                  <i />
                </span>
                {l}
              </button>
            ))}
          </div>
        </section>
        <section
          className={"panel match" + (best ? "" : " miss")}
          aria-live="polite"
        >
          {best ? (
            <>
              <div className={"art" + (pair ? " duo" : "")}>
                <div />
                {pair && <img className="backpack" src="./pack.png" alt="" />}
                <img src="./pack.png" alt="" />
              </div>
              <div className="eyebrow">
                <BadgeCheck />
                Recommended {pair ? "pair" : "battery"}
              </div>
              <div className={"battery" + (pair ? " pair" : "")}>
                <strong>{ids(best.packs)}</strong>
              </div>
              <div className="bays">
                {pair ? "Bays" : "Bay"}{" "}
                {best.packs.map((p) => p.bay).join(" + ")} ·{" "}
                {pair ? "Both fully charged" : "Fully charged"}
              </div>
              <div className="metrics">
                <div>
                  <small>
                    <Route />
                    Est. range
                  </small>
                  <strong>
                    {best.km} <em>km</em>
                  </strong>
                </div>
                <div>
                  <small>
                    <Zap />
                    Charge
                  </small>
                  <strong>
                    100<em>%</em>
                  </strong>
                </div>
                <div>
                  <small>
                    <HeartPulse />
                    Health
                  </small>
                  <strong>
                    {best.packs.map((p) => p.health).join(" / ")}
                    <em>%</em>
                  </strong>
                </div>
              </div>
              {best.stressKm < driver.km ? (
                <div className="explain caution">
                  <TriangleAlert />
                  <span>
                    <strong>Limited margin.</strong> At +20% demand, range with
                    reserve drops to {best.stressKm} km.
                  </span>
                </div>
              ) : (
                <div className="explain">
                  <Check />
                  <span>
                    <strong>{best.km - driver.km} km to spare.</strong>{" "}
                    {description}
                  </span>
                </div>
              )}
              <div className="buttons">
                <button className="primary" onClick={() => open("handover")}>
                  Verify swap <ArrowRight />
                </button>
                <button className="secondary" onClick={() => open("why")}>
                  <Info />
                  Why this {pair ? "pair" : "battery"}?
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="eyebrow">
                <TriangleAlert />
                Swap on hold
              </div>
              <h2>No suitable {pair ? "pair" : "battery"}</h2>
              <p>
                {maximum
                  ? "Best available range is " +
                    maximum +
                    " km, " +
                    (driver.km - maximum) +
                    " km short."
                  : "Insufficient cleared stock for this request."}{" "}
                No batteries will be issued.
              </p>
              {plan ? (
                <>
                  <div className="explain">
                    <Clock3 />
                    <span>
                      <strong>Next possible match in {plan.wait} min.</strong>{" "}
                      {ids(plan.best.packs)} could cover {plan.best.km} km if
                      charging and clearance finish as forecast.
                    </span>
                  </div>
                  <div className="buttons">
                    <button
                      className="primary"
                      onClick={() => advance(ids(plan.best.packs))}
                    >
                      Simulate {plan.wait} min wait <ArrowRight />
                    </button>
                    <button className="secondary" onClick={() => open("why")}>
                      Check range
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="explain">
                    <Info />
                    No forecast meets the request. Keep the driver in the queue
                    and check with station support.
                  </div>
                  <div className="buttons">
                    <button className="primary" onClick={() => open("queue")}>
                      View queue
                    </button>
                    <button className="secondary" onClick={() => open("why")}>
                      Check range
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
      <div className="rail">
        {queue.map((d) => {
          const found = decide(inventory, d).best;
          const wait = !found && forecast(station, d);
          return (
            <button
              className={d === driver ? "active" : ""}
              key={d.id}
              onClick={() => select(d.id)}
              aria-pressed={d === driver}
            >
              <div>
                <strong>{d.name}</strong>
                <small>
                  {required(d)} {required(d) === 1 ? "pack" : "packs"} · {d.km}{" "}
                  km · {d.load}
                </small>
              </div>
              {wait ? (
                <span className="tag short">
                  <Clock3 />
                  {wait.wait} min
                </span>
              ) : !found ? (
                <span className="tag short">Hold</span>
              ) : d === driver ? (
                <Check />
              ) : (
                <ChevronRight />
              )}
            </button>
          );
        })}
      </div>
      <section className="panel inventory">
        <div className="row">
          <h2>
            <Layers3 />
            Battery inventory<span className="count">{inventory.length}</span>
          </h2>
          <label className="filter">
            <SlidersHorizontal />
            {filter}
            <ChevronDown />
            <select
              aria-label="Filter inventory"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {["All batteries", "Ready only", "Trip matches"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Battery ID",
                  "Bay",
                  "Charge",
                  "Health",
                  "Capacity",
                  "Status",
                  "",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  className={selected(p) ? "selected" : ""}
                  onClick={() => open(p)}
                >
                  <td>
                    <button onClick={() => open(p)}>
                      <BatteryFull />
                      {p.id}
                    </button>
                  </td>
                  <td>{p.bay}</td>
                  <td>
                    <div className="charge">
                      <span>
                        <i style={{ width: p.charge + "%" }} />
                      </span>
                      {p.charge}%
                    </div>
                  </td>
                  <td>{p.health}%</td>
                  <td>{eligible(p) ? budget(p) + " Wh" : "—"}</td>
                  <td>
                    <span
                      className={
                        "tag " +
                        (selected(p)
                          ? "chosen"
                          : status(p) === "Eligible"
                            ? "fit"
                            : status(p).startsWith("Short") ||
                                status(p) === "No fitting pair"
                              ? "short"
                              : "")
                      }
                    >
                      {selected(p) && <BadgeCheck />}
                      {status(p)}
                    </span>
                  </td>
                  <td>
                    <ChevronRight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p className="empty">No batteries match this filter.</p>
        )}
      </section>

      {dialog === "handover" && best && (
        <Handover
          driver={driver}
          match={best}
          onClose={() => open(undefined)}
          confirm={confirm}
        />
      )}
      {dialog && dialog !== "handover" && (
        <Dialog
          title={
            dialog === "queue"
              ? "Driver queue"
              : dialog === "why"
                ? "Decision details"
                : dialog === "load"
                  ? "Vehicle load"
                  : dialog.id + " · Bay " + dialog.bay
          }
          onClose={() => open(undefined)}
        >
          {dialog === "queue" ? (
            <>
              <p>
                Choose a request to review its trip and available batteries.
              </p>
              {queue.map((d) => (
                <button
                  className="entry"
                  key={d.id}
                  onClick={() => {
                    select(d.id);
                    open(undefined);
                  }}
                >
                  <strong>{d.name}</strong>
                  <span>{d.vehicle}</span>
                  <span>
                    {d.km} km · {d.load}
                  </span>
                  {d === driver ? <Check /> : <ChevronRight />}
                </button>
              ))}
            </>
          ) : dialog === "load" ? (
            <>
              <p>
                Choose the load expected for the trip. Higher loads use more
                energy in this demo for each {driver.vehicle}.
              </p>
              {loads.map((l) => (
                <div className="entry" key={l}>
                  <strong>{l}</strong>
                  {whPerKm[driver.vehicle][l]} Wh/km
                </div>
              ))}
              <p>
                These illustrative rates need validation with vehicle telemetry.
              </p>
            </>
          ) : dialog === "why" ? (
            <>
              <p>
                {driver.name} · {driver.vehicle} · {driver.km} km ·{" "}
                {driver.load} load
              </p>
              <h3>1. Check the full set</h3>
              <p>
                This request needs {count} fully charged, cleared{" "}
                {pair ? "packs" : "pack"}. Each demo pack gets the lower of
                2,500 Wh × health and a simulated field estimate.{" "}
                {pair
                  ? "Both packs must carry an equal share, so the weaker pack limits the estimate."
                  : ""}
              </p>
              {best ? (
                <div className="formula">
                  {best.packs.map((p) => (
                    <div key={p.id}>
                      {p.id} · {budget(p)} Wh
                    </div>
                  ))}
                  <small>
                    {Math.min(...best.packs.map(budget))} Wh × {count} × 90% ÷ (
                    {consumption(driver)} × 1.10) = {best.km} km rounded down
                  </small>
                </div>
              ) : (
                <div className="formula">
                  {maximum
                    ? "Maximum available range is " + maximum + " km."
                    : "A complete set is unavailable."}{" "}
                  Forecasts never authorize a swap.
                </div>
              )}
              <h3>2. Protect the queue</h3>
              <p>
                Maximize the number of waiting drivers who could still get
                complete sets. Among ties, prefer more trips covered at 20%
                above base consumption, including this one. Then favor this
                trip’s coverage, closer pack capacities, shorter range and fewer
                combined cycles.
              </p>
              {best && (
                <div className="formula">
                  At +20% demand, this set covers {best.stressKm} km.{" "}
                  {best.stressKm < driver.km
                    ? "It would fall below the planned reserve."
                    : "It retains the planned reserve."}
                </div>
              )}
              {candidates.map((c) => (
                <div className="entry" key={ids(c.packs)}>
                  <strong>
                    {ids(c.packs)} {c === best ? "✓" : ""}
                  </strong>
                  <span>{c.km} km</span>
                  <span>
                    {c.served}/{others.length} waiting
                  </span>
                </div>
              ))}
              <small>
                Demo estimates assume 10% energy reserve and 10% extra demand.
                No live telemetry.
              </small>
            </>
          ) : (
            <>
              <p>
                {dialog.cycles} cycles · {dialog.health}% health ·{" "}
                {dialog.charge}% charged
              </p>
              <div className="entry">
                <strong>Station status</strong>
                {dialog.status}
              </div>
              <div className="entry">
                <strong>Upstream check</strong>
                {dialog.release}
              </div>
              <div className="entry">
                <strong>Health estimate</strong>
                {dialog.health * 25} Wh
              </div>
              <div className="entry">
                <strong>Field estimate</strong>
                {dialog.fieldWh} Wh
              </div>
              <p>
                {driver.name} · {status(dialog)}
              </p>
              <small>Simulated full-charge capacity and release data.</small>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
