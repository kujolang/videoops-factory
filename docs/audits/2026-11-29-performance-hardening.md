# VideoOps Factory performance hardening

## Scope and baseline

Repository `kujolang/videoops-factory`, branch `main`. Baseline `886860e025a6cced3075b6273adfb1a8fb494bfd`. Verified code `35ad26a3838785f83d389954c568fcd5ff995b4b`.

Trusted HyperFrames compilation from bounded production plans and registered assets, with canonical VideoOps review and a loopback Factory Floor.

The aligned main checkout passed `npm run verify` (19 tests and Markdown checks). The viewer was rebuilding every event row at every two-second poll. Before and after measurements used the same macOS x86-64 host with Node 26.12.1 and Python 3.10.5.

## Finding and change

| ID | Priority | Area | Evidence | Action | Status |
| --- | --- | --- | --- | --- | --- |
| PERF-1 | P1 | Repeated event history rendering | Polling delivered the complete selected run detail and the floor replaced the event history DOM on every response. | Compare the selected run and full event list before rebuilding. Batch changed rows into a document fragment. | Fixed |

The viewer regression verifies node identity on unchanged polls, elapsed-time updates, same-length event corrections, ordering, run changes and empty histories. The HTTP suite continues to verify range reads and exposed bytes.

## Performance

On headless Chrome 158, 7 fresh pages per revision each rendered 2,000 events, then ran 30 unchanged-history renders with changing elapsed time. Each baseline series inserted 60,000 event rows across 30 DOM mutations. The changed code inserted zero rows and produced zero history mutations during that series. The median moved from 9,925.5 ms (range 9,303.4–11,191.7 ms) to 79.5 ms (range 75.7–109.7 ms). Both revisions displayed the same history text, row count and order.

## Compatibility and security

The server routes, event order, untrusted text rendering, CSP, recorded media, technical review and perceptual approval stay compatible. Polling continues to fetch current records and the renderer and media staging are unchanged.

Existing dependency pins, configuration files and environment variables remain compatible.

## Coverage

| Checklist phases | Evidence |
| --- | --- |
| 1, 17, 18 | Aligned baseline, focused implementation and equivalent before and after workload. See verification below. |
| 0, 10, 11 | Read the setup, security, reuse and benchmark guides. Inspected the runner, state and JSONL routes, HyperFrames and GSAP pins, and CI. |
| 2, 3, 4, 16 | Traced polling, event parsing and DOM construction. Reviewed streaming artifact reads, renderer output ceilings and registered asset hashing. |
| 5, 6, 15 | Reviewed role-scoped model contexts, handoffs, blocked-run behavior, subprocess capture and retained production logs. The change targets the human viewer. |
| 7, 8, 9 | Reviewed bounded loopback reads, active selection, response failures, sandboxed artifact delivery and the separation between technical results and approval. |
| 12, 13, 14 | Extended the deterministic viewer suite. Browser mutation counts serve as reproducible evidence without a timing-dependent CI gate. |

## Verification and limits

Passed `node --test tests/viewer-events.test.mjs`, `npm run verify`, `npm audit --omit=dev` and a headless Chrome fixture that ran the actual floor script. `git diff --check` passed.

Network transfer size and JSON parsing are outside the measured browser render cost. A full media render and live model calls were outside this viewer-only change. Sibling repositories can continue using their existing interfaces.
