import { extract, media, inspect } from "../src/quality.mjs";
import { digestFile } from "../src/files.mjs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
const video = path.resolve(process.argv[2]);
const v = (await inspect(video)).streams.find((s) => s.codec_type === "video");
const frames = Array.from({ length: 16 }, (_, i) =>
  Math.floor((i * (Number(v.nb_frames) - 1)) / 15),
);
const samples = { separate: [], batched: [] };
let expected;
for (let i = 0; i < 3; i++) {
  for (const method of i % 2
    ? ["batched", "separate"]
    : ["separate", "batched"]) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vops-check-"));
    try {
      const start = performance.now();
      const hashes = [];
      if (method === "batched")
        hashes.push(
          ...(await extract(video, frames, dir)).map((x) => x.sha256),
        );
      else
        for (const frame of frames) {
          const file = path.join(dir, frame + ".jpg");
          await media("ffmpeg", [
            "-v",
            "error",
            "-ss",
            String((frame * Number(v.duration)) / Number(v.nb_frames)),
            "-i",
            video,
            "-vf",
            "scale=480:-2",
            "-frames:v",
            "1",
            "-q:v",
            "2",
            file,
          ]);
          hashes.push(await digestFile(file));
        }
      samples[method].push(Math.round(performance.now() - start));
      expected ??= hashes;
      assert.deepEqual(hashes, expected);
    } finally {
      await fs.rm(dir, { force: true, recursive: true });
    }
  }
}
const median = (arr) => arr.toSorted((a, b) => a - b)[1];
console.log(
  JSON.stringify(
    {
      platform: process.platform,
      cpu: os.cpus()[0].model,
      video: await digestFile(video),
      frames,
      samples,
      units: "ms",
      identical: true,
      improvement: 1 - median(samples.batched) / median(samples.separate),
    },
    null,
    2,
  ),
);
