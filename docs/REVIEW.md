# Review and release

The runner produces a candidate, not an automatic final release. The canonical `kujo-agents` review service records its SHA-256 and prevents a decision about one file from approving another.

Open the candidate and review the full picture and audio behavior, including intentional silence, cuts, text, legibility and the final bumper. Check it in the intended playback context. Only a reviewer who exercised the required capabilities may attest them. Contact sheets, screenshots, model descriptions, metadata and waveforms do not substitute for full playback or listening.

The run contains a technical decision with `perceptual: REVIEW_INCOMPLETE`. A capable reviewer creates a new strict `videoops-review-decision/v1` JSON file using the pinned schema at `.runtime/deps/kujo-agents/videoops/tools/contracts/review-decision.schema.json`. Include the exact candidate checksum, actual reviewer identity, only exercised capabilities, workspace-relative evidence, a non-future timestamp and actionable defects for any failed gate. Do not copy PASS into a template without performing the review.

```sh
.runtime/venv/bin/videoops review status --workspace /absolute/run
.runtime/venv/bin/videoops review record --workspace /absolute/run --decision /absolute/run/review/human-decision.json --authorize-local
.runtime/venv/bin/videoops review promote --workspace /absolute/run --destination output/final.mp4 --authorize-local
```

The `--authorize-local` flag represents the operator's action, not permission embedded in model output. This is a local tool, not a defense against another process running as the same user. The Factory Floor distinguishes the run snapshot from recorded review decisions. Use `review status` for current verification before promotion.

A repair produces a new render attempt and candidate. Submit it through `review render-attempt` and `review submit-candidate` before recording a new decision. The canonical ledger limits failed defect cycles to three. The first release does not automatically run an editor repair loop or upload final videos to a public account.

## Solo owner playback evidence

A solo operator may watch and listen to the entire candidate and record a
human perceptual decision under their own identity. An independent agent can
critique that same candidate separately in the calling campaign. Keep the
agent critique separate from the owner's viewing and listening record.

Run `node bin/videoops-factory.mjs solo-review ID` to verify the current human
decision. This local read-only command uses the pinned VideoOps service to
check the active candidate, both review gates and preserved evidence under
one lock. It returns the exact candidate hash, human identity, capabilities,
decision ID, review time and evidence digests. Keep the result private.
A later perceptual decision supersedes the earlier one. Even if normal
status shows APPROVED, the command exits nonzero for an agent-only review
or missing full playback or listening. It never records decisions or promotes
a film. The caller must match the candidate hash and reviewer identity to
the campaign and check the independent critique separately. Local identities
are operator attestations.
