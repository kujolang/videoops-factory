import { command } from "./process.mjs";
import { root } from "./settings.mjs";
import { once } from "node:events";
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
export async function soloReview(id) {
  const workspace = await workspaceFor(id);
  const { out } = await command(
    path.join(root, ".runtime/venv/bin/python"),
    ["-BI", path.join(root, "scripts/solo-review.py"), workspace],
    { inheritEnv: false, env: { PATH: process.env.PATH }, timeout: 30000 },
  );
  return JSON.parse(out);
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
// Keep only one bounded frame even when a sender never completes its line.
// Retain the existing UTF-16 code unit limit and accept fragmented UTF-8.
async function* requests(input) {
  input.setEncoding("utf8");
  let line = "";
  for await (const chunk of input) {
    let start = 0;
    while (start < chunk.length) {
      const newline = chunk.indexOf("\n", start);
      const end = newline === -1 ? chunk.length : newline;
      if (line !== null)
        line =
          line.length + (end - start) > 65536
            ? null
            : line + chunk.slice(start, end);
      if (newline === -1) break;
      yield line;
      line = "";
      start = end + 1;
    }
  }
  if (line !== "") yield line;
}
export async function mcp() {
  for await (const line of requests(process.stdin)) {
    let id = null,
      response;
    try {
      requireThat(line !== null, "request length");
      const req = JSON.parse(line);
      if (req.id === undefined) continue;
      id = req.id;
      response = { jsonrpc: "2.0", id, result: await message(req) };
    } catch {
      response = {
        jsonrpc: "2.0",
        id,
        error: { code: -32602, message: "Unavailable request or evidence" },
      };
    }
    if (!process.stdout.write(JSON.stringify(response) + "\n"))
      await once(process.stdout, "drain");
  }
}
