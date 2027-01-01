import { command } from "./process.mjs";
import { digestFile } from "./files.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { requireThat } from "./plan.mjs";

export function media(bin, args, opts = {}) {
  return command(bin, args, {
    inheritEnv: false,
    env: { PATH: process.env.PATH },
    ...opts,
  });
}
export async function inspect(file) {
  return JSON.parse(
    (
      await media("ffprobe", [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-of",
        "json",
        "-show_streams",
        "-show_format",
        file,
      ])
    ).out,
  );
}
export function samples(plan) {
  return [
    ...new Set(
      plan.scenes.flatMap((s) => [
        s.first,
        Math.floor((s.first + s.end) / 2),
        s.end - 1,
      ]),
    ),
  ].sort((a, b) => a - b);
}
export async function extract(video, frames, folder) {
  const expr = frames.map((f) => "eq(n," + f + ")").join("+");
  await media("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    "-xerror",
    "-i",
    video,
    "-vf",
    "select='" + expr + "',scale=480:-2",
    "-fps_mode",
    "vfr",
    "-q:v",
    "2",
    path.join(folder, "sample-%03d.jpg"),
  ]);
  return Promise.all(
    frames.map(async (frame, i) => {
      const file = "sample-" + String(i + 1).padStart(3, "0") + ".jpg";
      return { frame, file, sha256: await digestFile(path.join(folder, file)) };
    }),
  );
}
// Flag captions whose whole frame interval lies in measured silence.
// Audible material is not evidence of speech intelligibility or approval.
export function silentCues(log, plan) {
  const ranges = [];
  let start;
  for (const [, event, raw] of log.matchAll(
    /silence_(start|end): ([0-9.]+)/g,
  )) {
    if (event === "start") start = Number(raw);
    else if (start !== undefined) {
      ranges.push([start, Number(raw)]);
      start = undefined;
    }
  }
  if (start !== undefined) ranges.push([start, plan.duration]);
  const epsilon = 1 / plan.fps;
  return plan.scenes
    .filter(
      (s) =>
        s.caption &&
        ranges.some(
          ([from, to]) =>
            from <= s.start + epsilon && to >= s.start + s.duration - epsilon,
        ),
    )
    .map((s) => s.id);
}

export async function qualify(workspace, plan, picture, voice) {
  const file = path.join(workspace, "output/candidate.mp4");
  const folder = path.join(workspace, "review/evidence");
  if (voice) {
    const seconds = Number((await inspect(voice)).format.duration);
    requireThat(
      Number.isFinite(seconds) &&
        seconds <= plan.duration + 1 / plan.fps &&
        seconds >= plan.duration - 0.5,
      "voice length",
    );
    await media("ffmpeg", [
      "-nostdin",
      "-v",
      "error",
      "-xerror",
      "-i",
      picture,
      "-i",
      voice,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-af",
      "apad",
      "-t",
      String(plan.duration),
      "-ar",
      "48000",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
      file,
    ]);
  } else await fs.copyFile(picture, file, fs.constants.COPYFILE_EXCL);
  const metadata = await inspect(file);
  const v = metadata.streams.find((s) => s.codec_type === "video");
  const a = metadata.streams.find((s) => s.codec_type === "audio");
  const [n, d] = v.avg_frame_rate.split("/").map(Number);
  requireThat(
    v.codec_name === "h264" &&
      v.pix_fmt === "yuv420p" &&
      v.color_space === "bt709" &&
      v.color_transfer === "bt709" &&
      v.color_primaries === "bt709" &&
      Number(v.start_time) === 0 &&
      v.width === plan.width &&
      v.height === plan.height &&
      Number(v.nb_frames) === plan.frames &&
      n === plan.fps * d &&
      Math.abs(Number(v.duration) - plan.duration) < 0.5 / plan.fps,
    "video profile",
  );
  requireThat(
    metadata.streams.length === (voice ? 2 : 1) &&
      (!voice ||
        (a?.codec_name === "aac" &&
          a.sample_rate === "48000" &&
          Math.abs(+a.duration - plan.duration) < 0.05)),
    "stream layout",
  );
  const args = [
    "-v",
    "info",
    "-xerror",
    "-i",
    file,
    "-vf",
    "blackdetect=d=0.5:pix_th=0.02,freezedetect=d=2",
  ];
  if (voice)
    args.push(
      "-af",
      "silencedetect=n=-42dB:d=0.4,ebur128=peak=true:framelog=verbose",
    );
  const { err } = await media("ffmpeg", [...args, "-f", "null", "-"]);
  if (voice) {
    const missing = silentCues(err, plan);
    await fs.writeFile(
      path.join(folder, "cue-check.json"),
      JSON.stringify({ missing, thresholdDb: -42, minimumSeconds: 0.4 }),
    );
    requireThat(!missing.length, "silent narration cues " + missing.join(", "));
  }
  const warnings = err
    .split("\n")
    .filter((x) => /black_start|freeze_start/.test(x));
  const audio = voice
    ? {
        lufs: Number(err.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]),
        peak: Number(err.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]),
      }
    : null;
  if (audio)
    requireThat(
      audio.peak <= 0 && audio.lufs >= -32 && audio.lufs <= -10,
      "audio loudness or peak",
    );
  const frames = await extract(file, samples(plan), folder);
  metadata.sha256 = await digestFile(file);
  const checks = { frames, warnings, audio, semanticApproval: false };
  await fs.writeFile(
    path.join(folder, "delivery.json"),
    JSON.stringify(checks, null, 2),
  );
  await fs.writeFile(
    path.join(workspace, "output/delivery.json"),
    JSON.stringify(metadata, null, 2),
  );
  return { sha256: metadata.sha256, checks };
}
