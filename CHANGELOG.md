# Changelog

## 0.2.0 - 2027-01-01

VideoOps Factory v0.2.0 adds frame-by-frame planning, native Bloodshot rendering and hybrid productions. You can replay both original campaigns without a model call or start a new film from a local brief.

### Production

- Choose HyperFrames, compile editable Blood source on a dedicated Linux worker, or combine a Bloodshot plate with HyperFrames titles. HyperFrames remains the default.
- Plan shots in frames, import local footage and narration, apply client palettes and export landscape, portrait, square or 4:5 browser productions. Generate timed chapters, transcripts, WebVTT and SRT captions.
- Start from plain text or a structured brief. Optional local Ollama planning proposes titles. Codex proposals use pinned role guidance and per-role usage receipts. Provider operations require separate authorization.

### Review and recovery

- Seek to shots and inspect captions on desktop and mobile. The Factory Floor matches recorded decisions to the candidate and checks playback coverage. Use the CLI to verify current bytes before promotion.
- Detect silent narration cues, track failed candidates and bounded repairs, and preserve the original editable source across revisions. Resume eligible interrupted jobs with their original deadline and a verified picture.
- Inspect profiles and evidence through read-only MCP tools. Export full or redacted bundles and verify them offline. Legacy exports now include shot images.

### Reliability and performance

- Reject conflicting requests, incomplete local proposals and mismatched delivery records. Prevent failed intake from resetting recovery eligibility.
- Reduce catalog file opens from 110 to 57 with identical output. In a separate 16-frame benchmark, batched review sampling reduced median extraction time from 7.39 seconds to 0.91 seconds with matching JPEG hashes.
- Update the Kujo runtime to 1.12.0 and ws to 8.23.4. Add an 18-criterion acceptance check, clean Ubuntu upgrade and rollback tests, and a disconnected native render in CI.

### Upgrading from v0.1.1

Keep existing workspaces and install the new checkout separately. Run `npm ci --ignore-scripts`, `npm run setup`, `npm run doctor` and `npm run verify`. The original v1 brief format remains supported.

The authored workflow is an engineering preview. Native and hybrid rendering require an optional Linux x86-64 worker and support the documented 1080p landscape profile. Drafts still require independent review. Live paid generation was outside release qualification.

See the [operator guide](docs/PRODUCTION.md), [qualification limits](docs/QUALIFICATION.md) and [changes since v0.1.1](https://github.com/kujolang/videoops-factory/compare/v0.1.1...v0.2.0).

## 0.1.1 - 2026-12-23

- Verify compatibility with the official Kujo 1.11.0 release.
- Keep run details available across damaged rows and selection changes. Verification covers local fixtures. Live model, deployment and engine qualification remain separate.
- Update the locked Hono dependency to pass the production dependency audit.
