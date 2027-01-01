import fs from "node:fs/promises";
import path from "node:path";
import { containedFile } from "./contracts.mjs";
import { digestFile, copyVerifiedAsset } from "./files.mjs";
import { workspaceFor, canonical, save } from "./production.mjs";
import { load, requireThat } from "./plan.mjs";
import { verify } from "../scripts/verify-bundle.mjs";
export async function exportRun(id, dir, redacted = false) {
  const w = await workspaceFor(id);
  const state = await load(containedFile(w, "state.json"));
  requireThat(state.finishedAt, "unfinished export");
  const current =
    state.output && !["BLOCKED", "CANCELLED"].includes(state.status)
      ? await canonical(w, "review", "status")
      : null;
  if (current)
    requireThat(
      current.state !== "BLOCKED" &&
        current.candidate?.sha256 &&
        current.candidate.path === state.output &&
        (!state.sha256 || state.sha256 === current.candidate.sha256) &&
        ["output/candidate.mp4", "output/draft.mp4"].includes(state.output),
      "review record",
    );
  const files = [];
  await fs.mkdir(dir, { mode: 0o700 });
  const add = async (relative, expected) => {
    const source = containedFile(w, relative);
    const dest = path.join(dir, relative);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    const sha256 = expected ?? (await digestFile(source));
    await copyVerifiedAsset(source, dest, sha256);
    files.push({ path: relative, sha256 });
  };
  if (redacted) {
    const projection = {
      status: current?.state ?? state.status,
      elapsedMs: state.elapsedMs,
      planHash: state.planHash,
      sha256: current?.candidate.sha256 ?? state.sha256,
    };
    await save(path.join(dir, "state.json"), projection);
    await fs.writeFile(
      path.join(dir, "events.jsonl"),
      state.stages
        .map(({ role, status, elapsedMs }) =>
          JSON.stringify({ role, status, elapsedMs }),
        )
        .join("\n") + "\n",
      { flag: "wx" },
    );
    for (const name of ["state.json", "events.jsonl"])
      files.push({
        path: name,
        sha256: await digestFile(path.join(dir, name)),
      });
    const file = path.join(dir, "manifest.json");
    await save(file, { version: 1, scope: "redacted", files, candidate: null });
    const sha256 = await digestFile(file);
    return { sha256, ...(await verify(dir, sha256)) };
  }
  for (const name of ["state.json", "events.jsonl"]) await add(name);
  for (const name of [
    "brief.json",
    "planning/toolchain.json",
    ...state.stages
      .filter((s) => /^[a-z-]+$/.test(s.role))
      .flatMap(({ role }) => [
        "planning/" + role + "-handoff.json",
        "planning/" + role + "-usage.json",
        "planning/" + role + "-reservation.json",
      ]),
    ...(state.brief.assets ?? [])
      .filter((a) => a.kind !== "image" && /^[a-z0-9-]+$/.test(a.id))
      .map((a) => "assets/" + a.id + ".receipt.json"),
    "picture.json",
    "output/chapters.json",
    "planning/revision.json",
    "planning/fixes.json",
    "planning/plan.json",
    "assets/registry.json",
    "review/decision.json",
    "review/evidence/delivery.json",
    "review/evidence/cue-check.json",
    "output/delivery.json",
    "output/metadata.json",
    "review/evidence/technical-checks.json",
    "planning/video-critic.json",
    "output/captions.vtt",
    "output/captions.srt",
    "output/transcript.txt",
  ]) {
    try {
      await add(name);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  let candidate = null;
  if (current) {
    if (state.planHash) {
      const report = await load(
        containedFile(w, "review/evidence/delivery.json"),
      );
      for (const { file, sha256 } of report.frames) {
        requireThat(/^sample-\d{3}\.jpg$/.test(file), "review frame");
        await add("review/evidence/" + file, sha256);
      }
    } else {
      const plan = await load(containedFile(w, "planning/plan.json"));
      for (const index of plan.scenes.keys())
        await add("review/evidence/shot-" + (index + 1) + ".jpg");
    }
    await add(state.output, current.candidate.sha256);
    await add("review/runtime/ledger.json");
    candidate = { path: state.output, sha256: current.candidate.sha256 };
  }
  const file = path.join(dir, "manifest.json");
  await save(file, { version: 1, id, files, candidate });
  const sha256 = await digestFile(file);
  return { sha256, ...(await verify(dir, sha256)) };
}
