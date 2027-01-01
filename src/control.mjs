import fs from "node:fs/promises";
import path from "node:path";
import { canonical, workspaceFor } from "./production.mjs";
import { containedFile } from "./contracts.mjs";
import { load, formats, requireThat } from "./plan.mjs";

export async function status(id) {
  const w = await workspaceFor(id);
  const { status, stage, elapsedMs, output, brief, sha256 } = await load(
    containedFile(w, "state.json"),
  );
  const review = output ? await canonical(w, "review", "status") : null;
  return {
    id,
    status: review?.state ?? status,
    stage,
    elapsedMs,
    output,
    engine: brief.engine || "hyperframes",
    sha256: review?.candidate?.sha256 ?? sha256,
    review,
  };
}
export async function cancel(id) {
  const w = await workspaceFor(id);
  const state = await load(containedFile(w, "state.json"));
  requireThat(state.planHash && !state.finishedAt, "cancel target");
  await fs.writeFile(path.join(w, "cancel.request"), "cancel\n", {
    flag: "wx",
  });
  return { id, requested: true };
}
export async function message({ method, params }) {
  const info = {
    formats,
    engines: ["auto", "hyperframes", "bloodshot", "hybrid"],
    fps: [24, 30],
  };
  const serverInfo = { name: "videoops-factory", version: "1.0.0" };
  if (method === "initialize")
    return {
      protocolVersion: "2025-03-26",
      capabilities: { tools: {}, resources: {} },
      serverInfo,
    };
  if (method === "ping") return {};
  if (method === "resources/list")
    return {
      resources: [
        {
          uri: "videoops://profiles",
          name: "Production profiles",
          mimeType: "application/json",
        },
      ],
    };
  if (method === "resources/read" && params.uri === "videoops://profiles")
    return {
      contents: [
        {
          uri: params.uri,
          mimeType: "application/json",
          text: JSON.stringify(info),
        },
      ],
    };
  const names = ["status", "storyboard", "evidence"];
  if (method === "tools/list")
    return {
      tools: names.map((name) => ({
        name,
        description: "Read VideoOps " + name,
        inputSchema: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
          additionalProperties: false,
        },
      })),
    };
  if (method === "tools/call" && names.includes(params.name)) {
    const id = params.arguments.id;
    const w = await workspaceFor(id);
    const data =
      params.name === "status"
        ? await status(id)
        : await load(
            containedFile(
              w,
              params.name === "storyboard"
                ? "planning/plan.json"
                : "review/evidence/delivery.json",
            ),
          );
    return { content: [{ type: "text", text: JSON.stringify(data) }] };
  }
  throw Error("Unsupported method");
}
export async function mcp() {
  const { createInterface } = await import("node:readline");
  for await (const line of createInterface({ input: process.stdin })) {
    let id = null;
    try {
      requireThat(line.length <= 65536, "request length");
      const req = JSON.parse(line);
      if (req.id === undefined) continue;
      id = req.id;
      console.log(
        JSON.stringify({ jsonrpc: "2.0", id, result: await message(req) }),
      );
    } catch {
      console.log(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Unavailable request or evidence" },
        }),
      );
    }
  }
}
