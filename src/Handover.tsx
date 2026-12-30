import { useState, useRef, useEffect } from "react";
import { ScanLine, Check, ArrowRight } from "lucide-react";
import { type Match, ids } from "./engine.ts";
import { type Driver, sameIds } from "./station.ts";
import { Dialog } from "./Dialog";
type Props = {
  driver: Driver;
  match: Match;
  onClose: () => void;
  confirm: (outgoing: string[], returned: string[]) => void;
};
export function Handover({ driver, match, onClose, confirm }: Props) {
  const scanner = useRef<HTMLInputElement>(null);
  useEffect(() => {
    scanner.current?.focus();
  }, []);
  const [returned, setReturned] = useState<string[]>([]);
  const [outgoing, setOutgoing] = useState<string[]>([]);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const send = match.packs.map((p) => p.id);
  const inDone = sameIds(returned, driver.returnIds);
  const complete = inDone && sameIds(outgoing, send);
  const target = inDone ? send : driver.returnIds;
  const scanned = inDone ? outgoing : returned;
  function scan(raw: string) {
    scanner.current?.focus();
    const id = raw.trim().toUpperCase();
    setValue("");
    if (scanned.includes(id))
      return setError("Already checked. Scan the other battery.");
    if (!target.includes(id))
      return setError(
        inDone
          ? "Wrong outgoing battery. Check the bay."
          : "This return does not match the driver.",
      );
    setError("");
    if (inDone) setOutgoing([...outgoing, id]);
    else setReturned([...returned, id]);
  }
  return (
    <Dialog title="Verify swap" onClose={onClose}>
      <p>
        {driver.name} · {driver.vehicle} · {driver.km} km
      </p>
      {[driver.returnIds, send].map((group, i) => (
        <div className="scanrow" key={i}>
          <div className="row">
            <strong>
              {i === 0 ? "1. Collect returns" : "2. Check outgoing IDs"}
            </strong>
            <small>
              {[returned, outgoing][i].length} / {group.length}
            </small>
          </div>
          <div className="chips">
            {group.map((id, j) => (
              <span
                key={id}
                className={
                  [returned, outgoing][i].includes(id) ? "checked" : ""
                }
              >
                {[returned, outgoing][i].includes(id) && <Check />}
                {id}
                {i === 1 ? " · Bay " + match.packs[j].bay : ""}
              </span>
            ))}
          </div>
        </div>
      ))}
      {complete ? (
        <div className="formula">
          IDs verified. Issue {ids(match.packs)} to {driver.name}.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scan(value);
          }}
        >
          <label htmlFor="scan">
            {inDone ? "Outgoing" : "Return"} battery ID
          </label>
          <div className="row">
            <input
              ref={scanner}
              id="scan"
              autoComplete="off"
              value={value}
              placeholder="Scan or type ID"
              onChange={(e) => setValue(e.target.value)}
            />
            <button
              type="submit"
              className="secondary"
              disabled={!value.trim()}
            >
              Check
            </button>
          </div>
          {error && (
            <p role="alert" className="bad">
              {error}
            </p>
          )}
          <button
            type="button"
            className="link simulator"
            onClick={() => {
              setError("");
              setReturned(driver.returnIds);
              setOutgoing(send);
            }}
          >
            {" "}
            <ScanLine /> Simulate remaining scans
          </button>
        </form>
      )}
      <div className="buttons">
        <button
          className="primary"
          disabled={!complete}
          onClick={() => {
            confirm(outgoing, returned);
            onClose();
          }}
        >
          Confirm swap <ArrowRight />
        </button>
        <button className="secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
      <small>
        Demo IDs only. A keyboard scanner can enter each ID with Enter.
      </small>
    </Dialog>
  );
}
