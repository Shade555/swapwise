import { useMemo, useState } from "react";
import { FlaskConical, Shuffle } from "lucide-react";
import { simulate } from "./sim.ts";
export function Lab() {
  const [seed, setSeed] = useState(42);
  const [mixed, setMixed] = useState(true);
  const [ahead, setAhead] = useState(3);
  const data = useMemo(
    () => simulate(seed, ahead, 250, 12, mixed),
    [seed, mixed, ahead],
  );
  const ours = data[2];
  const gain = ours.served - data[0].served;
  return (
    <section className="panel lab">
      <div className="row">
        <h2>
          <FlaskConical />
          Shift simulation
        </h2>
        <button className="secondary" onClick={() => setSeed(seed + 1)}>
          <Shuffle />
          New sample
        </button>
      </div>
      <p>
        Run three policies on the same 250 synthetic batches of 12 batteries and
        12 driver requests. Each battery can be used once per batch.
      </p>
      <div className="settings">
        <label>
          Mounts
          <select
            value={mixed ? "Mixed" : "Universal"}
            onChange={(e) => setMixed(e.target.value === "Mixed")}
          >
            <option>Mixed</option>
            <option>Universal</option>
          </select>
        </label>
        <label>
          Queue preview
          <select
            value={ahead}
            onChange={(e) => setAhead(Number(e.target.value))}
          >
            {[0, 1, 3, 6, 11].map((n) => (
              <option value={n} key={n}>
                {n} waiting
              </option>
            ))}
          </select>
        </label>
        <button
          className="link"
          onClick={() => {
            setSeed(42);
            setAhead(3);
            setMixed(true);
          }}
        >
          Seed {seed} · Restore defaults
        </button>
      </div>
      <h3>Requests covered out of {ours.total.toLocaleString("en-US")}</h3>
      {data.map((d) => (
        <div key={d.policy} className="chart">
          <div className="row">
            <strong>{d.policy}</strong>
            <span>
              {d.served} · {d.rate.toFixed(1)}%
            </span>
          </div>
          <div className="track">
            <div
              style={{
                width: d.rate + "%",
                background: d === ours ? "var(--accent)" : "#9eafa9",
              }}
            />
          </div>
        </div>
      ))}
      <div className="formula">
        Swapwise covered {Math.abs(gain)} {gain >= 0 ? "more" : "fewer"}{" "}
        requests than highest charge.{" "}
        {ours.served === data[1].served
          ? "It tied shortest fit."
          : "It covered " +
            Math.abs(ours.served - data[1].served) +
            (ours.served > data[1].served ? " more" : " fewer") +
            " than shortest fit."}
      </div>
      <details>
        <summary>How to interpret these results</summary>
        <p>
          Every policy checks ready state, compatibility and the same range
          estimate. Highest charge picks the fullest suitable pack. Shortest fit
          picks the smallest suitable range. Swapwise maximizes the number of
          compatible matches left in the visible queue, then saves flexible
          packs and longer ranges.
        </p>
        <p>
          Mixed batches draw equally likely dedicated e-cart, dedicated
          e-rickshaw or dual mounts. Universal batches allow every pack to fit
          both vehicle types. Trips span 20–60 km. No recharging, deliveries or
          actual trip outcomes are simulated. Coverage is an estimate, not a
          measured completion rate.
        </p>
      </details>
    </section>
  );
}
