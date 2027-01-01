# VideoOps implementation ledger

**Release decision — engineering preview only.** All 18 criteria have evidence within the specific scopes below. This does not authorize delivery or claim every requested production feature is complete. The authoritative [18-row acceptance manifest](acceptance.json) lists proof and remaining work. Run `npm run acceptance` for the blocking release check. Normal regression tests can pass with open qualification work.

## A. Discovery and contracts

The starting point was 731941d, including the [assignment](VIDEOOPS-UPGRADE-MEGAPROMPT.md). The v1 path validates silent 30 fps Kujo briefs and executes five Codex proposals, a trusted template and canonical review. The toured demo and narrated walkthrough use separate production processes. The default renderer remains HyperFrames. A client-authored v2 contract now maps frames, source rights, profile and captions into an immutable per-attempt plan. Keep v1 projects in place. Use the two replay examples to qualify new installs without spending model credits.

| Component | Binding and authority | Status |
| --- | --- | --- |
| Kujo Agents | sources.lock.json, videoops role files and Python CLI | Canonical review, media import and provider policy. Existing local tools passed 76 offline tests. |
| Kujo Workflows | sources.lock.json, six videoops workflow.json contracts | Production initializer executed in legacy replay. The other manifests are catalog entries. |
| Kujo Skills | skills.lock.json, 37 referenced skill files | Role-scoped advisory guidance, no execution grant |
| Codex and Ollama | package-lock.json and local qwen3.5:4b | Existing restricted Codex route with new reservations. No fresh paid Codex run. One live Ollama proposal. |
| HyperFrames and GSAP | package-lock.json, trusted HTML compiler | Browser checks, preview, strict rendering, decode and samples |
| Bloodshot and Blood | scripts/Bloodshot.Dockerfile, Ubuntu x86-64 | Linux software Vulkan, native 2D painter and opaque plate. No GPU hardware, 3D or cross-platform claim. |
| FFmpeg | Local 8.0.1, restricted subprocess environment | Probe, full decode, voice mux, audio meter and sampling |
| Software Factory ecosystem | Separate repositories and execution model | No embedded Software Factory, Foreman or retired VideoOps runtime. Spec, Dispatch, Workcell, RunLedger, CaseFile, Eval, ShipCheck, Redact and Lens are not installed production integrations. |

## B. Accountability and trust

Authored stages write kujo.handoff/v1 receipts. Operator plans never execute as HTML, shell or Blood. Exact-candidate authority stays with the Python service. Local file digests establish byte identity only. An operator must clear rights, examine recordings and explicitly authorize promotion. No candidate from this qualification was perceptually approved.

The 19-file native draft bundle and eight-file failed native attempt verified with macOS sandbox-exec denying network access. The standalone verifier also rejected changed evidence and changed manifests in tests. Redacted exports exclude candidate bytes. The checks do not authenticate a creator. Preserve the trusted manifest hash separately.

## C. Team and workflows

Setup validated all three pinned Git checkouts and installed Python dependencies. The catalog checked six roles, 37 guidance files and six workflow schemas. An authorized local planning request returned 46 input and 58 output tokens in 63,753 ms. Monetary cost was unknown. The v2 path uses deterministic stages. It makes no claim of model inspection. Codex reservations cap each role at one attempt and 196,608 input bytes in a workspace. A reservation without a usage record remains uncertain.

## D. Production and performance

See [sanitized observations](qualification-runs.json). All delivered test candidates stopped at REVIEW_INCOMPLETE. Real inputs included the original two legacy briefs, a 72-frame title rendered in each engine, a hybrid plate, timed Spanish speech, two reframed silent video variants and a 2,880-frame English tutorial with 12 voice cues. Test speech and client media stay outside Git. The two-minute audio measured −17.1 LUFS and −1.5 dBTP. Speech synchronization still requires listening.

A separate 216-frame hybrid used three 72-frame shots at 24 fps. The first test soundtrack mistakenly padded the last two shots with silence. It passed aggregate loudness and received a technical FAIL against its exact hash. The corrected child retained the defect, verified the picture hash and matched all nine sampled JPEGs including both sides of frames 72 and 144. Speech resumed at 3.004729 and 6.008979 seconds. The corrected audio passed the new silence check at −16.4 LUFS and −1.5 dBTP. The multi entry records the rejected and replacement hashes. It remains pending independent review.

The Intel Mac used a dedicated Ubuntu 24.04 container prepared with an existing pinned compiler and source packages. The network was disconnected for renders. Clang 18 needed shader byte expansion and a libavformat 60 callback signature. A first animation tripped native strobe verification. Replacing an instantaneous flash with a 600 ms ramp produced a passing build. The local test container was provisioned separately. Ubuntu CI subsequently built the committed Dockerfile from scratch, disconnected the worker and produced a native draft in 40,418 ms excluding setup. The two environments produced different movie hashes. Do not assume byte-identical output across hosts.

One same-host comparison on a 360-frame launch clip timed 16 identical review samples. Separate seeks took 8,018, 6,696 and 7,386 ms. A single selection pass took 920, 907 and 813 ms. Median elapsed time fell 87.7%. Every JPEG digest matched. Reproduce with `node scripts/benchmark-samples.mjs VIDEO`. These are sample extraction measurements. The end-to-end render times include machine contention and queue waits. Do not rank engines using those numbers. The [raw measurements](sample-benchmark.json) retain all repetitions.

## E. Operators and recovery

The MCP SDK 1.32.2 client listed tools, read profiles and retrieved the native draft's incomplete review. Chrome tested a 12-shot narrated run at 1280 and 390 pixels with no horizontal overflow. Reproduce with `CHROME=/path/to/chrome node scripts/qualify-floor.mjs ID`. The viewer displays recorded values. The CLI rechecks the current candidate.

A live 30 fps production was cancelled after picture creation. A child workspace reused the verified picture and original deadline and completed delivery checks in 2,656 ms. A caption-only hybrid revision retained the same movie hash and received a separate review ledger. The queue serializes v2 render work. A separate SIGKILL at the technical handoff preserved the parent. A simulated one-block disk refused continuation. With real disk capacity restored the new attempt rechecked the picture and completed in 2,727 ms with the same deadline. Reproduce with `node scripts/qualify-recovery.mjs`. It kills only its own fixture child. Mid-render worker loss, autonomous queue reclamation, scene-level caching, master/proxy switching and generalized cache eviction are outside the tested boundary.

## F. Release qualification and continuation

A clean macOS archive at b4fea62 installed dependencies, passed setup, doctor and 30 tests, then rendered a French square movie. That test used an existing host browser cache. Later commits have separate local checks. Separate clean trees exercised the 731941d → 42800b8 → 731941d switch on Intel macOS. Each install ran npm ci --ignore-scripts, setup, doctor and verify. Returning to the old directory repeated doctor and verify. See the [Ubuntu clean install and rollback job](https://github.com/kujolang/videoops-factory/actions/runs/53062047947/job/164309150673) for the same check against eb5ccc0 on Linux. The switch preserves separate runtime directories. It does not migrate a project backwards. No live provider spend, publication or tagged release was performed.

Continue on main from the acceptance manifest. Re-run setup and doctor, then npm run verify. Keep failed receipts. The acceptance command checks the retained evidence and source fingerprint. It does not rerender films, fetch CI or confer approval. Refresh affected evidence after changes. Use the listed commands as starting points. Private recordings are intentionally excluded. Remaining work includes automatic generation integration, arbitrary track editing and stem mixing, per-scene reuse, a full cold/warm benchmark matrix and wider ecosystem adapters. Rights are supplied by the operator. Static title holds triggered freeze warnings on several drafts and require inspection before approval. Keep unsupported capabilities visible. Rolling back requires the prior checkout with matching dependencies and a separate runtime. Preserve original workspaces and never migrate a PASS onto new bytes.

The [upstream snapshot](upstreams.json) records the installed commits, license, authority and remote HEAD at qualification. Agents, Workflows and Bloodshot have newer upstream commits. No automatic upgrades were applied. Recheck pins and rerun contract and render tests before adoption.

## Solo owner review check

Revision 571729a adds a read-only projection of the pinned VideoOps review
service. The controller and contract changes concern evidence inspection only.
The renderer, media handling, provider configuration and promotion rules are
unchanged. The earlier production measurements retain their original revisions.

The canonical review tests exercised a human perceptual pass combined with
a separate technical pass, a later superseding agent decision, a pending
decision, edited bytes and changed evidence. They checked that inspection left
the ledger file and modification time intact. The positive test uses a fixture.

The same reader checked the three existing, owner-reviewed Tidebook ledgers
locally. All three matched the candidate and human decision IDs in the
[Product Launch Factory record](https://github.com/kujolang/product-launch-factory/blob/25799d60758fa4da8d73540bbb559182b61d4b15/docs/qualification/campaign/owner-film-review.json).
Their ledger modification times stayed unchanged. These reviews belong to
that campaign and confer no approval on this factory's qualification films.
