# Swapwise

**Ravi needs 58 km. Priya needs 78 km. Which two batteries should leave first?**

Five packs are fully charged. Only two can meet Priya’s trip together. Swapwise recommends a 70 km pair for Ravi, explains the choice, and checks that both batteries coming back and both going out match the handover.

[Try the demo](https://shade555.github.io/swapwise/) · [Operating research](docs/research.md) · [Pitch guide](docs/pitch.md) · [HackSmart 2.0, Track 1](https://spaces.geekroom.co.in/hackathons/hacksmart-2)

This independent prototype models the one-pack and two-pack exchanges described in [Battery Smart’s draft prospectus, printed p. 253](https://www.sebi.gov.in/sebi_data/attachdocs/dec-2026/1798523345659.PDF#page=258). People, pack readings, release events and trip outcomes are fictional. There is no live Battery Smart integration. Do not use this prototype for physical dispatch.

## Try it in two minutes

1. In **Swap desk**, open **Why this pair?** Compare B-204 + B-318 with B-107 + B-512. The latter leaves only one other request feasible. The recommended pair leaves two.
2. Choose **Verify swap**. Try a wrong ID, then check R-110 and R-111, followed by B-204 and B-318. A keyboard scanner can enter an ID followed by Enter. **Simulate remaining scans** fills the demo IDs. Confirm once. Inspect both sides of the exchange in **Shift log** or download the JSON.
3. Return to the desk. Priya has an exact 78 km match with a visible stress warning. Choose Amit to see a one-pack scooter swap.
4. Select Neha. Her heavy-load request is on hold. Advance 14 simulated minutes to see two charged packs clear and the match recompute. Try a 100 km heavy trip to see the no-forecast case.
5. Open **Impact lab**. Change energy use, queue preview or seed. Under **Trip replay**, check the six sample readings and inspect two disagreements with the rule. The sample includes one reserve miss and one conservative hold.
6. **Reset demo** restores the starting requests and inventory for this browser.

## Run and verify

Use Node.js 24 or later and a modern browser on localhost or HTTPS. No credentials or backend services are required.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. For a local presentation, build and preview on the presentation laptop. Fonts, icons and artwork ship with the app.

```sh
npm test
npm run benchmark
npm run benchmark -- --sweep
npm run build
npm run preview
```

## How allocation works

- **Eligibility.** Exclude incomplete charge, missing or invalid capacity, stale or uncleared data, inspection, charging and previously issued stock. A scooter needs one pack and a rickshaw needs two distinct packs. All cleared stock belongs to one compatible demo pool.
- **Range.** Use the lower of health-adjusted nominal capacity and a simulated field estimate. Assume the weaker pack limits equal contributions. Round down after accounting for the energy reserve and extra demand.

  ```text
  pack Wh = min(2,500 × health fraction, field Wh)
  range km = floor(weakest pack Wh × pack count × 0.90 / (Wh per km × 1.10))
  light / medium / heavy = 17 / 20 / 24 Wh per km for a scooter
  light / medium / heavy = 42 / 50 / 60 Wh per km for a rickshaw
  ```

- **Queue.** For every qualifying set, remove it temporarily and maximize the number of waiting drivers who could still receive complete sets. Sort requests from highest to lowest per-pack energy requirement. Every pack used for a stricter request also qualifies for a looser one. A dynamic program tracks the fewest packs needed to cover each possible number of drivers. This property depends on the shared-pool assumption.
- **Ties.** Prefer more covered requests at +20% consumption, including the current trip. Then favor the current trip's stressed range up to its requirement, a smaller capacity gap within the pair, shorter sufficient range, and fewer cycles. Sorted IDs make remaining ties deterministic.
- **No match.** Hold the request. The forecast searches future demo clearance events for a complete fit. Advancing the simulation applies those events and recomputes the recommendation. It never issues a pack automatically.
- **Handover.** Verify returned IDs before outgoing IDs. On confirmation, take a Web Lock, check the revision and recompute the match. Save the issued set and receipt together in local storage. Returned IDs remain on the receipt outside ready stock. Tabs share state in one browser profile. This version uses a separate storage key so old single-pack logs are left untouched.

See the [engine](src/engine.ts), [station transactions](src/station.ts) and [tests](tests/engine.test.ts). With P packs and Q waiting drivers, there are at most P(P−1)/2 pairs. Each gets two O(Q²) queue checks after shared preprocessing. The benchmark times the decision function only. It excludes scans, rendering, data fetches and physical handling.

## Reproducible stress test

Each seed generates 250 batches of 12 full packs and 12 requests. Vehicle types are equally likely. Scooter trips span 35–100 km and rickshaw trips 35–85 km. Packs do not recharge during a batch. Each method uses the same eligibility and range checks. Longest range picks the farthest-reaching set. Shortest fit minimizes total allocated capacity. Swapwise can see the next three requests by default. Previewing future arrivals is an optimistic assumption if drivers have not checked in.

Each value counts requests that received a set **and** stayed within the modeled 10% reserve. The evaluation setting changes consumption after allocation. A reserve miss does not necessarily mean a vehicle stopped.

| Consumption over base | Longest range | Shortest fit | Swapwise |
| --- | ---: | ---: | ---: |
| Seed 42, base, out of 3,000 | 1,961 | 2,030 | 2,030 |
| Seed 42, +15% | 1,840 | 1,687 | 1,909 |
| Seed 42, +25% | 1,621 | 1,445 | 1,490 |
| Seeds 1–30, base, out of 90,000 | 58,984 | 60,960 | 60,822 |
| Seeds 1–30, +15% | 55,109 | 50,518 | 56,954 |
| Seeds 1–30, +25% | 47,559 | 42,632 | 43,934 |

The policies trade stock conservation against margin. Swapwise's second scenario helps at moderate stress. The longest-range policy leads under higher stress. These synthetic comparisons do not measure Battery Smart performance. Our earlier mount-based results have been retired.

## Validate with readings

**Impact lab → Trip replay** runs [a local CSV check](src/audit.ts) for up to 5,000 rows. It compares estimated trip coverage on an issued set with measured energy use per pack. Use only authorized anonymized records. The app does not upload or persist pasted rows. See the [evidence table and pilot plan](docs/research.md) for limitations and the next checks.

Built with React, TypeScript and Vite. Icons by Lucide, Inter via Fontsource, and an AI-generated battery render created for the demo.
