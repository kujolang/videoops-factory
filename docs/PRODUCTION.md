# Producing a local candidate

Use Node 26.12.1 or later 26.x, Git, Python 3.10+, and FFmpeg and ffprobe 6+ with H.264 and AAC. Start at the repository root. Setup downloads pinned dependencies. The first browser render may also download Chromium. Prepare and test the browser on the intended machine before disconnecting.

```sh
npm ci --ignore-scripts
npm run setup
npm run doctor
node bin/videoops-factory.mjs catalog
node bin/videoops-factory.mjs dry-run examples/tide.json
node bin/videoops-factory.mjs run examples/tide.json
npm start
```

Open the [local Floor](http://127.0.0.1:4381). The final JSON from an authored run identifies the directory, candidate checksum, elapsed time and review state. No model login is needed for an authored v2 production. Use the direct Node executable for JSON output. Use the existing Codex login for [legacy sourced Kujo briefs](AGENT-SETUP.md).

## Prepare an edit

Copy [the English title](../examples/tide.json) or [the French square sequence](../examples/field-guide.json). The optional intake command accepts a text file or a directory containing request.md. Without a planner, it turns one short line per shot into four-second titles and preserves the request. For a longer plain-language brief, explicitly select the locally installed Ollama qwen3.5:4b model. Use a new output path. The local planner rejects incomplete or length-limited responses. Read the generated file and check factual claims before rendering. The planner only proposes titles. It cannot authorize operations.

```sh
node bin/videoops-factory.mjs init request.md my-film.json
node bin/videoops-factory.mjs init intake other-film.json ollama
node bin/videoops-factory.mjs plan my-film.json
node bin/videoops-factory.mjs render my-film.json
```

Use a distinct client slug. Each run has its own registry and workspace. This is organization within a trusted local account. Use separate operating system accounts and workers for confidential clients. The built-in browser layouts support 1920×1080, 1080×1920, 1080×1080 and 1080×1350 at 24 or 30 fps. The allowed range is one to 60 scenes, one second minimum per scene and three minutes total. Timing uses integer frame counts and exclusive end frames. The plan preserves the locale and optional sourced facts. Operators remain responsible for verifying rights, consent, disclosures and claims.

To add a browser palette, copy [paper](../packs/paper.json) to a new lowercase slug in packs and change the three six-digit hex colors. Use its basename as pack. Review contrast and line breaks for every target. Fonts follow the browser's sans-serif fallback in non-Kujo profiles. The v1 Kujo template retains its supplied font and logo. Keep brand-critical work on a qualified profile.

## Add media

Only use inspected trusted local files. Put assets under the brief's directory and record the actual SHA-256 from `shasum -a 256 path`. For example, these are fields to merge into an authored brief. Replace the two placeholders and supply real evidence.

```json
{
  "assets": [
    {"id":"shore","kind":"video","file":"media/shore.mp4","sha256":"REPLACE","source":"Camera master 7","rights":"Client release 14"},
    {"id":"voice","kind":"audio","file":"media/voice.wav","sha256":"REPLACE","source":"Session 2","rights":"Narrator release 19"}
  ],
  "narration":"voice",
  "scenes":[{"headline":"Follow the tide","assetId":"shore","trim":12,"frames":72,"caption":"Follow the tide."}]
}
```

At 24 fps this consumes three seconds beginning half a second into a silent video. Footage with an audio stream must be muted before registration. Visual assets are contained within the frame. Accepted file types are PNG, JPEG, WebP, MOV, MP4, WebM, WAV, MP3 and M4A. Include an optional ISO timestamp in expires to enforce an expiry. Clips and voice imports use the canonical local media service with a zero budget. Production retains separate originals and receipts. Automatic paid generation is disabled. Use authorized canonical media workflows separately before registration.

Use one approved voice or premixed master. Its duration must match within half a second short or one frame long. Supply one timed caption per narrated scene, up to 84 characters and 20 characters per second. The factory writes SRT, WebVTT, transcript and chapter frame/sample offsets. A caption interval entirely in silence fails the delivery check. Inspect review/evidence/cue-check.json. The detector uses −42 dB and 400 ms with a one-frame tolerance. Check actual words and alignment manually. Delivery uses AAC at 48 kHz. The current broad technical gate checks integrated loudness between −32 and −10 LUFS and true peak at or below 0 dBTP. It provides no broadcaster-specific mastering guarantee.

## Native and hybrid production

Use a dedicated, disposable Linux x86-64 Docker worker. The optional recipe targets Ubuntu 24.04, Bloodshot a08a238, Blood 0.0.23 and software Vulkan. Read [qualification limits](QUALIFICATION.md) before relying on it. Installation downloads source and toolchains. Each worker retains build inputs and cache until stopped. Do not share workers across clients.

```sh
sh scripts/worker.sh setup
export VIDEOOPS_BLOODSHOT_CONTAINER="$(sh scripts/worker.sh start)"
node bin/videoops-factory.mjs run examples/bloodshot.json
node bin/videoops-factory.mjs run examples/hybrid.json
docker stop "$VIDEOOPS_BLOODSHOT_CONTAINER"
```

Bloodshot uses the harbor palette, 1920×1080 and a total duration representable in whole milliseconds. Use short basic Latin titles up to 26 characters. The procedural painter generates the animated ticks. The native worker only compiles the factory template. The hybrid path creates a silent opaque plate and adds the browser title layer. VideoOps owns the final audio mux. Neither native profile accepts extra visual assets. Auto selects HyperFrames. An explicit renderer never falls back silently. A failed build retains its diagnostics under production/bloodshot. Cancelling a Docker client can leave its bounded worker command finishing under the worker lock. Check the worker or retire it before reuse.

Compare three matching candidates locally with `node scripts/compare.mjs comparison HF_ID BLOOD_ID HYBRID_ID`. Open comparison/index.html. Keep the directory private until cleared for distribution.

## Operate and recover

Replace ID with the emitted run ID. Preview URLs require the local Floor. Resume accepts a finished cancelled or blocked authored attempt without a submitted output, the unchanged original input and its original deadline. If a child failed before completing intake, retry from its original parent. Use status and review for a submitted candidate. It also accepts a dead local controller at the technical handoff if no queue owner, review ledger or cancellation request exists and the completed picture still matches. Do not reclaim a live worker. It makes a new workspace and rechecks assets. It can reuse a verified completed picture. A user revision starts from a submitted candidate and may change the brief. Changes to the sidecar captions or voice can reuse a matching picture. A changed picture requires a new render. Reused work links to its source workspace. Keep the parent and original production. When chapters include sourceRun, resolve their source relative to that original workspace. The authored browser project only stages referenced picture assets. Narration stays in the run assets directory for the final mux. Each output goes through fresh delivery checks and a new review ledger.

```sh
node bin/videoops-factory.mjs status ID
node bin/videoops-factory.mjs preview ID
node bin/videoops-factory.mjs cancel ID
node bin/videoops-factory.mjs resume ID my-film.json
node bin/videoops-factory.mjs revise ID edited.json
```

The v2 local queue serializes composition across CLI processes. A hard crash may leave .runtime/render-queue/active/owner.json. Confirm the owner, worker and subprocesses have stopped before setting aside a stale claim. Preserve an unfinished run for investigation. Never automatically replay an uncertain effect. Render locks and cache files are local to this machine.

## Review, evidence and integration

Read [review instructions](REVIEW.md). The Floor displays recorded decisions for the matching output path and digest. Missing or mismatched records display as unavailable. A recorded playback pass missing required capabilities displays as incomplete. Use status to revalidate the bytes. Technical checks include full decoding, color tags, stream layout, frame timing and samples at each start, midpoint and last frame. Freeze and black intervals are advisory. A held title can legitimately trigger a freeze warning. Playback and listening remain separate requirements. Only an authorized independent reviewer should use the following local operations.

```sh
node bin/videoops-factory.mjs review ID review/human-decision.json --authorize-local
node bin/videoops-factory.mjs promote ID --authorize-local
```

A private full export can include client media, text, paths, evidence, receipts and reviewer identity. Before sharing, check every file and its rights. Use a fresh destination. Retain the returned manifest SHA-256 independently. Both export modes consult the current canonical ledger for a completed candidate. Keep the canonical CLI installed. The full bundle preserves the historical state snapshot and ledger separately. The redacted option only includes selected operational data and hashes. It omits the video, raw events, brief and review decision. Neither mode grants approval. The standalone verifier checks listed bytes and candidate linkage. It cannot attest execution, clear rights, or guarantee an exact rerender.

```sh
node bin/videoops-factory.mjs export ID private-bundle
node bin/videoops-factory.mjs export ID summary-bundle --redacted
node scripts/verify-bundle.mjs private-bundle EXPECTED_SHA256
```

Configure a local MCP client to run node with the absolute path to bin/videoops-factory.mjs and the argument mcp. The server exposes videoops://profiles plus status, storyboard and evidence tools keyed by run ID. For the evidence tool pass summary set to true to receive counts and audio metrics first. Omit it for the full delivery report or legacy technical checks. Use status for the current review decision. Run only in a trusted client because storyboards can reveal private copy. Use the [operator skill](../skills/videoops-factory/SKILL.md) for a file-capable agent.

## Import and provider controls

For a canonical production intake directory, init reads original-request.md and checks producer-request.json against the original digest when present. It preserves a compatible brief.json and refuses conflicting copy. If both request.md and original-request.md are present, their bytes must match, including final newlines. Use `node bin/videoops-factory.mjs plan examples/launch-brief.json examples/launch-plan.json` to inspect a legacy plan with integer frame ranges. The replay command accepts the same file pair.

Run `node bin/videoops-factory.mjs media PROJECT providers` or substitute doctor. Each lowercase project slug has a private .runtime/media/PROJECT directory outside the Floor. Use the installed kujo-agents videoops/tools/contracts schemas to prepare the manifest, request and grant in that directory. The media subcommand accepts fingerprint FILE, import FILE and status REQUEST_ID. Only explicit local operators can invoke authorize GRANT, generate REQUEST, revoke GRANT_ID or reconcile REQUEST_ID DISPOSITION by appending the separate --authorize-local argument. Generation can spend money. The provider still requires an unexpired matching canonical grant, verified entitlements and a bounded request. Only the ELEVENLABS_API_KEY environment reference is supported for the remote adapter. Never include a credential value in input files. For an uncertain outcome, check status and verify the provider result before choosing confirmed-failed or confirmed-cancelled. Never retry an unconfirmed operation. Review approved media and register the resulting local file by digest in the production brief.

## Check a target before editing

Run `node bin/videoops-factory.mjs profiles` for the same format and renderer constraints exposed through MCP. This describes supported inputs. Run doctor for installed tools and render the matching example to qualify a specific machine. Run `node bin/videoops-factory.mjs catalog` after setup to verify role guidance and workflow files against the installed checkout.
