import { useState } from "react";
import { auditCSV, sampleCSV } from "./audit.ts";
export function Audit() {
  const [csv, setCSV] = useState(sampleCSV);
  const [rows, setRows] = useState<ReturnType<typeof auditCSV>>();
  const [error, setError] = useState("");
  function edit(value: string) {
    setCSV(value);
    setError("");
    setRows(undefined);
  }
  function check() {
    try {
      setRows(auditCSV(csv));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid CSV");
    }
  }
  const passed = rows?.filter((r) => r.pass) ?? [];
  const misses = passed.filter((r) => !r.retained);
  const holds = rows?.filter((r) => !r.pass && r.retained) ?? [];
  return (
    <div className="audit">
      <h2>Check the range rule</h2>
      <p>
        Replay completed trips on the sets actually issued. Use the fictional
        example or paste authorized, anonymous readings. Processing stays in
        this tab. Leaving the view clears the input.
      </p>
      <details>
        <summary>CSV format and limits</summary>
        <p>
          One trip per line, up to 5,000 trips. Use E-scooter or E-rickshaw,
          Light, Medium or Heavy, and 1–100 whole km. Enter the estimated
          full-charge capacity before dispatch, then the energy used over that
          exact distance for each pack, all in Wh (0–2,500, excluding zero).
          Leave the second pack fields empty for scooters. Include only full,
          cleared sets. Omit names, IDs and routes.
        </p>
        <p>
          This checks an estimate against energy usage. Completed trips alone
          may hide interruptions. It cannot measure the effect of a different
          allocation.
        </p>
      </details>
      <div className="row">
        <label htmlFor="csv">
          {csv === sampleCSV ? "Synthetic sample" : "Trip readings"} · CSV
        </label>
        <button className="link" onClick={() => edit(sampleCSV)}>
          Restore sample
        </button>
      </div>
      <textarea
        id="csv"
        spellCheck={false}
        autoComplete="off"
        value={csv}
        onChange={(e) => edit(e.target.value)}
      />
      <button className="primary" onClick={check}>
        Check readings
      </button>
      {error && (
        <p className="bad" role="alert">
          {error}
        </p>
      )}
      {rows && (
        <div aria-live="polite">
          <h3>
            {rows.length} trips checked · {passed.length} predicted to fit
          </h3>
          <div className="formula">
            {misses.length} of {passed.length} predicted fits used more than 90%
            of at least one pack’s estimated capacity. {holds.length} of{" "}
            {rows.length - passed.length} predicted holds retained the reserve.
          </div>
          {rows
            .filter((r) => r.pass !== r.retained)
            .slice(0, 10)
            .map((r) => (
              <div className="entry" key={r.row}>
                <strong>
                  Row {r.row} · {r.trip.vehicle}
                </strong>
                <span>
                  {r.trip.km} km · estimate {r.predicted} km
                </span>
                <span>{r.pass ? "Reserve missed" : "Conservative hold"}</span>
              </div>
            ))}
          <small>
            Shows up to ten disagreements. The reserve is 10% per pack.
          </small>
        </div>
      )}
    </div>
  );
}
