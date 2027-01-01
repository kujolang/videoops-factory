import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { readBytes } from "./files.mjs";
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
  const structured = names.includes("brief.json");
  const hasReceipt = names.includes("producer-request.json");
  const hasOriginal = names.includes("original-request.md");
  const hasRequest = names.includes("request.md");
  const bytes =
    !structured || hasReceipt || hasOriginal || hasRequest
      ? await readBytes(file, structured ? 12001 : 12000)
      : null;
  const request = bytes?.toString("utf8");
  if (hasOriginal && hasRequest) {
    const alternate = await readBytes(path.join(source, "request.md"), 12001);
    requireThat(bytes.equals(alternate), "conflicting request files");
  }
  if (hasReceipt) {
    const receipt = await load(path.join(source, "producer-request.json"));
    requireThat(
      receipt.schema === "videoops.production-request/v1" &&
        receipt.fixture === false &&
        receipt.source_sha256 ===
          createHash("sha256").update(bytes).digest("hex"),
      "request receipt",
    );
  }
  if (structured) {
    const supplied = await load(path.join(source, "brief.json"));
    await normalize(supplied);
    requireThat(!provider, "planner on structured input");
    if (bytes) {
      requireThat(
        [supplied.request, supplied.request + "\n"].includes(request),
        "conflicting intake",
      );
    }
    return { brief: supplied, usage: null };
  }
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
    const listing = await fetch(endpoint + "tags", {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    requireThat(listing.ok, "local model listing");
    const tags = await listing.json();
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
    requireThat(
      data.done === true && data.done_reason !== "length" && !data.error,
      "incomplete local proposal",
    );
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
