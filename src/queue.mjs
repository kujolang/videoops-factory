import { promises as fs } from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { root } from "./settings.mjs";
import { execution } from "./process.mjs";

// Bound rendering across separate CLI processes without assigning a shared
// worker to concurrent productions. Stale claims require operator inspection.
export async function withRenderSlot(id, work) {
  const queue = path.join(root, ".runtime/render-queue");
  await fs.mkdir(queue, { recursive: true, mode: 0o700 });
  if ((await fs.realpath(queue)) !== queue) throw Error("Invalid queue root");
  const claim = path.join(queue, "active");
  const signal = execution.getStore();
  for (;;) {
    signal?.throwIfAborted();
    try {
      await fs.mkdir(claim, { mode: 0o700 });
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      await delay(500, null, { signal });
    }
  }
  const file = path.join(claim, "owner.json");
  try {
    await fs.writeFile(
      file,
      JSON.stringify({
        id,
        pid: process.pid,
        started: new Date().toISOString(),
      }),
      { flag: "wx" },
    );
    return await work();
  } finally {
    await fs.unlink(file);
    await fs.rmdir(claim);
  }
}
