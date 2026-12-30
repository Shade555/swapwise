import { Dialog } from "./Dialog";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  History,
  ChartNoAxesCombined,
  MapPin,
  RotateCcw,
  X,
  Check,
  ChevronRight,
  UsersRound,
  Download,
} from "lucide-react";
import {
  initial,
  issue,
  advance,
  type Station,
  type Driver,
} from "./station.ts";
import { ids, required } from "./engine.ts";
import { Desk } from "./Desk";
import { Lab } from "./Lab";
import "@fontsource-variable/inter";
import "./style.css";
import "./v2.css";

const key = "swapwise:demo:v2";
function readStation(): Station {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : initial();
}
const tabs = [
  ["Swap desk", ArrowLeftRight],
  ["Shift log", History],
  ["Impact lab", ChartNoAxesCombined],
] as const;
function App() {
  const [tab, setTab] = useState(0);
  const [station, setStation] = useState(readStation);
  const [driverId, setDriverId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Driver>>({});
  const [reset, setReset] = useState(false);
  const [toast, setToast] = useState("");
  const queue = station.queue.map((d) => drafts[d.id] ?? d);
  const driver = queue.find((d) => d.id === driverId) ?? queue[0];
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === key || e.key === null) {
        setStation(readStation());
        setDrafts({});
        setToast("Station updated in another tab.");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3800);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  async function commit(change: (s: Station) => Station, message: string) {
    try {
      await navigator.locks.request(key, () => {
        const current = readStation();
        if (current.revision !== station.revision) {
          setStation(current);
          setDrafts({});
          throw Error("Station changed. Check your match again.");
        }
        const next = change({ ...current, queue });
        localStorage.setItem(key, JSON.stringify(next));
        setStation(next);
        setDrafts({});
        setToast(message);
      });
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not save this change.");
    }
  }
  function restart() {
    setReset(false);
    void commit(
      () => ({ ...initial(), revision: crypto.randomUUID() }),
      "Demo restored",
    );
    setTab(0);
    setDriverId("");
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <img src="./mark.svg" width="36" alt="" />
            Swapwise
          </div>
          <nav>
            {tabs.map(([label, Icon], i) => (
              <button
                key={label}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  setToast("");
                  setTab(i);
                }}
              >
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          <div className="location">
            <MapPin />
            Sector 62, Gurugram
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <h1>{tabs[tab][0]}</h1>
          <div className="tools">
            <span className="demo">
              <i />
              Demo station
            </span>
            <button className="plain" onClick={() => setReset(true)}>
              <RotateCcw />
              Reset demo
            </button>
          </div>
        </div>
        {tab === 0 &&
          (driver ? (
            <Desk
              key={station.revision + driver.id}
              station={{ ...station, queue }}
              driver={driver}
              select={(id) => {
                setToast("");
                setDriverId(id);
              }}
              edit={(d) => setDrafts({ ...drafts, [d.id]: d })}
              confirm={(outgoing, returned) =>
                commit(
                  (s) => issue(s, driver, outgoing, returned),
                  outgoing.join(" + ") + " issued to " + driver.name,
                )
              }
              advance={(expected) =>
                commit(
                  (s) => advance(s, driver, expected),
                  "Demo clock advanced. Inventory rechecked.",
                )
              }
            />
          ) : (
            <div className="panel empty">
              <Check />
              <h2>All drivers served</h2>
              <p>Every swap in this demo has a receipt.</p>
              <button className="primary" onClick={() => setTab(1)}>
                View shift log
              </button>
            </div>
          ))}
        {tab === 1 && <Log station={station} back={() => setTab(0)} />}
        {tab === 2 && <Lab />}
        <footer>
          HackSmart 2.0 · Track 1{" "}
          <span>Simulated inventory and range estimates · Demo only</span>
        </footer>
      </main>
      {reset && (
        <Dialog title="Reset demo station?" onClose={() => setReset(false)}>
          <p>
            This restores four driver requests and nine batteries. It clears
            this browser’s demo receipts and trip edits.
          </p>
          <div className="buttons">
            <button className="secondary" onClick={() => setReset(false)}>
              Cancel
            </button>
            <button className="primary" onClick={restart}>
              Reset demo
            </button>
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button aria-label="Dismiss" onClick={() => setToast("")}>
            <X />
          </button>
        </div>
      )}
    </>
  );
}
function Log({ station, back }: { station: Station; back: () => void }) {
  const [selected, set] = useState<number>();
  const item = station.log.find((r) => r.time === selected);
  return (
    <div className="panel log">
      {!station.log.length ? (
        <div className="empty">
          <UsersRound />
          <h2>No swaps yet</h2>
          <p>
            Verify a return and issue a set at the desk to see the decision
            record here.
          </p>
          <button className="primary" onClick={back}>
            Go to swap desk
          </button>
        </div>
      ) : (
        <>
          <div className="row">
            <h2>
              {station.log.length} completed{" "}
              {station.log.length === 1 ? "swap" : "swaps"}
            </h2>
            <a
              className="secondary"
              download="swapwise-demo.json"
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(JSON.stringify(station.log, null, 2))
              }
            >
              <Download />
              Export JSON
            </a>
          </div>
          {station.log.map((r) => (
            <button className="entry" key={r.time} onClick={() => set(r.time)}>
              <strong>{ids(r.packs)}</strong>
              <span>{r.driver.name}</span>
              <span>
                {r.driver.km} km · {r.driver.load}
              </span>
              <span className="good">+{r.km - r.driver.km} km</span>
              <ChevronRight />
            </button>
          ))}
        </>
      )}
      {item && (
        <Dialog
          title={"Swap receipt · " + ids(item.packs)}
          onClose={() => set(undefined)}
        >
          <p>
            {new Date(item.time).toLocaleString()} · {required(item.driver)}{" "}
            returned
          </p>
          <div className="formula">
            Returned {item.returned.join(" + ")}
            <small>Issued {ids(item.packs)}</small>
          </div>
          <p>
            {item.packs
              .map(
                (p) => p.id + " · bay " + p.bay + " · " + p.health + "% health",
              )
              .join(" / ")}
          </p>
          <h3>
            {item.driver.name} · {item.driver.id}
          </h3>
          <p>
            {item.driver.vehicle} · {item.driver.km} km · {item.driver.load}{" "}
            load
          </p>
          <p>
            Estimated range with reserve was {item.km} km, leaving{" "}
            {item.km - item.driver.km} km beyond this request. At 20% above base
            consumption the estimate was {item.stressKm} km.
          </p>
          <p>
            After allocation, {item.served} of {item.waiting} other drivers
            could still be matched.
          </p>
        </Dialog>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
