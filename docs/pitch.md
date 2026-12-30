# Swapwise · Seven-minute demo

[HackSmart 2.0](https://spaces.geekroom.co.in/hackathons/hacksmart-2) · Track 1 · Right Battery, Right Driver

## Submission draft

Swapwise helps station partners choose one battery for a scooter or two for a rickshaw. It checks the requested distance and load, estimates how many waiting drivers could still get complete sets, and tests the choice against higher energy use. When no set fits, the partner sees a conditional wait or a hold. The prototype checks incoming and outgoing battery IDs and explains every choice. Its simulation exposes the trade-off between serving more drivers and preserving a trip reserve.

## Live sequence

| Time | Show | Point to make |
| --- | --- | --- |
| 0:00–0:40 | Five full packs, four drivers | “If every battery says 100%, which two should Ravi take?” Full charge alone cannot separate the choices. |
| 0:40–1:30 | Why this pair? | Ravi needs 58 km. B-204 and B-318 cover an estimated 70 km. Taking the strongest pair cuts the number of other feasible requests from two to one. |
| 1:30–2:15 | Verify swap | Type a wrong return ID. Confirmation stays disabled. Simulate the remaining scans and confirm once. Show the two returned and two issued IDs in Shift log. |
| 2:15–3:00 | Priya, then Amit | Priya’s exact 78 km match is sensitive to extra load. Show the warning. Switch to Amit's single-pack request. |
| 3:00–3:50 | Neha | A heavy 67 km request needs a full pair. The first charger finishing alone is insufficient. Advance the 14-minute simulation, then show the new cleared pair. |
| 3:50–5:15 | Impact lab | At +15% on seed 42, 1,909 out of 3,000 requests retained the reserve. Compare with both alternatives. Switch to +25% where longest range wins. Remove the preview to test the queue assumption. |
| 5:15–6:15 | Trip replay | Run the synthetic sample. One issued pair uses more energy than expected on one side. Explain how the team would use anonymized readings to calibrate the model. |
| 6:15–7:00 | Close | Ask for a read-only pilot with a station partner. Measure interruptions, holds and counter time by vehicle type before recommending live use. |

## Judging evidence

| Criterion | Show the judge |
| --- | --- |
| Innovation | The recommendation explains which other request the station would lose with another pair. |
| Technical implementation | Complete-set allocation, independent reserve checks, duplicate rejection and 200 exhaustive comparisons against small queues. |
| Feasibility | A partner-facing screen, keyboard scanner input, and no network round trip for scoring. Timing still needs field measurement. |
| Scalability | Station-local scoring with a short preview and reproducible timing at 12, 50 and 100 packs. |
| Industry relevance | [Source audit](research.md) ties the vehicle counts and return rule to public disclosures and isolates the unverified assumptions. |

Keep the illustrative operating rules distinct from Battery Smart's actual specifications. Do not claim a measured reduction in stranded drivers, improved battery life or commercial savings.

## Rehearsal

Run the local production preview as backup. Reset the demo before sharing. Keep the [live demo](https://shade555.github.io/swapwise/) and [source repository](https://github.com/Shade555/swapwise) available. Check team details and the deadline on the [organizer page](https://spaces.geekroom.co.in/hackathons/hacksmart-2) before submitting.
