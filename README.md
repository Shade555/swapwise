# Swapwise

**Which battery should leave the station right now?** Ravi needs 38 km. Priya needs 56 km. The fullest battery is the only one that can cover Priya's trip. Swapwise gives Ravi the 51 km pack and keeps the 59 km pack available.

[Open the interactive demo](https://shade555.github.io/swapwise/) · [Pitch and validation plan](docs/pitch.md) · [HackSmart 2.0, Track 1](https://spaces.geekroom.co.in/hackathons/hacksmart-2)

This independent prototype uses fictional people, stations, packs, mount rules and energy estimates. It does not connect to Battery Smart, control real batteries or certify a vehicle's range.

## Try it in 90 seconds

1. Open **Swap desk** and click **Why this battery?** Compare B-204 to B-107. The number of other requests that could be served falls from two to one if Ravi takes B-107.
2. Change the trip distance or load. The desk updates immediately. Return to 38 km and Medium. Confirm the swap. Priya gets the only remaining recommendation for her 56 km trip.
3. Choose **Neha Verma** from the queue. Her e-cart needs 46 km at heavy load. The best local fit gives only 37 km. Select **Simulate delivery** to add B-810 from another demo station, then confirm its 48 km recommendation. Try 100 km for the case where even a transfer cannot help.
4. Open **Shift log** to inspect receipts or export JSON. **Reset demo** restores the station in this browser.
5. Open **Impact lab** to change the visible queue, battery compatibility or sample. Try universal mounts to see when a simpler method is just as good.

## Run locally

Use Node.js 24 or later, npm and a modern browser on localhost or HTTPS. No credentials or backend services are required.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For a rehearsal without internet, run the production build and preview on the presentation laptop. All assets are local.

```sh
npm test
npm run benchmark
npm run build
npm run preview
```

## How a decision works

1. Filter out issued, charging, inspection, incompatible and invalid packs. This demo assumes upstream hardware marks dispatchable packs ready. A dual mount can serve either vehicle in the model.
2. Estimate range in whole kilometres, rounded down. SOC and SOH below are fractions. The constants are examples awaiting calibration.

   ```text
   available Wh = 3000 × SOC × SOH × 0.90
   estimated km = floor(available Wh / (Wh per km × 1.10))
   light / medium / heavy = 34 / 41 / 49 Wh per km
   ```

3. For every suitable pack, remove it temporarily. Find a maximum matching between the remaining packs and the waiting drivers using augmenting paths. The score counts distinct feasible assignments. A pack can never cover two drivers at once. This is a forecast of what remains possible, not a reservation.
4. Prefer the highest remaining coverage, then a dedicated mount, shorter sufficient range, fewer past cycles, and finally battery ID. The current driver always takes priority over hypothetical future demand. Cycle count only breaks ties. We make no battery lifespan claim.
5. If no option fits, block issuance. Recheck the exact same rules against the simulated spare. If that also fails, keep the driver queued for station support.
6. On confirmation, take a Web Lock, check the station revision, recompute the choice and save the receipt and inventory together in local storage. Tabs in one browser share demo state. Edits to trip inputs are drafts until a station transaction. This is a single-device demonstration.

## Reproduce the comparison

The default seed (42) generates 250 batches of 12 packs and 12 requests. All methods see the same arrivals and use the same eligibility and range checks. Swapwise previews the next three waiting requests. The alternatives choose either the highest charge or the shortest sufficient estimated range. There is no replenishment, delivery or pack reuse during a batch.

| Mode | Highest charge | Shortest fit | Swapwise |
| --- | ---: | ---: | ---: |
| Mixed mounts | 2,204 | 2,362 | **2,401** |
| Universal mounts | 2,300 | 2,525 | **2,525** |

Each value counts requests assigned a suitable pack out of 3,000 synthetic arrivals. These are modeled assignments. Real trip completion, reduced wear, operator time and revenue effects remain unmeasured. The universal scenario changes only the compatibility rules. It shows why real fleet compatibility must be verified before adopting a more complex algorithm.

The benchmark also times 1,000 decisions after warming up for each stock size. It excludes rendering, data access and physical swap time. The tests check the matching score against exhaustive enumeration on 200 small random instances.

## Engineering notes

- [Decision engine](src/engine.ts) and [station transitions](src/station.ts) are independent of React.
- [Simulation](src/sim.ts) shares the same decision code as the desk. [Tests](tests/engine.test.ts) include the published replay counts.
- Each station can compute independently. For P packs and Q waiting drivers, trying every candidate with augmenting paths costs at most O(P²Q² + P log P) for positive Q. Bound the preview horizon for busy stations. Production would require an authoritative inventory service, authenticated operators, fresh telemetry and atomic cross-device reservations.
- React, TypeScript and Vite power the UI. Icons come from Lucide and the Inter font is served locally through Fontsource. The battery render is AI-generated for this demo.
