# VideoOps Factory performance hardening, round four

## Repository and baseline

Branch `main` in `kujolang/videoops-factory`. Baseline `11fce1c417d555276edd6bbec1efac82e8aa42bb`. Implementation `882d3f96e4e012d286d3ef84fbb606debcf6e6f9`.

The preceding main revision passed repository verification and GitHub CI. The focused baseline tests were repeated locally before editing. Measurements used the same macOS x86-64 host and Node 26.12.1 or Python 3.10.5. Python memory figures use tracemalloc.

## Finding and change

| ID | Priority | Finding | Implemented |
| --- | --- | --- | --- |
| PERF-4 | P1 | The compact run list still read and decoded every complete state file on each poll, even when the display projection was unchanged. | Reuse only previously parsed summary fields when the re-opened file has the same device, inode, size and nanosecond modification and change times. Cap the cache at 512 small entries. |

## Measurement

Seven alternating warm loopback polls per revision listed 100 runs with 12 KB requests plus 3 KB captured facts. The response matched byte for byte. Each poll read 1,513,580 state bytes before and zero on a warm cache. Median 16.1 ms (range 13.2–24.1 ms) before and 12.9 ms (range 9.9–14.6 ms) after.

## Compatibility and security

A repeat poll detects same-size edits with restored mtime, atomically replaced state and invalid JSON. A fresh snapshot is checked again after reading before reuse. Only the read-only public projection is cached.

Existing configuration, environment settings, dependency pins and sibling interfaces remain compatible.

## Audit scope

| Checklist phases | Evidence |
| --- | --- |
| 0, 10, 11 | Repository guides and prior audits, runtime implementation, pinned dependencies and verification workflows. |
| 2, 3, 4, 16 | Traced repeat work, file access and memory through the measured path before changing it. |
| 5, 6, 15 | Review the run-list and event polling paths, bounded file access, symlink confinement, renderer command evidence and retained review authority. Full state and detail endpoints continue to read the actual files. |
| 7, 8, 9 | Inspected mutation handling, file bounds, byte identity and relevant publication or authority checks. |
| 1, 12, 13, 14, 17, 18 | Exact baseline, focused implementation, behavioral regression and equivalent before-and-after workloads. |

## Verification

`npm run verify` passed 23 tests and Markdown checks. A real headless Chrome floor smoke exercised the compact list, conditional detail, timer updates and an event replacement. `node scripts/check-docs.mjs` and `git diff --check` passed.
