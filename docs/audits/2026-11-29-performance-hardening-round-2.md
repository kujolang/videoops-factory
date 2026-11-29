# VideoOps Factory performance hardening, round two

## Repository and baseline

Branch `main` in `kujolang/videoops-factory`. Baseline `3aad5041d8c74056da9c1f4aa7ecdc2b7e4fc055`. Verified implementation `6c76d69d2e15f44d88fd848845bc7de6881f7e55`.

Trusted HyperFrames production and a read-only review floor for exact VideoOps evidence.

The previous main SHA passed 20 tests and Markdown checks. The second-pass baseline repeated those checks successfully.

## Finding and change

| ID | Priority | Finding | Implemented |
| --- | --- | --- | --- |
| PERF-2 | P1 | The viewer fetched and parsed the entire event history on every poll. Its run selector also rebuilt the same row nodes after every successful listing. | The detail route derives an ETag from the validated state and exact log bytes. Matching polls return HTTP 304 before event decoding. The floor preserves unchanged run rows and keeps updating the timer. |

## Measurement

The same macOS x86-64 host ran before and after workloads using Node 26.12.1 and Python 3.10.5.

Seven alternating loopback polls per revision used 4,000 events. Initial response bodies matched byte for byte. Unchanged response bodies went from 1,810,959 bytes to zero. The median moved from 73.5 ms (range 41.8–126.7 ms) to 28.1 ms (range 18.7–39.4 ms).

## Compatibility and security

Unconditional callers receive the existing JSON shape and current event order. Conditional requests follow HTTP weak comparison for If-None-Match, with evidence re-read under the existing file limits and cache-control policy. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-if-none-match)

Existing dependency pins, environment settings and sibling contracts remain compatible.

## Audit scope

| Checklist phases | Evidence |
| --- | --- |
| 0, 10, 11 | Repository instructions, architecture and primary code paths, prior audit, npm or native source pins, and the existing verification workflow. |
| 2, 3, 4, 16 | Inspected repeated work and resource cost in the affected path. Kept deterministic evidence and public handlers used by existing runs. |
| 5, 6, 15 | Read role handoffs, event and HTTP paths, render command bounds, source pins and review authority. Rendering, provider calls and media hashes were outside the viewer change. |
| 7, 8, 9 | Inspected failure behavior, resource bounds and the authority and byte-binding checks described above. |
| 1, 12, 13, 14, 17, 18 | Baseline and equivalent fixtures, focused implementation, regression and repository verification. Measurements use offline fixtures. |

## Verification

Regression tests cover conditional GET and HEAD, same-size log replacement with restored mtime, no-store headers, retained list rows and active selection. The browser check exercised a 304, elapsed time and new event rendering.

Passed `node --test tests/server.test.mjs tests/viewer-events.test.mjs`, `npm run verify` and a local headless Chrome check of the actual viewer. `git diff --check` passed.
