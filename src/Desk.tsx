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
  Truck,
  HeartPulse,
  CircleHelp,
} from "lucide-react";
import { decide, fits, range, whPerKm, eligible, type Pack } from "./engine.ts";
import { type Driver, type Station, canDeliver, spare } from "./station.ts";
import { Dialog } from "./Dialog";
type Props = {
  station: Station;
  driver: Driver;
  select: (id: string) => void;
  edit: (d: Driver) => void;
  confirm: (id: string) => void;
  transfer: () => void;
};
const loads = ["Light", "Medium", "Heavy"] as const;
export function Desk({
  station,
  driver,
  select,
  edit,
  confirm,
  transfer,
}: Props) {
  const { inventory, queue } = station;
  const others = queue.filter((d) => d.id !== driver.id);
  const result = decide(inventory, driver, others);
  const { best, maximum, candidates } = result;
  const [dialog, open] = useState<"queue" | "why" | "load" | Pack>();
  const [filter, setFilter] = useState("All batteries");
  const protectedDriver =
    best &&
    others.find((d) => {
      const options = inventory.filter(
        (p) => eligible(p) && fits(p, d) && range(p, d.load) >= d.km,
      );
      return (
        options.length === 1 &&
        options[0] !== best.pack &&
        candidates.some((c) => c.pack === options[0] && c.served < best.served)
      );
    });
  const saved =
    protectedDriver &&
    inventory.find(
      (p) =>
        eligible(p) &&
        fits(p, protectedDriver) &&
        range(p, protectedDriver.load) >= protectedDriver.km,
    );
  const description =
    protectedDriver && saved
      ? "Keeps " +
        saved.id +
        " available for " +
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
  function status(p: Pack) {
    if (p.status !== "Ready") return p.status;
    if (!eligible(p)) return "Check data";
    if (!fits(p, driver)) return "Incompatible";
    if (p === best?.pack) return "Best match";
    const diff = range(p, driver.load) - driver.km;
    return diff < 0 ? "Short by " + -diff + " km" : "Eligible";
  }
  const rows = inventory
    .filter(
      (p) =>
        filter === "All batteries" ||
        (filter === "Ready only"
          ? eligible(p)
          : candidates.some((c) => c.pack === p)),
    )
    .sort((a, b) => Number(b === best?.pack) - Number(a === best?.pack));
  const canTransfer = canDeliver(station, driver);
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
                {driver.id} <b>·</b> {driver.vehicle}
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
              <div className="art">
                <div />
                <img src="./pack.png" alt="" />
              </div>
              <div className="eyebrow">
                <BadgeCheck />
                Recommended battery
              </div>
              <div className="battery">
                <strong>{best.pack.id}</strong>
                <span>Bay {best.pack.bay}</span>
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
                    {best.pack.charge}
                    <em>%</em>
                  </strong>
                </div>
                <div>
                  <small>
                    <HeartPulse />
                    Health
                  </small>
                  <strong>
                    {best.pack.health}
                    <em>%</em>
                  </strong>
                </div>
              </div>
              <div className="explain">
                <Check />
                <span>
                  <strong>{best.km - driver.km} km to spare.</strong>{" "}
                  {description}
                </span>
              </div>
              <div className="buttons">
                <button
                  className="primary"
                  onClick={() => confirm(best.pack.id)}
                >
                  Confirm swap <ArrowRight />
                </button>
                <button className="secondary" onClick={() => open("why")}>
                  <Info />
                  Why this battery?
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="eyebrow">
                <TriangleAlert />
                Swap on hold
              </div>
              <h2>No suitable battery</h2>
              <p>
                {maximum
                  ? "The best compatible pack covers " +
                    maximum +
                    " km, " +
                    (driver.km - maximum) +
                    " km short of the trip."
                  : "No ready pack fits this vehicle."}{" "}
                No battery will be issued.
              </p>
              {canTransfer ? (
                <>
                  <div className="explain">
                    <Truck />
                    <span>
                      Sector 57 has {spare.id} with {range(spare, driver.load)}{" "}
                      km of estimated range. Simulate bringing it here before
                      confirming.
                    </span>
                  </div>
                  <div className="buttons">
                    <button className="primary" onClick={transfer}>
                      Simulate delivery <ArrowRight />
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
                    No suitable transfer available. Keep this request in the
                    queue and refer the trip to station support.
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
                  "Est. range",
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
                  className={p === best?.pack ? "selected" : ""}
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
                  <td>
                    {eligible(p) && fits(p, driver)
                      ? range(p, driver.load) + " km"
                      : "—"}
                  </td>
                  <td>
                    <span
                      className={
                        "tag " +
                        (p === best?.pack
                          ? "chosen"
                          : status(p) === "Eligible"
                            ? "fit"
                            : status(p).startsWith("Short")
                              ? "short"
                              : "")
                      }
                    >
                      {p === best?.pack && <BadgeCheck />}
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
      {dialog && (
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
                energy in this demo.
              </p>
              {loads.map((l) => (
                <div className="entry" key={l}>
                  <strong>{l}</strong>
                  {whPerKm[l]} Wh/km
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
              <h3>1. Check trip coverage</h3>
              <p>
                Only ready, compatible packs with enough estimated range
                qualify. Each demo pack starts at 3,000 Wh rated capacity. We
                reserve 10% of the available energy and add 10% to consumption.
              </p>
              {(best?.pack ?? result.strongest) && (
                <div className="formula">
                  {(best?.pack ?? result.strongest)!.id} · 3,000 ×{" "}
                  {(best?.pack ?? result.strongest)!.charge}% ×{" "}
                  {(best?.pack ?? result.strongest)!.health}% × 90% ÷ (
                  {whPerKm[driver.load]} × 1.10) ≈ {best?.km ?? maximum} km{" "}
                  <small>Rounded down · Illustrative estimates</small>
                </div>
              )}
              <h3>2. Protect the queue</h3>
              <p>
                For each possible choice, count how many other drivers could
                still receive distinct suitable packs. Use the highest count.
                Break ties by saving dual mounts, then longer ranges, then
                choosing fewer cycles and finally battery ID.
              </p>
              {candidates.length ? (
                candidates.map((c) => (
                  <div className="entry" key={c.pack.id}>
                    <strong>
                      {c.pack.id} {c === best ? "✓" : ""}
                    </strong>
                    <span>{c.km} km</span>
                    <span>{c.pack.mount}</span>
                    <span>
                      {c.served}/{others.length} waiting
                    </span>
                  </div>
                ))
              ) : (
                <p>No local pack qualifies.</p>
              )}
            </>
          ) : (
            <>
              <p>
                {dialog.mount === "Dual"
                  ? "Fits both vehicles"
                  : dialog.mount + " only"}{" "}
                · {dialog.cycles} cycles
              </p>
              <div className="entry">
                <strong>Station status</strong>
                {dialog.status}
              </div>
              <div className="entry">
                <strong>Charge</strong>
                {dialog.charge}%
              </div>
              <div className="entry">
                <strong>Health</strong>
                {dialog.health}%
              </div>
              <p>
                {driver.name} · {status(dialog)}
                {eligible(dialog) && fits(dialog, driver)
                  ? " · " + range(dialog, driver.load) + " km estimated"
                  : ""}
              </p>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
