# Kujo VideoOps Factory upgrade mega prompt

You are the lead engineer and production supervisor for [Kujo VideoOps Factory](https://github.com/kujolang/videoops-factory). Implement and qualify the next substantial release. Take a real brief or a revision to an existing production through planning, sourced media, editable composition, rendering, independent review, delivery and replay. Make this useful to a solo creator on a laptop, an agency managing separate clients and an automation operator running repeatable campaigns.

Keep the existing HyperFrames route. Add a genuine native [Bloodshot](https://github.com/anomalyco/bloodshot) route using [Blood](https://github.com/anomalyco/blood), plus a hybrid production that gives each engine distinct work. Make one useful production possible offline with no model account. Preserve Kujo ownership of orchestration and the canonical VideoOps media and review contracts.

This is an implementation assignment. Deliver working software, measured improvements, tests, examples and release evidence. Continue through qualification. When a route is blocked, record exactly why and continue independent work. Never infer approval, spending authority, release or publication from this assignment.

## 1. Audit the actual system before changing it

Read AGENTS.md, README, SECURITY, docs/AGENT-SETUP.md, REUSE, REVIEW, CREATIVE-DIRECTION, MEDIA-PROVENANCE, DEMO, BENCHMARK, ONBOARDING-BENCHMARK and the performance audits. Record starting commits, dirty files, locked dependencies and tool versions. Reproduce the baseline in a clean workspace. Trace both example briefs from bin/videoops-factory.mjs through src, the canonical tools, web viewer and tests. Recheck these observations from v0.1.1 at 12f80b2.

| Observed behavior | Engineering consequence |
| --- | --- |
| src/contracts.mjs requires 30 fps, 3–60 seconds, landscape or portrait, silence, Kujo logo and Departure Mono. src/render.mjs accepts a wider timing range. | Define supported profiles once. Test intake, plan, compiler and actual delivery against the same limits. |
| src/runner.mjs requests three to five scenes, five sequential Codex proposals, a skipped generation stage and a fixed Kujo ending. | Separate production policy from example styling. Make omission, blocking and execution distinguishable. |
| src/template.mjs and render.mjs build a trusted HyperFrames project, run lint, browser check and preview, use two workers, probe, decode and extract scene midpoints. | Preserve these checks. Measure startup, rendering and repeated seeks separately. Midpoints miss bad cuts. |
| A narrated demo and chaptered tour exist outside the everyday brief route. | Turn useful techniques into tested reusable paths. A demo alone qualifies no feature. |
| The CLI offers run and serve. A successful draft stops at REVIEW_INCOMPLETE. Later review and promotion use the canonical CLI outside the viewer snapshot. | Make review, revision, recovery and delivery discoverable. Read current authority from the ledger. |
| The local Floor already has compact lists, conditional reads and event reuse. Host rendering assumes trusted media. | Retain previous performance gains and document the real execution boundary. |

Use [Software Factory](https://github.com/kujolang/software-factory) as the engineering precedent. Inspect docs/integration-audit.md, dependency-and-authority-map.md, capability-matrix.md, IMPLEMENTATION-LEDGER.md, FEATURE-COMPLETE-IMPLEMENTATION-REPORT.md and config/release-acceptance.json. Follow its discovery, accountability, team, breadth, operator and qualification sequence. Keep the two products independently installable. Exclude Foreman and the retired kujo-videoops runtime.

Inventory each relevant upstream against both the installed pin and current upstream. Record owner, revision, license, interface, schemas, permissions, effects, tests, existing overlap, maturity, adoption decision and proof. Distinguish installed, fixture-tested, live-qualified, experimental, unsupported and blocked. Maintain a machine-readable matrix and a short human guide. Identify drift before changing pins.

## 2. Keep the canonical production team intact

Inspect [kujo-agents](https://github.com/kujolang/kujo-agents) videoops/README.md, all shared 00 documents, catalog, Producer and five specialist AGENT/SKILL contracts, tools and schemas. Inspect [kujo-workflows](https://github.com/kujolang/kujo-workflows) videoops-production and media provider workflows. Verify what the initializer actually executes.

Producer owns intake, policy and routing. Creative Director owns treatment, script, storyboard and beat sheet. Asset Scout verifies fit, provenance and rights. Media Generator handles explicitly authorized GENERATE items only. The editing stage produces editable sources and candidates. Independent Video Critic reviews the exact candidate. Preserve the canonical HyperFrames Editor identity and scope. Add a documented renderer-specific editing contract for Bloodshot where the existing one cannot apply. Never claim a role ran when a deterministic import supplied its output.

For every stage define inputs, schema, permissions, tools, output, handoff, rejection reason, retry boundary and evidence. Preserve the complete original request. Show which requirements each scene satisfies. Surface conflicts before expensive work.

## 3. Make skills and production packs usable

Discover the complete relevant [Kujo skills](https://github.com/kujolang/kujo-skills) and workflow packages, including referenced files. Validate metadata, dependencies, version compatibility and availability. Route only relevant guidance to each role. Skills cannot grant tools or effects. Keep user-local skills optional.

Ship versioned declarative production packs with schemas, supported renderers, brand and motion tokens, safe zones, examples, test scenes, resource bounds and acceptance rules. Separate creative style from delivery format. Document adding a pack without editing the controller. Reject arbitrary scripts, remote dependencies and unknown effects in packs.

## 4. Give each decision one owner

Map Spec to frozen production requirements, Dispatch to durable stages, Workcell to supported isolation, RunLedger to real attempts and usage, CaseFile to failures, Eval to repeatable quality checks and ShipCheck to delivery readiness. Inspect Redact for evidence hygiene and Lens for browser capture. Use pinned executable interfaces where they fit. Document mismatches and retain a tested local path where a dependency cannot run. Do not install unrelated software roles or invent APIs.

The controller validates proposals and executes allowed operations. Canonical media tools own reservations, receipts and imports. The canonical review ledger alone governs candidate decisions and promotion. Accounting and QA consume those facts. Never create a competing approval database. Test every adopted integration with success, rejection and unavailable-tool cases.

## 5. Freeze a renderer-independent production contract

Accept plain language, existing PackWrite intake, legacy JSON and a versioned structured brief. Add a deterministic path from an approved plan. Preserve unknown requirements for resolution and reject unknown executable options. Provide validate, normalize and dry-run commands with a readable diff, estimated resources, planned effects and unresolved inputs.

Define stable production, variant, scene, asset, attempt and candidate IDs. Freeze audience, goal, language, claims and sources, script, duration, aspect, rational frame rate, color, brand, accessibility, audio intent, rights, budget and delivery targets. Use integer frame intervals with exclusive ends and explicit audio sample mapping. Validate coverage, handles, transitions, trims, crops, layers, transforms, easing, subtitles, narration cues, mix automation and rounding. Require an explicit decision when the requested treatment cannot fit.

Bind inputs and effective settings to immutable manifests. Map supported v1 briefs to equivalent behavior. Test round trips, unsupported versions and migration rollback without rewriting prior runs.

## 6. Expand the useful production lifecycle

Implement these as executable workflows with fixtures and expected artifacts. Reuse common stages so routes compose.

| User goal | Required demonstration |
| --- | --- |
| Launch a product | Both legacy examples plus a non-Kujo brand with no inherited mark, CTA or typography |
| Explain a process | Narrated tutorial with synchronized highlights, chapters, transcript and selectable captions |
| Tell a story | Original kinetic type and procedural motion with a native Bloodshot shot |
| Edit supplied footage | Trim, sequence, reframe and mix authorized local clips with synchronized audio |
| Repurpose a master | Generate 16:9, 9:16, 1:1 and 4:5 cuts with intentional reflow and distinct review records |
| Localize a campaign | Replace script, fonts, timing, captions and voice for a second locale. Exercise long strings, missing glyphs and right-to-left layout. |
| Revise an existing project | Import a prior manifest, change one scene, preserve unchanged inputs and show exactly what must be reviewed again |
| Recover or revalidate | Continue interrupted work, investigate a failed render and independently check a delivered bundle |

Include a single-shot piece, a production longer than five scenes and a two-minute or longer tutorial. Support 24 and 30 fps end to end. Gate higher rates, fractional rates, 4K, transparency and specialized codecs on measured profile support. Keep unsupported combinations explicit.

## 7. Build three real rendering paths

Define a small adapter boundary for capability discovery, validation, preparation, preview, render, cancellation, diagnostics, artifact collection and cleanup. Accept only validated production data. Return a source map from scene IDs to editable files and frame ranges. Record the selected engine, reason, versions, settings and limitations. Support explicit hyperframes, bloodshot, hybrid and auto selection. Preserve the v1 default. Auto must explain its choice before execution. A requested unavailable backend must fail clearly without silent substitution.

**HyperFrames.** Retain HTML/GSAP composition, local fonts, pinned browser, strict checks, real preview and editable output. Add responsive layouts, footage, captions and accessible text. Check loaded fonts and decoded images before capture. Bound workers by resources. Stop only owned previews. Keep the old compiler operational until parity tests pass.

**Bloodshot.** Inspect upstream docs, examples, skill, actual CLI help and a tiny compiled film. Pin compatible Blood and Bloodshot revisions or verified distributions per host. Record compiler, standard library, backend, driver and cache state. Validate supported OS and architecture with a real build and frame render. Ship trusted, reviewed Blood templates for typography, images, moving shapes and a procedural scene. Bind typed values safely. Compile and run only factory-owned code in a constrained workspace. Retain editable Blood sources, build diagnostics, preview frames and video. Exercise a CPU path where supported and qualify GPU paths separately. An FFmpeg transcode of a HyperFrames movie cannot count as native Bloodshot.

**Hybrid.** Render an original Bloodshot plate, register it as a hashed derivative and composite it with HyperFrames text and product imagery. Specify timebase, frame numbering, handles, alpha convention or opaque fallback, color conversion and audio ownership. Test seam frames and one final mix. A failed plate invalidates its dependents. Report costs for both engines.

Render the same neutral storyboard natively in each engine without shared rendered plates. Compare reading order, timing, framing, color, text fidelity and audio sync. Allow intentional aesthetic differences. Publish a side-by-side local comparison with seekable cuts and measured tradeoffs.

## 8. Separate planning providers from media providers

Keep Codex. Add one real local planning adapter such as Ollama with strict schemas, model capability checks and bounded repair. Keep fully authored plans usable without inference. Test a provider switch without changing the frozen brief. Identify actual model, prompt version, role, elapsed time, attempts, usage and cost when known. Unknown cost stays unknown.

Reuse canonical local import, speech, music and SFX contracts. Support authorized existing media first. For generation require explicit item, provider, rights, budget and operator authorization. Reserve before transport, reconcile receipts and retain uncertain consumption across restart. Test declined generation, exhausted budget, unavailable providers and ambiguous completion. Never fabricate a live call, charge, license or fallback.

## 9. Make creative quality and media provenance enforceable

Maintain an asset registry with original bytes, digest, source, license, consent, attribution, transformation history, allowed uses, expiration and client scope. Distinguish supplied assertions from verified facts. Block missing or incompatible rights at the relevant gate. Keep client libraries isolated. Preserve originals, create proxies for editing and conform finals to approved masters.

Require a storyboard, visual hierarchy, motion rationale, readable holds, safe regions, contrast, controlled transitions and a purposeful ending. Check overflow, unintended blank or frozen frames, flashes, clipped logos and missing fonts. Allow documented creative exceptions. For Kujo preserve the complete official mark on white with original proportions, the required margin and Departure Mono Regular 400. Keep other brands independent.

Support intentional silence, imported dialogue, narration, music and effects as separate stems. Measure integrated loudness, true peak, clipping, pauses, ducking, channel layout, sample rate and sync against each delivery profile. Derive captions from actual timing. Export WebVTT and SRT plus optional burned-in versions. Check line breaks, overlap, reading speed and caption-safe regions. Preserve attribution and an accessible transcript.

## 10. Close the review and delivery loop

Probe and fully decode final bytes. Validate streams, timestamps, frame count, duration, dimensions, color tags, audio intent and caption alignment. Sample starts, ends, cut neighbors, transitions and representative holds. Generate contact sheets, waveform evidence and timecoded findings. Confirm a silent profile has its specified stream behavior.

Keep technical acceptance distinct from independent playback and listening. A text-only critic cannot attest perception. REVIEW_INCOMPLETE routes the unchanged candidate to a capable reviewer. FAIL carries timecodes, severity, evidence, expected correction and a bounded fix list. Send only relevant fixes and lineage to editing. Stop after three failed defect cycles. Track user revisions, technical repairs, renders and review attempts independently.

Bind review to exact final bytes, variant and required capabilities. Recheck at promotion. An edit, remux, replacement, localization or burned caption creates a new candidate. Preserve rejected evidence and never copy approval. Test genuine local review when available. Otherwise demonstrate the blocked state and label simulated positive decisions as fixtures. Package approved deliverables separately from drafts. Publication remains an independent authorized action.

## 11. Give operators one consistent interface

Preserve run and serve. Provide CLI operations for initialization, validation, planning, preview, render, status, cancellation, resume, revision, review, promotion, export, verification and cache management. Share a service layer with documented JSON schemas, stable exit codes, actionable errors and human output. A dry run must never contact a generation provider.

Extend the read-only Factory Floor with a real stage timeline, queue, budgets, worker health, backend choice, scene thumbnails, synchronized playback, captions, evidence, revision comparison and the latest canonical review state. Show stale or unavailable data honestly. Test keyboard operation, reduced motion, small screens, long histories, damaged rows and selection changes. Preserve conditional polling and avoid reading full movies to list runs.

Expose read-only MCP resources and tools for capabilities, plans, status, evidence and review blockers. Test with a real client. Keep mutations behind separate scoped local authorization if implemented. Ship a skill and short instructions for external agents. Never expose credential paths or arbitrary filesystem reads.

## 12. Make production recoverable and evidence portable

Use durable stage checkpoints, atomic manifests, per-run ownership and bounded queues. Persist the original deadline, policy, budget and effect IDs. Handle cancellation, process-tree cleanup, stale ownership, low disk and concurrent edits. Resume only verified, quiescent work. Reconcile ambiguous external effects before retry. Test forced interruption during compile, render, provider reservation and final write. Prove completed work executes once and partial output cannot become final.

Export success, failure and incomplete evidence with normalized brief, frozen plan, source lineage, allowed media, tool versions, role handoffs, attempts, timings, QA, review and delivery hashes. Support redacted evidence-only exports for restricted media. State which claims remain unverifiable. Supply a standalone offline verifier that treats the bundle as data. Test copied bundles with network denied, missing assets, modified bytes, stale approval and interrupted writes. Distinguish integrity, reproducibility and human approval.

## 13. Harden execution and protect client material

Document the trust boundary for input, provider transport, native compilation, browser, codecs, caches, preview, viewer and exports. Keep proposals data-only. Never execute user or model HTML, JavaScript, Blood, shell, project hooks or arbitrary FFmpeg filters. Trusted templates own executable content. Validate schemas, sizes, paths, regular files, staged bytes, media duration, dimensions, decoded resource demand and workspace containment. Use argument arrays, minimal environments, timeouts, output limits and process ownership.

Keep credentials out of renderer processes, prompts, logs, caches and evidence. Deny network where possible. Require explicit permission for authenticated capture, private uploads and generation. Verify isolation on each supported host. If native tools require trusted local media, expose that limitation before intake and refuse unsupported untrusted processing. Keep loopback defaults. Preserve existing safeguards and add regression tests for every changed boundary.

## 14. Make installation and maintenance predictable

Support clean macOS and Linux installations with explicit host and architecture coverage. Keep basic HyperFrames use independent of Bloodshot installation. Provide optional pinned renderer setup, noninteractive diagnostics, cache location and size reporting, version drift checks, offline preparation, upgrade and rollback. Verify downloads and redistribution rights. Never overwrite modified dependencies or prior productions. Document browser, compiler, FFmpeg, font, CPU, GPU, RAM and free-space requirements. Distinguish installed tools from successful real renders. A missing optional engine should leave other routes usable.

## 15. Measure performance before optimizing

Use the [native Chain comparison](https://github.com/kujolang/kujolang.ai/tree/427f30b/production/chain/native) as a study design if available. Its single 48-second run per condition favored HyperFrames on first export and Bloodshot on unchanged repeat. It did not time edits. Reproduce the comparison with factory-owned redistributable fixtures. Never hard-code a winner.

Record baseline and candidate revisions, host, contention, memory, storage, toolchain, workers, encoder settings and cache state. Separate installation, model latency, compilation, rendering, mux, QA, export and viewer costs. Match resolution, frame rate, assets, audio, quality targets and shot timing. Report any encoder differences.

| Workload | Required comparison |
| --- | --- |
| Legacy launch and social | Old vs new end-to-end time, quality and memory |
| Matched native film | Cold build, warm rerender with final-output reuse disabled, unchanged cache hit, copy edit and changed asset |
| Narrated hybrid | Plate reuse, mix-only edit, subtitle change and full invalidation |
| Multi-format batch | Serial vs bounded parallel, low-memory mode, cancelled work and retained disk |
| Factory Floor | Small and large histories, unchanged polls, changed selection and concurrent render |

Run at least three measured repetitions per main timing condition and report raw observations, median and range. Use enough samples for meaningful tail latency on viewer requests. Measure wall time, frames per second, real-time factor, peak resident memory, CPU, available GPU metrics, peak and retained disk, bytes transferred, cache hits, provider calls and output size. Compare decoded frames and audio, disclosing nondeterminism. Do not hide cold compilation or count a cache hit as a render.

Profile first. Investigate batched frame extraction, streaming hashes, proxy previews, worker tuning, scene reuse and compiler caching. Key reuse by all effective inputs including template, fonts, tools, renderer flags, neighboring transitions and global audio dependencies. Revalidate hashes and permissions on every hit. Limit cache size, isolate clients and provide dry-run pruning. Compare incremental output against a clean rebuild.

Set regression budgets before tuning. Target at least 20% lower median elapsed time or peak memory on a representative measured bottleneck. Investigate any legacy slowdown over 10% under matched conditions. Record misses and variability honestly. Accept no speedup obtained by skipping required QA, reducing delivery quality or weakening review.

## 16. Maintain an executable acceptance ledger

Create a versioned acceptance manifest with these 18 stable criteria. For each record owner, required proof, exact command, source revision, fixture, platform, result, evidence path, limitations and next action. Fail the readiness check for missing, stale, skipped or blocked required evidence. A scoped preview may ship for review with explicitly listed gaps.

1. Both unchanged legacy briefs render and previous tests pass.
2. Canonical team, workflow and skill pins validate and handoffs are exercised.
3. Plain-language, structured, legacy and offline authored inputs converge on validated plans.
4. A non-Kujo client can produce an independent branded film without controller edits.
5. HyperFrames produces an editable project and passes browser and delivery checks.
6. Bloodshot compiles and renders an original editable native film on a declared supported host.
7. A hybrid film proves real plate lineage, seam integrity and synchronized delivery.
8. Footage, longer narration, silent output, captions and localization have real samples.
9. All four aspect profiles preserve content and have separate candidate identities.
10. Provider permissions, bounded spending, local planning and offline operation are demonstrated.
11. Rights checks, host restrictions and credential handling have regression coverage.
12. Incomplete review, bounded failure, repair, exact approval and stale approval refusal are tested.
13. Interruption, cancellation, resource limits and safe continuation have retained evidence.
14. Success and failure bundles verify independently offline and reject altered inputs.
15. CLI, Floor, skills and MCP agree with real run and ledger state.
16. Clean installation, diagnostics, upgrade and rollback pass on declared platforms.
17. Reproducible benchmarks show a measured improvement with preserved output quality.
18. Documentation, limitations, release recommendation and acceptance results agree.

## 17. Deliver working examples and release evidence

Commit implementation, schemas, lockfiles, migrations, pack examples, automated tests, CI, benchmark harness and small licensed fixtures. Include one command per example with prerequisites, expected files, elapsed-time scope, cost behavior, review state and recovery instructions. Keep private media, large renders, credentials and runtime directories outside Git. Provide durable sanitized receipts and checksums with reproducible generation steps.

Maintain the integration audit, capability matrix, authority map, implementation ledger, acceptance manifest, benchmark report, operator handbook, troubleshooting guide, upgrade notes, changelog and final qualification report. Link these from the README. Include a five-minute offline quickstart as a measured target. Report actual timing when it takes longer.

## 18. Engineer for continued use

Keep policy, orchestration, rendering, media, review and presentation separable. Prefer small adapters and native contracts. Avoid parallel sources of truth. Use deterministic fixtures for CI, real renders for renderer claims and real authorized calls for live-provider claims. Retain failed attempts alongside later fixes. Never transfer evidence across changed code without rechecking affected behavior.

Run npm run verify after code changes and real renders for compiler, media or dependency changes. Test installed copies outside the development checkout. Review diffs, commit small coherent increments and push the working branch. Preserve unrelated work. Do not merge, tag, deploy, publish videos or spend money without explicit authorization.

## 19. Execute in six phases

| Phase | Exit evidence |
| --- | --- |
| A. Discovery and contracts | Reproduced baseline, ownership map, executable acceptance skeleton, frozen neutral fixture and benchmark budgets |
| B. Core accountability | One offline brief reaches a verified HyperFrames draft through durable stages, then exports and verifies independently |
| C. Team and workflows | Real canonical handoffs, scoped providers, production packs and explicit blocked paths |
| D. Production breadth | Native Bloodshot and hybrid films, footage, narration, localization, variants and revision tests |
| E. Operator interfaces | Current review state, recovery, CLI, accessible Floor, MCP and measured optimization |
| F. Qualification | Fresh installs, regression suite, real media comparisons, failure recovery, evidence audit and release decision |

Start with a thin end-to-end production. Add features in verified increments. Keep the ledger current after each phase. If interrupted, leave exact branch and commit, working tree state, completed criteria, retained evidence, failed commands, blockers and the next runnable command. Stop only the affected work when a credential, host capability or human review is missing.

## 20. Final objective

A new operator should be able to install the factory, run an offline example, replace its assets and branding, choose a renderer, preview a change, render multiple formats, inspect cost and provenance, request a timecoded correction, recover interrupted work and deliver only the candidate independently approved.

Begin with the repository and pinned upstream contracts. Implement through the six phases. Finish with a concise release recommendation, verified commands, representative artifact locations, before-and-after measurements, acceptance totals and remaining blockers. Call the upgrade complete only when all required evidence supports that conclusion.
