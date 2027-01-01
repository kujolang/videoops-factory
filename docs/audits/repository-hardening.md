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

## Second pass · 2026-12-31

VideoOps Factory, main, clean 7da45622a9f400cfc34dce537d691b4a9c460edf through verified implementation aae7f9322ea98dfedc6be2b9f73539f90a1b597b. The first pass above remains historical. This review focused on producer inputs, role guidance, continuation and the read-only Floor. The baseline passed doctor, 43 tests, link checks and all 18 scoped acceptance records.

### Findings and implementation

High confidence throughout. Evidence comes from direct control flow, before/after file counts and regression tests.

| ID | Priority | Area | Finding | Evidence | Action | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | P1 | Proposal context | Reopened shared contracts for validation, hashing and prompt assembly | 110 opens per catalog before proposal-specific reads | src/files.mjs, src/catalog.mjs and src/agent.mjs now digest the bytes used and select guidance in role order. tests/catalog.test.mjs checks all six roles | Fixed |
| 9 | P0 | Intake | Checked a request digest then reread the file for planning. A second request alias was ignored | Canonical launch intake read its request twice | src/intake.mjs uses one snapshot and rejects conflicting aliases. tests/intake.test.mjs covers both names and changed bytes | Fixed |
| 10 | P1 | Planning | A parseable partial reply could proceed. An occupied destination failed only after local inference | Stubbed length-limited response and existing destination | Require completed Ollama output and successful model listing. Preflight output and keep exclusive creation | Fixed |
| 11 | P0 | CLI | Extra v1 frames field concealed Codex effects in dry-run. Some commands ignored trailing arguments | Legacy brief with frames set to one still takes the v1 production route | bin/videoops-factory.mjs and src/production.mjs route by schema. tests/intake.test.mjs checks effects, pixels and invocation errors | Fixed |
| 12 | P0 | Recovery | A child blocked during parent validation could itself qualify for continuation using a new deadline | Previous eligibility used only terminal status and plan hash | Require matching identity, no submitted output and completed intake for derived attempts. tests/production.test.mjs covers the boundary | Fixed |
| 13 | P1 | Recovery proof | First prefix match could select a prior fixture | Reused loss-309b3d3c on a populated workspace | scripts/qualify-recovery.mjs selects only a new workspace and checks child PID | Fixed |
| 14 | P0 | Review | The Floor could show decisions for a different output or a playback PASS lacking required capabilities | Conditional requests in tests/server.test.mjs cover edited records, path and digest mismatches, incomplete listening and unavailable evidence | src/server.mjs binds the display to the recorded output and reports missing coverage. The canonical CLI remains authoritative | Fixed |

### Efficiency, coverage and compatibility

- 0–2. Rechecked CLI routes, contracts, catalog consumers, pinned services, examples, tests and CI. Removed redundant reads without introducing a process-wide cache.
- 3–6. On the same Intel Mac, Node 26.12.1, instrumented fs.promises.open in .runtime/pass2-probe.mjs for three calls to catalog per revision. Each went from 110 opens and 170,361 source bytes to 57 and 102,766. The compact JSON digest was 420fc6d9c7d20ad2f5980cceefd05941151d1290ddaeae170fe78d955d8635be every time. Pretty CLI output remained byte-identical at 7,499 bytes. A canonical launch intake went from four opens and 6,629 bytes to three and 5,308. Counts reflect file sizes opened, not device reads. No wall-time, memory or token savings claimed. Tool registration, model budget, handoff size and replay behavior are unchanged. Role text remains internal to proposal assembly. No full guidance in CLI output.
- 7–9. Checked explicit failure behavior, role input scope, provider selection, exclusive writes, review provenance and continuation. No new execution authority. Read-only snapshots cannot attest current bytes. No hostile-input work or live paid dispatch. A rejected child must be retried from its parent. A root blocked before submission can still resume. No automated worker takeover.
- 10–11. Same dependencies and public data formats. Existing valid CLI calls, environment settings and MCP schemas are unchanged. Extra arguments are rejected on affected commands. Duplicate request aliases now require exact agreement. See the [operator guide](../PRODUCTION.md). No separate build, binary, lint or type targets.
- 12–15. Six added tests run through the normal suite. The complete catalog integration requires setup and runs in the Ubuntu qualification job. Acceptance detected stale sources before evidence refresh. Follow the first pass fingerprint procedure after rechecking impacted behavior. No timing thresholds added.
- 16–18. Preserved active legacy examples, declarative role files and prior evidence. No cross-repository change required. No new open P0–P2 finding in scope. P3 formatting churn deferred. Live paid proposals and active worker loss still need separate qualification. Existing shared worker storage concern unchanged.

### Second verification receipt

- `npm run verify` passed 49 tests and local links. `npm run doctor` passed. `node --test tests/intake.test.mjs tests/production.test.mjs` passed 19 tests. `node --test tests/catalog.test.mjs` passed. `node --test tests/server.test.mjs` passed 10 tests.
- `node .runtime/pass2-probe.mjs` and `node bin/videoops-factory.mjs catalog | cmp - .runtime/catalog-before.json` passed. Probe and output snapshots stay private.
- `node scripts/qualify-recovery.mjs loss-309b3d3c` passed after a real HyperFrames render, forced child exit and simulated low disk. New child retained deadline and SHA-256 02358765601672e5e5851f12ad12a0eb4141438b45edee84fa48329f51a01850.
- `CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node scripts/qualify-floor.mjs tutorial-86b87505-be4e-45aa-98a1-fce3f7980e8c` passed at 390 and 1280 pixels with 12 shot controls, no overflow and incomplete playback review.
- `node bin/videoops-factory.mjs init .runtime/request-local.txt .runtime/pass2-planned.json ollama` completed for the original three-word tide prompt using local qwen3.5:4b with 46 input and 58 output tokens. `node bin/videoops-factory.mjs validate .runtime/pass2-planned.json` passed.
- `node bin/videoops-factory.mjs replay examples/launch-brief.json examples/launch-plan.json` produced the original movie hash 2e55be86980daa3972df6c79168b54314927ccda3cca7542c999ae7a04b7d539 and REVIEW_INCOMPLETE. No paid calls or approval. `npm run acceptance` passed 18 scoped records after refresh. `git diff --check 7da4562` passed.
