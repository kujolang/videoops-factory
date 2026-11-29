# VideoOps Factory performance hardening, round three

## Repository and baseline

Branch `main` in `kujolang/videoops-factory`. Baseline `16612b71aa4b0f70b76db02b28c3a76e5fa0136f`. Implementation `66998e16d1ac7551b4c9eaa4e62bc4a576c9a175`.

Bounded HyperFrames production uses canonical review contracts and exposes a loopback run viewer.

The preceding main revision passed the full repository verification. Its focused checks were repeated before the third pass.

## Finding and change

| ID | Priority | Finding | Implemented |
| --- | --- | --- | --- |
| PERF-3 | P1 | The floor requested the complete state object for every run whenever it refreshed the run selector. | The floor uses `GET /api/runs?view=summary`. The response includes only ID, title, status and start time. The full listing remains available on `GET /api/runs`. |

## Measurement

The same macOS x86-64 host ran both revisions with Node 26.12.1 and Python 3.10.5.

Seven alternating loopback polls per revision listed 60 synthetic runs with 64 KiB of brief text each. The median response body went from 3,943,541 to 6,641 bytes. Median 82.3 ms (range 73.0–100.2 ms) before and 37.2 ms (range 26.3–40.9 ms) after. The new full-list response matched the baseline byte for byte. The summary matched the corresponding projection in the same order.

## Compatibility and security

Loopback binding, existing file and event limits, exact run detail, optional detail validators and no-store headers continue to apply. Rendering and media staging are outside this change.

Existing dependency pins, environment variables, configuration and sibling contracts remain compatible.

## Audit scope

| Checklist phases | Evidence |
| --- | --- |
| 0, 10, 11 | Repository instructions, prior audits, runtime source, public contracts, package pins and CI. |
| 2, 3, 4, 16 | Repeated work and allocations in the affected execution path. Retained distinct authority and integrity checks. |
| 5, 6, 15 | Reviewed list shape, render process output, provider handoffs, journal revalidation, run identity and retained review authority. Summary reads continue to validate the same bounded source files. |
| 7, 8, 9 | Checked the affected failure paths, byte identity, resource ceilings and relevant locking or state assumptions. |
| 1, 12, 13, 14, 17, 18 | Prior exact baseline and rerun coverage, targeted regression tests and equivalent measured workloads. |

## Verification

The HTTP integration checks summary fields, run identity and the legacy full response. Headless Chrome confirmed the floor requests the summary, renders the selected run, receives an unchanged detail response and refreshes after an event update.

Commands include `npm run verify`, the headless Chrome loopback smoke, `node scripts/check-docs.mjs`, and `git diff --check`.
