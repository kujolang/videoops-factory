import { withRenderSlot } from "./queue.mjs";
import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { runsRoot, videoopsBinary, root } from "./settings.mjs";
import { command, execution } from "./process.mjs";
import { containedFile } from "./contracts.mjs";
import { copyVerifiedAsset, digestFile } from "./files.mjs";
import { load, normalize, requireThat, captions } from "./plan.mjs";
import { renderProject } from "./render.mjs";
import { native } from "./bloodshot.mjs";
import { qualify, inspect } from "./quality.mjs";

export const hash = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
export async function save(file, value) {
  const tmp = file + "." + randomUUID();
  await fs.writeFile(tmp, JSON.stringify(value, null, 2) + "\n", {
    mode: 0o600,
    flag: "wx",
  });
  await fs.rename(tmp, file);
}
export async function workspaceFor(id) {
  requireThat(typeof id === "string" && /^[\w-]{1,150}$/.test(id), "run ID");
  const dir = path.join(runsRoot, id);
  requireThat((await fs.realpath(dir)) === dir, "run location");
  return dir;
}
export async function canonical(workspace, group, action, ...args) {
  const { out, code } = await command(
    videoopsBinary,
    [group, action, "--workspace", workspace, ...args],
    {
      inheritEnv: false,
      env: { PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: "1" },
      allowNonzero: true,
    },
  );
  if (!out) throw Error("Canonical tools unavailable. Run setup");
  const value = JSON.parse(out);
  if (code && value.state !== "BLOCKED")
    throw Error(value.error || "Canonical operation failed");
  return value;
}
async function stageAssets(w, plan, base) {
  const registry = [];
  const manifest = {
    assets: plan.assets.map((a) => ({
      id: a.id,
      type: a.kind,
      origin: "original",
      status: "SUPPLIED",
      usage_status: "pending",
      requirement_id: a.id,
    })),
  };
  await save(path.join(w, "assets/asset-manifest.json"), manifest);
  for (const a of plan.assets) {
    const source = containedFile(base, a.file);
    requireThat((await fs.stat(source)).size <= 128000000, "media size");
    const relative = "assets/" + a.id + path.extname(source);
    const dest = path.join(w, relative);
    await copyVerifiedAsset(source, dest, a.sha256);
    if (a.kind !== "image") {
      const req = {
        schema: "videoops-media-request/v1",
        request_id: a.id,
        job_id: plan.id,
        asset_id: a.id,
        requirement_id: a.id,
        shot_ids: plan.scenes.map((s) => s.id),
        capability: "local_import",
        provider: "local",
        model: null,
        voice: null,
        settings: {},
        input: { path: relative, sha256: a.sha256 },
        language: null,
        target_duration_seconds: plan.duration,
        output_format: path.extname(source).slice(1),
        alignment: "none",
        authorization_id: null,
        budget: {
          max_credits: 0,
          max_cost: 0,
          currency: "USD",
          estimate_evidence: null,
        },
        attempt: 1,
        retry_of: null,
        rights: {
          evidence: {
            path: "planning/plan.json",
            sha256: await digestFile(path.join(w, "planning/plan.json")),
          },
          license: a.rights,
          attribution: null,
          restrictions: [],
          intended_use: plan.title,
        },
      };
      const file = path.join(w, "planning/import-" + a.id + ".json");
      await save(file, req);
      const receipt = await canonical(w, "media", "import", "--request", file);
      requireThat(
        receipt.state === "SUCCESS" && receipt.original.sha256 === a.sha256,
        "import",
      );
      await save(path.join(w, "assets/" + a.id + ".receipt.json"), receipt);
    }
    const info = await inspect(dest);
    const v = info.streams.find((s) => s.codec_type === "video");
    if (a.kind !== "audio")
      requireThat(v && v.width * v.height <= 16777216, "media dimensions");
    if (a.kind === "video") {
      requireThat(
        !info.streams.some((s) => s.codec_type === "audio"),
        "footage must be muted before import",
      );
      for (const s of plan.scenes.filter((s) => s.assetId === a.id))
        requireThat(
          Number(v.duration) * plan.fps + 0.01 >= s.frames + (s.trim || 0),
          "footage length",
        );
    }
    registry.push({ ...a, path: relative });
  }
  await save(path.join(w, "assets/registry.json"), registry);
  return registry;
}
export async function production(
  brief,
  base,
  { parent = null, resume = false } = {},
) {
  const plan = await normalize(brief);
  requireThat(plan.frames, "authored plan");
  const id = brief.id + "-" + randomUUID();
  const w = path.join(runsRoot, id);
  await fs.mkdir(runsRoot, { recursive: true, mode: 0o700 });
  requireThat((await fs.realpath(runsRoot)) === runsRoot, "storage");
  await fs.mkdir(w, { mode: 0o700 });
  for (const dir of [
    "output",
    "assets",
    "planning",
    "review/evidence",
    "production",
  ])
    await fs.mkdir(path.join(w, dir), { recursive: true });
  const started = Date.now();
  const state = {
    id,
    pid: process.pid,
    title: plan.title,
    parent,
    startedAt: new Date(started).toISOString(),
    status: "PLANNING",
    brief: plan,
    stages: [],
    elapsedMs: 0,
    output: null,
    planHash: hash(plan),
    deadline: started + 3600000,
  };
  const file = path.join(w, "state.json");
  const event = async (role, status, message) => {
    await fs.appendFile(
      path.join(w, "events.jsonl"),
      JSON.stringify({ at: new Date().toISOString(), role, status, message }) +
        "\n",
    );
    state.elapsedMs = Date.now() - started;
    await save(file, state);
  };
  const controller = new AbortController();
  const check = async () => {
    if (
      Date.now() > state.deadline ||
      (await fs.stat(path.join(w, "cancel.request")).then(
        () => true,
        () => false,
      ))
    )
      controller.abort();
  };
  const stage = async (role, next, work) => {
    await check();
    controller.signal.throwIfAborted();
    const t = Date.now();
    const entry = {
      role,
      status: "running",
      startedAt: new Date(t).toISOString(),
    };
    state.stage = role;
    state.stages.push(entry);
    await event(role, "started", role);
    const timer = setInterval(check, 500);
    let result;
    try {
      result = await execution.run(controller.signal, work);
    } finally {
      clearInterval(timer);
    }
    await check();
    controller.signal.throwIfAborted();
    Object.assign(entry, {
      status: "completed",
      finishedAt: new Date().toISOString(),
      elapsedMs: Date.now() - t,
    });
    await save(path.join(w, "planning/" + role + "-handoff.json"), {
      role,
      next,
      mode: "deterministic",
      planHash: state.planHash,
      elapsedMs: entry.elapsedMs,
      result,
    });
    await event(role, "completed", role + " completed");
    return result;
  };
  try {
    await save(path.join(w, "brief.json"), brief);
    await stage("intake", "storyboard", async () => {
      if (parent) {
        const prior = await load(
          path.join(await workspaceFor(parent), "state.json"),
        );
        requireThat(prior.brief.client === plan.client, "client");
        requireThat(prior.finishedAt, "active parent");
        if (resume) {
          requireThat(
            ["BLOCKED", "CANCELLED"].includes(prior.status) &&
              prior.planHash === state.planHash,
            "resume",
          );
          state.deadline = prior.deadline;
        }
      }
      requireThat(state.deadline > Date.now(), "deadline");
      const { bsize, bavail } = await fs.statfs(w);
      requireThat(bsize * bavail > 512 * 1024 * 1024, "free space");
      return { operatorSupplied: true, providerCalls: 0 };
    });
    await stage("storyboard", "registry", async () => {
      await save(path.join(w, "planning/plan.json"), plan);
      if (plan.scenes.some((s) => s.caption)) {
        const { vtt, srt, transcript } = captions(plan);
        for (const [name, text] of Object.entries({
          "captions.vtt": vtt,
          "captions.srt": srt,
          "transcript.txt": transcript,
        }))
          await fs.writeFile(path.join(w, "output", name), text);
      }
      return { frames: plan.frames };
    });
    const assets = await stage("registry", "composition", () =>
      stageAssets(w, plan, base),
    );
    state.status = "EDITING";
    const picture = await stage("composition", "technical", () =>
      withRenderSlot(id, async () => {
        const tools = {
          node: process.version,
          platform: process.platform,
          arch: process.arch,
          ffmpeg: (
            await command("ffmpeg", ["-version"], {
              inheritEnv: false,
              env: { PATH: process.env.PATH },
            })
          ).out.split("\n")[0],
          packageLock: await digestFile(path.join(root, "package-lock.json")),
          sourceLock: await digestFile(path.join(root, "sources.lock.json")),
        };
        await save(path.join(w, "planning/toolchain.json"), tools);
        const cacheKey = hash([
          tools,
          plan,

          process.env.VIDEOOPS_BLOODSHOT_CONTAINER || null,
          await Promise.all(
            ["production", "template", "render", "bloodshot"].map((n) =>
              digestFile(path.join(root, "src", n + ".mjs")),
            ),
          ),
        ]);
        let video;
        if (resume) {
          const previous = await workspaceFor(parent);
          const record = await load(path.join(previous, "picture.json")).catch(
            () => null,
          );
          if (record && record.key === cacheKey) {
            video = path.join(w, "production/reused.mp4");
            await copyVerifiedAsset(
              containedFile(previous, record.path),
              video,
              record.sha256,
            );
            state.reusedFrom = parent;
          }
        }
        if (!video) {
          if (plan.engine !== "hyperframes") {
            video = await native(plan, w);
            if (plan.engine === "hybrid") {
              const plate = {
                id: "plate",
                kind: "video",
                path: path.relative(w, video),
                sha256: await digestFile(video),
                source: "production/bloodshot/vops.blood",
              };
              assets.push(plate);
              await save(path.join(w, "assets/registry.json"), assets);
            }
          }
          if (plan.engine !== "bloodshot")
            video = (await renderProject({ workspace: w, assets, brief }))
              .video;
        }
        const record = {
          key: cacheKey,
          path: path.relative(w, video),
          sha256: await digestFile(video),
        };
        await save(path.join(w, "picture.json"), record);
        return record;
      }),
    );
    state.status = "REVIEWING";
    const delivery = await stage(
      "technical",
      "independent-review",
      async () => {
        const voice = assets.find((a) => a.id === plan.narration);
        const result = await qualify(
          w,
          plan,
          path.join(w, picture.path),
          voice && path.join(w, voice.path),
        );
        return result;
      },
    );
    state.output = "output/candidate.mp4";
    state.sha256 = delivery.sha256;
    const review = (...args) => canonical(w, "review", ...args);
    await review(
      "render-attempt",
      "--attempt-id",
      "render-1",
      "--outcome",
      "succeeded",
    );
    await review(
      "submit-candidate",
      "--candidate",
      state.output,
      "--render-attempt-id",
      "render-1",
    );
    const decision = path.join(w, "review/decision.json");
    await save(decision, {
      version: "videoops-review-decision/v1",
      id: "technical-1",
      candidate_sha256: delivery.sha256,
      technical: "PASS",
      perceptual: "REVIEW_INCOMPLETE",
      reviewer: {
        identity: "VideoOps delivery checks",
        type: "technical_tool",
        capabilities_exercised: ["deterministic_validation"],
      },
      evidence: [
        "review/evidence/delivery.json",
        "output/delivery.json",
        "planning/plan.json",
      ],
      defects: [],
      reviewed_at: new Date().toISOString(),
    });
    await review("record", "--decision", decision, "--authorize-local");
    state.status = (await review("status")).state;
    state.finishedAt = new Date().toISOString();
    await event(
      "technical",
      "pending",
      "Independent playback and listening required",
    );
    return {
      id,
      workspace: w,
      status: state.status,
      sha256: state.sha256,
      elapsedMs: state.elapsedMs,
    };
  } catch (error) {
    state.status = controller.signal.aborted ? "CANCELLED" : "BLOCKED";
    state.error = error.message;
    state.finishedAt = new Date().toISOString();
    for (const s of state.stages)
      if (s.status === "running") s.status = "failed";
    await event(state.stage, "failed", state.error);
    throw Error(id + ": " + error.message, { cause: error });
  }
}
