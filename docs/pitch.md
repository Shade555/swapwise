# Swapwise · Presentation notes

[HackSmart 2.0](https://spaces.geekroom.co.in/hackathons/hacksmart-2) · Track 1 · Right Battery, Right Driver

## Submission draft

Swapwise helps an EV station choose a battery in one confirmation. It checks whether a compatible pack can cover the driver's trip with a reserve, then looks ahead to protect drivers who have fewer options. The operator can inspect the reasoning, hold a request when nothing fits, simulate a transfer and export a receipt. A reproducible simulation compares the policy with two simpler alternatives and shows how its value changes with fleet compatibility.

## Seven-minute final

| Time | Show | Point to make |
| --- | --- | --- |
| 0:00–0:40 | Ravi and Priya | Ask who should get the only 59 km pack. Show how a locally attractive choice can leave the next driver stranded. |
| 0:40–1:45 | Why this battery? | Compare remaining queue coverage for B-204 and B-107. Explain reserve, charge, health and load in plain language. |
| 1:45–2:30 | Change distance and load | Show the recommendation update without a remote call. Restore 38 km and Medium. Confirm, then show Priya's match. |
| 2:30–3:40 | Neha's e-cart | Show the 9 km gap. Demonstrate the simulated transfer, recheck, confirmation and receipt. |
| 3:40–4:55 | Impact lab | Show the 197 extra assignments over highest charge and 39 over shortest fit in the mixed example. Change the seed. Switch to universal mounts and explain the tie. |
| 4:55–5:50 | Engine and tests | Describe one-to-one matching. Show the exhaustive oracle tests and local timing. Distinguish calculation time from time at the counter. |
| 5:50–6:40 | Pilot plan | Describe the missing data, failure gates and decision to keep a simpler policy if it performs equally well. |
| 6:40–7:00 | Close | Ask for a chance to shadow real station decisions with anonymized data. |

## What evidence matters

| Published criterion | Evidence in this build | Next validation |
| --- | --- | --- |
| Innovation | The operator can see the cost of each choice to the rest of the queue. | Ask partners when the next request is known. |
| Technical implementation | Deterministic matching, replayable tests, auditable local receipts. | Test concurrent clients against an authoritative station ledger. |
| Feasibility | One confirmation on a prefilled trip. Explicit refusal when range is insufficient. | Time the workflow with partners, including input corrections and scanning. |
| Scalability | Station-local decisions with a bounded preview in the simulator. | Replay peak queue lengths and inventory updates across stations. |
| Industry relevance | Measures estimated trip coverage under constrained supply. | Compare actual trip interruptions and rider wait times across loads and vehicle types. |

## Pilot design

First establish whether compatibility constraints exist, how many packs one vehicle uses and which telemetry fields a station can trust. Use only manufacturer-approved readiness and compatibility rules. Where all mounts are universal, retain shortest fit as a strong baseline.

Obtain authorized, de-identified historical records of pack availability, charge, health, requested distance, load, actual energy consumption and trip outcome. Split chronologically by station. Calibrate the estimate against the high-consumption tail, then measure underprediction by vehicle and load on held-out records. Check whether a driver would have reached the intended destination before counting a real completion.

Run a read-only shadow pilot before recommending live assignments. Capture disagreements, queue visibility, estimated shortfalls, operator handling time, refusal rates and outcomes by subgroup. Do not infer counterfactual trip completion from historical decisions alone. Stop on stale or conflicting telemetry. Use engineering review before any real dispatch.

## Event checklist

The [organizer's page](https://spaces.geekroom.co.in/hackathons/hacksmart-2) lists a deadline of **31 January 2027 at 11:59 PM IST**. Submit once per team on Spaces with the project title, description, public repository and details of one to four participants. Add the demo link and a short walkthrough. Shortlisted teams present online on 6–7 February. The in-person final is 20–21 February in Gurugram.
