import fs from "node:fs/promises";
import path from "node:path";
import { workspaceFor } from "../src/production.mjs";
import { status } from "../src/control.mjs";
import { load, requireThat } from "../src/plan.mjs";
import { containedFile } from "../src/contracts.mjs";
import { copyVerifiedAsset } from "../src/files.mjs";
const [dir, ...ids] = process.argv.slice(2);
requireThat(ids.length === 3, "comparison inputs");
await fs.mkdir(dir, { mode: 0o700 });
let reference;
const clips = [];
for (const id of ids) {
  const w = await workspaceFor(id);
  const info = await status(id);
  const plan = await load(containedFile(w, "planning/plan.json"));
  const engine = info.engine;
  const key = JSON.stringify([
    plan.client,
    plan.width,
    plan.height,
    plan.fps,
    plan.scenes,
  ]);
  reference ??= key;
  requireThat(
    key === reference &&
      ["hyperframes", "bloodshot", "hybrid"].includes(engine),
    "matching native study",
  );
  await copyVerifiedAsset(
    containedFile(w, info.output),
    path.join(dir, engine + ".mp4"),
    info.sha256,
  );
  clips.push(
    `<article><h2>${engine}</h2><video controls muted playsinline src="${engine}.mp4"></video><p>${info.review.state} · ${info.elapsedMs / 1000}s</p><code>${info.sha256}</code></article>`,
  );
}
await fs.writeFile(
  path.join(dir, "index.html"),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>VideoOps comparison</title>
<style>body{background:#111;color:#eee;font:16px system-ui;padding:4vw}main{display:grid;gap:2vw;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}h2{text-transform:capitalize}video{width:100%}code{overflow-wrap:anywhere}button{padding:12px}input{width:65%}</style>
<h1>Renderer comparison</h1><p>Local review candidates. Elapsed times include queueing and checks.</p>
<button type="button" id="play">Play all</button> <input aria-label="Scrub all movies" type="range" min="0" max="1000" value="0">
<main>${clips.join("")}</main><script>
const films=[...document.querySelectorAll('video')];
document.querySelector('input').oninput=e=>films.forEach(v=>{v.pause();if(v.duration)v.currentTime=e.target.value*v.duration/1000});
document.querySelector('button').onclick=()=>films.forEach(v=>{v.currentTime=0;v.play()});
</script></html>`,
);
