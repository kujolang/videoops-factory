import { profiles } from "./profiles.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { canonical, workspaceFor } from "./production.mjs";
import { containedFile } from "./contracts.mjs";
import { load, requireThat } from "./plan.mjs";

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
          text: JSON.stringify(profiles()),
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
          properties: {
            id: { type: "string" },
            ...(name === "evidence"
              ? {
                  summary: {
                    type: "boolean",
                    description: "Return counts and audio metrics only",
                  },
                }
              : {}),
          },
          required: ["id"],
          additionalProperties: false,
        },
      })),
    };
  if (method === "tools/call" && names.includes(params.name)) {
    const { id, summary = false, ...extra } = params.arguments;
    requireThat(
      typeof summary === "boolean" &&
        (!Object.hasOwn(params.arguments, "summary") ||
          params.name === "evidence") &&
        !Object.keys(extra).length,
      "tool arguments",
    );
    let data;
    if (params.name === "status") data = await status(id);
    else {
      const w = await workspaceFor(id);
      const read = (name) => load(containedFile(w, name));
      if (params.name === "storyboard") data = await read("planning/plan.json");
      else {
        const state = await read("state.json");
        const authored = Boolean(state.planHash);
        const report = await read(
          authored
            ? "review/evidence/delivery.json"
            : "review/evidence/technical-checks.json",
        );
        data = summary
          ? {
              source: authored ? "delivery" : "technical-checks",
              semanticApproval: report.semanticApproval,
              ...(authored
                ? {
                    samples: report.frames.length,
                    warnings: report.warnings.length,
                    audio: report.audio,
                  }
                : {
                    commands: report.commands.length,
                    failed: report.commands.filter((c) => c.code !== 0).length,
                  }),
            }
          : report;
      }
    }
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
