import path from "node:path";
import { readText } from "./files.mjs";
import { root } from "./settings.mjs";
import { validateBrief, validatePlan, containedFile } from "./contracts.mjs";
import { film } from "./bloodshot.mjs";

export const formats = {
  "16:9": [1920, 1080],
  "9:16": [1080, 1920],
  "1:1": [1080, 1080],
  "4:5": [1080, 1350],
};
export const slug = /^[a-z0-9][a-z0-9-]{0,63}$/;
export function requireThat(ok, label) {
  if (!ok) throw Error("Invalid or unsupported " + label);
}
const string = (s, max = 120) =>
  typeof s === "string" &&
  s.trim() &&
  s.length <= max &&
  !/[\x00-\x08\x0b-\x1f]/.test(s);
function keys(o, allowed) {
  requireThat(
    o &&
      typeof o === "object" &&
      !Array.isArray(o) &&
      Object.keys(o).every((k) => allowed.split(" ").includes(k)),
    "fields",
  );
}
export async function load(file) {
  return JSON.parse(await readText(file, 1024 * 1024));
}
export async function normalize(b) {
  if (b?.schema === "kujo.videoops.brief/v1") return validateBrief(b);
  keys(
    b,
    "schema id title client locale request engine format fps pack scenes assets narration facts",
  );
  requireThat(
    b.schema === "kujo.videoops.brief/v2" &&
      [b.id, b.client, b.pack].every(
        (x) => typeof x === "string" && slug.test(x),
      ),
    "identity",
  );
  requireThat(
    string(b.title) &&
      string(b.request, 12000) &&
      string(b.locale, 20) &&
      /^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(b.locale),
    "intake",
  );
  requireThat(
    ["hyperframes", "bloodshot", "hybrid", "auto"].includes(b.engine) &&
      typeof b.format === "string" &&
      Object.hasOwn(formats, b.format) &&
      [24, 30].includes(b.fps),
    "profile",
  );
  const [width, height] = formats[b.format];
  const style = await load(
    containedFile(path.join(root, "packs"), b.pack + ".json"),
  );
  keys(style, "version background ink accent");
  requireThat(
    style.version === 1 &&
      [style.background, style.ink, style.accent].every(
        (c) => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c),
      ),
    "style",
  );
  const assets = b.assets ?? [];
  requireThat(Array.isArray(assets) && assets.length <= 64, "assets");
  const ids = new Map();
  for (const a of assets) {
    keys(a, "id kind file sha256 source rights expires");
    requireThat(
      typeof a.id === "string" &&
        slug.test(a.id) &&
        !ids.has(a.id) &&
        ![
          "kujo-logo",
          "departure-mono",
          "music",
          "narration",
          "plate",
        ].includes(a.id),
      "asset ID",
    );
    requireThat(
      string(a.file, 300) &&
        !/^[a-z][a-z0-9+.-]*:|^[/\\]|\\|(?:^|\/)\.\.(?:\/|$)/i.test(a.file) &&
        string(a.source, 500) &&
        string(a.rights, 500) &&
        (!Object.hasOwn(a, "expires") ||
          (typeof a.expires === "string" &&
            Date.parse(a.expires) > Date.now())),
      "asset rights",
    );
    requireThat(
      typeof a.kind === "string" &&
        typeof a.sha256 === "string" &&
        /^[a-f0-9]{64}$/.test(a.sha256) &&
        {
          image: /\.(png|jpe?g|webp)$/,
          video: /\.(mov|mp4|webm)$/,
          audio: /\.(wav|mp3|m4a)$/,
        }[a.kind]?.test?.(a.file),
      "asset type or hash",
    );
    ids.set(a.id, a.kind);
  }
  if (Object.hasOwn(b, "narration"))
    requireThat(ids.get(b.narration) === "audio", "narration");
  if (b.facts !== undefined)
    requireThat(
      Array.isArray(b.facts) &&
        b.facts.length <= 50 &&
        b.facts.every((f) => {
          keys(f, "text source");
          return string(f.text, 500) && string(f.source, 500);
        }),
      "facts",
    );
  requireThat(
    Array.isArray(b.scenes) && b.scenes.length >= 1 && b.scenes.length <= 60,
    "storyboard",
  );
  let frames = 0;
  const scenes = b.scenes.map((s, i) => {
    keys(s, "headline frames caption assetId trim");
    requireThat(
      Number.isSafeInteger(s.frames) &&
        s.frames >= b.fps &&
        string(s.headline, 52),
      "scene copy or timing",
    );
    if (s.assetId !== undefined)
      requireThat(["video", "image"].includes(ids.get(s.assetId)), "visual");
    if (s.trim !== undefined)
      requireThat(
        ids.get(s.assetId) === "video" &&
          Number.isSafeInteger(s.trim) &&
          s.trim >= 0 &&
          s.trim <= 3600 * b.fps,
        "trim",
      );
    if (b.narration || s.caption !== undefined)
      requireThat(
        string(s.caption, 84) &&
          !/[\n<>]|-->/.test(s.caption) &&
          s.caption.length * b.fps <= 20 * s.frames,
        "caption or reading speed",
      );
    const first = frames;
    frames += s.frames;
    return {
      ...s,
      id: "scene-" + (i + 1),
      first,
      end: frames,
      start: first / b.fps,
      duration: s.frames / b.fps,
    };
  });
  requireThat(frames <= 180 * b.fps, "duration");
  const engine = b.engine === "auto" ? "hyperframes" : b.engine;
  const plan = {
    ...b,
    assets,
    engine,
    reason:
      b.engine === "auto"
        ? "Default portable browser profile"
        : "Explicit operator choice",
    width,
    height,
    style,
    frames,
    duration: frames / b.fps,
    scenes,
    audio: b.narration ? "narration" : "silent",
  };
  if (engine !== "hyperframes") {
    requireThat(
      b.pack === "harbor" && !scenes.some((s) => s.assetId),
      "native pack or plate",
    );
    film(plan, engine === "hybrid");
  }
  return plan;
}

export function captions(plan) {
  function at(f) {
    return new Date(Math.round((f * 1000) / plan.fps))
      .toISOString()
      .slice(11, 23);
  }
  const cues = plan.scenes
    .filter((s) => s.caption)
    .map((s, i) => [i + 1, at(s.first) + " --> " + at(s.end), s.caption]);
  const join = (sep) =>
    cues
      .map(([i, t, v]) => [i, t.replaceAll(".", sep), v].join("\n"))
      .join("\n\n") + "\n";
  return {
    vtt: "WEBVTT\n\n" + join("."),
    srt: join(","),
    transcript: cues.map((c) => c[2]).join("\n"),
  };
}

// Preserve legacy presentation fields and map only the timeline to frame units.
export function legacyTimeline(brief, storyboard) {
  validateBrief(brief);
  validatePlan(storyboard, brief);
  const fps = brief.fps,
    frames = Math.round(brief.duration * fps);
  let edge = 0;
  const scenes = storyboard.scenes.map((scene) => {
    const first = edge;
    edge = Math.round((scene.start + scene.duration) * fps);
    requireThat(edge > first && edge <= frames, "legacy frame range");
    return { ...scene, first, end: edge, frames: edge - first };
  });
  requireThat(edge === frames, "legacy end frame");
  return {
    ...storyboard,
    frames,
    scenes,
    engine: "hyperframes",
    audio: "silent",
  };
}
