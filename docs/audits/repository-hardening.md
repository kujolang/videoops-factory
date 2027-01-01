# VideoOps Factory hardening · 2026-12-31

## Repository and baseline

Kujo VideoOps Factory, main. Clean start ff5b50b15adfd6ca823d5407d940d8b9dcae2f86. Verified code through 6ceb986621af302f801cadcc3b31f7564abc259f. This pass covers the authored production upgrade, legacy interoperability and local evidence consumers. The earlier [qualification](../QUALIFICATION.md) remains scoped to its original hosts and fixtures.

On Intel macOS with Node 26.12.1, npm run verify passed 38 tests and the link check. Doctor passed and acceptance matched 18 records. There was no baseline suite failure. A separate incomplete historical export in .runtime/export-ok lacked sample files and failed both versions of the offline verifier. The complete historical 34-file bundle passed both.

## Findings and implementation

All findings below have high confidence from observed behavior or direct control flow. Priorities refer to this pass.

| ID | Priority | Area | Finding | Evidence | Action | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | P0 | Review | Redacted status used the initial snapshot after later rejection | Real multi-hybrid-39 reported REVIEW_INCOMPLETE while the ledger required revision | src/evidence.mjs checks the active path and digest and reads current review for both modes. tests/review.test.mjs exercises rejection | Fixed |
| 2 | P0 | Integrity | A matching inventory alone could describe conflicting candidate, delivery and decision records | Previously only active ledger and sample links were compared | scripts/verify-bundle.mjs checks state, run ID, metadata, technical decision and referenced evidence. tests/evidence.test.mjs recomputes inventory after conflicting changes | Fixed |
| 3 | P0 | Edit lineage | Reused chapters pointed into a child without editable files. Browser compilation could reread changed pack data | Recovery copied only the picture and the renderer normalized again | src/production.mjs records original sourceRun and checks the source. Malformed checkpoints now fail. src/render.mjs compares the frozen plan. scripts/qualify-recovery.mjs and tests/production.test.mjs cover both | Fixed |
| 4 | P1 | Media and I/O | Browser projects copied unused voice assets. Exports rehashed known bytes before verified copy | Three-shot narrated run and export measurements below | Filter browser assets to cited visuals and hybrid plate. Close preview response body. Reuse known candidate and sample digests during streaming copy and retain independent verification | Fixed |
| 5 | P1 | Legacy and MCP | Legacy evidence looked for a v2 report and full export omitted shot images | Launch returned ENOENT and exported 16 files without its four shots | src/control.mjs routes by planHash. Export includes legacy shots. Optional summary and both generations tested in tests/evidence.test.mjs | Fixed |
| 6 | P1 | Protocol | readline accumulated a whole line before checking size. Writes ignored backpressure | 256 KiB input followed by valid ping in stdio regression | Bound accumulation during decoding, drain excess until newline, await stdout drain. Keep the 65,536 code unit limit | Fixed |
| 7 | P2 | Release | CI omitted the acceptance command | Previous workflow ran only verify and the dependency audit in its basic job | Add acceptance to the existing workflow. Update operator guide and skill | Fixed |

## Performance and efficiency

Matched local inputs and the same Node probe before and after. The probe called message for tools/list and tools/call and measured JSON.stringify result lengths in UTF-8 bytes. The registration is ASCII. Full evidence remains available.

| Measure | Before | After |
| --- | ---: | ---: |
| Tool registration bytes | 539 | 621 |
| Tutorial evidence bytes | 5,742 | 5,742 full or 163 summary |
| Launch evidence bytes | unavailable | 9,370 full or 128 summary |
| Three-shot browser assets, bytes | 936,857 | 72,779 |
| Voice export source bytes opened | 511,150 | 295,812 |
| Launch export source bytes opened | 9,834,734 | 5,879,719 |

The export probe summed file sizes on JavaScript fs.promises.open calls under the run directory during exportRun. It excludes Python, destination verification and OS cache effects. The narrated bundle kept all 34 files. Launch grew to 20 files. Both retained their original candidate digests. These are deterministic workload counts from one matched pair, not estimates of physical reads, latency or token savings. The narrated render retained SHA-256 b27f2f44908d34ef7c3079cf5fbd87dac476a63b5006b953ca1ab345d4c10b2a, 216 frames, nine samples, −16.4 LUFS and no silent cues. Static title warnings remain for playback review. No CPU, RSS, model cost or speed claim. No separate compilation, binary, lint or type-check targets.

## Checklist coverage and compatibility

- 0–2. Traced CLI intake, v1 replay, authored production, review, Floor, evidence, scripts, examples, tests, pins and CI. Kept the two plan contracts. Removed the duplicate status lookup in MCP dispatch.
- 3–4. Measured media staging and redundant reads. Retained streaming verification, queue serialization and subprocess limits. Closed the preview response and bounded input framing.
- 5–6. Examined role guidance, tool schemas, handoffs and reservation files. Role-specific skill loading, a single reserved proposal per role, no model on replay, and on-disk handoffs remain. Prefer summary first. Full command logs stay in the workspace. No paid calls or model prompt reduction.
- 7–9. Checked failure states, local media ownership, explicit provider environments, read-only MCP, file containment, cancellation and recovery. The verifier still requires an independently retained digest. A trusted local operator must clear rights and evaluate the exact candidate. No hostile-input testing or isolation claim. Recovery tested with controller termination at the technical handoff and simulated low disk. No automatic takeover of live or ambiguous workers.
- 10–11. No new dependency, package, network service, environment variable or CLI syntax. Existing pinned Kujo tools, HyperFrames, GSAP, Bloodshot and FFmpeg remain. Optional summary is accepted only by evidence. Legacy reports can include private paths. Redacted candidate exports now need canonical tools. Full state stays historical. Incomplete or contradictory bundles must be regenerated from the original run. Reused chapter records add sourceRun. Keep original workspaces. Prior cache keys may require rerendering. No migration of approvals.
- 12–15. Added five regressions and a recovery assertion. Updated the production guide and operator skill. Summary length is tested below 256 characters on a 180-frame sample list fixture. Change that threshold only with measured payloads and a documented consumer need. For fingerprint changes rerun impacted checks, preserve evidence and update docs/acceptance.json using node scripts/acceptance.mjs --fingerprint after staging tracked inputs. Never refresh solely to make CI pass.
- 16–18. Kept legacy compiler, replay plans, demo and fixtures with active consumers. No unsupported deletions. Implemented and verified the ledger fixes.

## Verification receipt

- Both revisions passed `npm run verify`, `npm run doctor` and `npm run acceptance`. Final suite has 43 tests. The gate correctly returned failure for changed source before qualification refresh.
- `node --test tests/evidence.test.mjs` passed. `node scripts/qualify-recovery.mjs` produced a verified child in 2,846 ms retaining its parent's deadline and editable source. The original workspace was unchanged.
- `node bin/videoops-factory.mjs run .runtime/final-voice-check.json` passed technical checks. The private input is a 24 fps three-shot narrated HyperFrames brief. `node .runtime/harden-probe.mjs` reproduced the table using retained tutorial, launch, voice and rejected hybrid runs. `(cd .runtime/client && node test.mjs)` passed with the installed MCP SDK.
- `sandbox-exec -p '(version 1)(allow default)(deny network*)' "$(which node)" scripts/verify-bundle.mjs "$folder" "$sha"` passed for new narrated, legacy and redacted exports and historical native success and failure exports. The negative control above stayed rejected. Rechecked candidate, metadata, active ledger and sample hashes for 14 locally retained qualification runs. The historical Linux receipt remains sourced from CI.
- `git diff --check ff5b50b` passed. Verbose local logs and private media stay under .runtime. CI checks the pushed revision separately.

## Cross-repository follow-ups and remaining work

No changes required in other repositories. No new open P0–P2 finding in the reviewed scope. Needs more evidence for mid-render worker loss and live paid providers. The prior shared worker storage issue remains tracked separately. P3 formatting changes to unaffected legacy modules are not worth the churn. This pass grants no creative approval.
