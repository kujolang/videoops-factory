import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { readText } from "./files.mjs";
import { requireThat, normalize, load } from "./plan.mjs";

export async function intake(source, provider) {
  const dir = (await fs.lstat(source)).isDirectory();
  const names = dir ? await fs.readdir(source) : [];
  const file = dir
    ? path.join(
        source,
        names.includes("original-request.md")
          ? "original-request.md"
          : "request.md",
      )
    : source;
  if (names.includes("producer-request.json")) {
    const receipt = await load(path.join(source, "producer-request.json"));
    const original = await readText(file, 12001);
    requireThat(
      receipt.schema === "videoops.production-request/v1" &&
        receipt.fixture === false &&
        receipt.source_sha256 ===
          createHash("sha256").update(original).digest("hex"),
      "request receipt",
    );
  }
  if (names.includes("brief.json")) {
    const supplied = await load(path.join(source, "brief.json"));
    await normalize(supplied);
    requireThat(!provider, "planner on structured input");
    if (names.includes("original-request.md") || names.includes("request.md")) {
      const full = await readText(file, 12001);
      requireThat(
        [supplied.request, supplied.request + "\n"].includes(full),
        "conflicting intake",
      );
    }
    return { brief: supplied, usage: null };
  }
  const request = await readText(file, 12000);
  requireThat(request.trim() && request.length <= 12000, "request");
  const b = {
    schema: "kujo.videoops.brief/v2",
    id: "story",
    title: "New production",
    client: "local",
    locale: "en",
    request,
    engine: "auto",
    format: "16:9",
    fps: 24,
    pack: "harbor",
  };
  let usage = null;
  if (provider === "ollama") {
    const model = "qwen3.5:4b";
    const endpoint = "http://127.0.0.1:11434/api/";
    const tags = await (
      await fetch(endpoint + "tags", {
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      })
    ).json();
    requireThat(
      tags.models.some(
        (m) => m.name === model && m.size > 1000000000 && !m.remote_model,
      ),
      "installed local model",
    );
    const schema = {
      type: "object",
      additionalProperties: false,
      required: ["titles"],
      properties: {
        titles: {
          type: "array",
          minItems: 1,
          maxItems: 6,
          items: { type: "string", maxLength: 52 },
        },
      },
    };
    const t = Date.now();
    const r = await fetch(endpoint + "generate", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(180000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        format: schema,
        stream: false,
        think: false,
        options: { temperature: 0, num_predict: 256, num_ctx: 4096 },
        prompt:
          "Propose 1 to 6 short screen titles, each under 52 characters. Preserve supplied facts. No tools or actions. Request follows.\n" +
          request,
      }),
    });
    requireThat(r.ok, "local planning response");
    const data = await r.json();
    const obj = JSON.parse(data.response);
    requireThat(
      Object.keys(obj).length === 1 &&
        Array.isArray(obj.titles) &&
        obj.titles.length <= 6,
      "local proposal",
    );
    b.scenes = obj.titles.map((headline) => ({ headline, frames: 96 }));
    usage = {
      model,
      elapsedMs: Date.now() - t,
      input: data.prompt_eval_count,
      output: data.eval_count,
      cost: null,
    };
  } else {
    requireThat(!provider, "planner");
    b.scenes = request
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((headline) => ({ headline, frames: 96 }));
  }
  await normalize(b);
  return { brief: b, usage };
}
