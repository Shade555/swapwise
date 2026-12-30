import { useMemo, useState } from "react";
import { FlaskConical, Shuffle } from "lucide-react";
import { simulate } from "./sim.ts";
import { Audit } from "./Audit.tsx";
export function Lab() {
  const [audit, setAudit] = useState(false);
  const [seed, setSeed] = useState(42);
  const [extra, setExtra] = useState(15);
  const [ahead, setAhead] = useState(3);
  const data = useMemo(
    () => simulate(seed, ahead, 250, 12, extra),
    [seed, extra, ahead],
  );
  const ours = data[2];
  return (
    <section className="panel lab">
      <div className="labtabs">
        <button aria-pressed={!audit} onClick={() => setAudit(false)}>
          Simulation
        </button>
        <button aria-pressed={audit} onClick={() => setAudit(true)}>
          Trip replay
        </button>
      </div>
      {audit ? (
        <Audit />
      ) : (
        <>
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
            What if the trip uses more energy than planned? Replay 3,000
            synthetic requests across 250 batches of 12 full packs. Each scooter
            needs one pack and each rickshaw needs two.
          </p>
          <div className="settings">
            <label>
              Energy above base
              <select
                value={extra}
                onChange={(e) => setExtra(Number(e.target.value))}
              >
                {[0, 10, 15, 20, 25, 30].map((n) => (
                  <option value={n} key={n}>
                    +{n}%
                  </option>
                ))}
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
                setExtra(15);
              }}
            >
              Seed {seed} · Restore defaults
            </button>
          </div>
          <h3>Requests covered with 10% reserve</h3>
          <div className="legend">
            <span>Covered</span>
            <span>Below reserve</span>
            <span>Held</span>
          </div>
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
                  style={{ width: d.rate + "%", background: "var(--accent)" }}
                />
                <div
                  style={{
                    width: (100 * d.belowReserve) / d.total + "%",
                    background: "#e9ac48",
                  }}
                />
              </div>
              <small>
                {d.issued} issued · {d.belowReserve} below reserve · {d.held}{" "}
                held
              </small>
            </div>
          ))}
          <div className="formula">
            {data.slice(0, 2).map((d) => (
              <div key={d.policy}>
                Swapwise{" "}
                {ours.served === d.served
                  ? "tied"
                  : "covered " +
                    Math.abs(ours.served - d.served) +
                    (ours.served > d.served ? " more" : " fewer") +
                    " requests than"}{" "}
                {d.policy.toLowerCase()}.
              </div>
            ))}
          </div>
          <details>
            <summary>What does this measure?</summary>
            <p>
              Every method requires a complete set that covers the trip at 10%
              above base demand. Longest range takes the farthest-reaching set.
              Shortest fit uses the least total capacity that qualifies.
              Swapwise protects waiting requests and checks a second scenario at
              +20% before breaking ties.
            </p>
            <p>
              The energy setting changes only the evaluation after allocation.
              Below reserve means the modeled trip would use some of the
              reserved energy or more. Held requests never received a set. No
              batteries recharge during a batch. These are synthetic stress
              tests, with no measured trip outcomes.
            </p>
          </details>
        </>
      )}
    </section>
  );
}
