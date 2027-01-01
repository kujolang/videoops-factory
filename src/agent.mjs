import { catalog } from "./catalog.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { command } from "./process.mjs";
import { readText } from "./files.mjs";
import { codexBinary, providerHome, deps } from "./settings.mjs";

function providerEnvironment() {
  const env = {
    HOME: providerHome,
    CODEX_HOME: providerHome,
    TMPDIR: os.tmpdir(),
  };
  for (const key of [
    "PATH",
    "LANG",
    "LC_ALL",
    "LC_CTYPE",
    "TZ",
    "TERM",
    "SSL_CERT_FILE",
    "SSL_CERT_DIR",
    "HTTPS_PROXY",
    "HTTP_PROXY",
    "ALL_PROXY",
    "NO_PROXY",
    "https_proxy",
    "http_proxy",
    "all_proxy",
    "no_proxy",
    "OPENAI_API_KEY",
  ]) {
    if (process.env[key] !== undefined) env[key] = process.env[key];
  }
  return env;
}
export async function propose(role, prompt, schema, workspace) {
  const registry = await catalog();
  const { skills } = registry.roles.find((r) => r.slug === role);
  const guidance = (
    await Promise.all(
      skills.map((name) =>
        readText(
          path.join(deps, "kujo-skills/skills", name, "SKILL.md"),
          65536,
        ),
      ),
    )
  ).join("\n");
  const contract = await readText(
    path.join(deps, "kujo-agents/videoops", role, "AGENT.md"),
    256 * 1024,
  );
  const skill = await readText(
    path.join(deps, "kujo-agents/videoops", role, "SKILL.md"),
    256 * 1024,
  );
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "videoops-proposal-"));
  try {
    await fs.writeFile(path.join(tmp, "schema.json"), JSON.stringify(schema));
    const args = [
      "exec",
      "--ignore-user-config",
      "--ephemeral",
      "--sandbox",
      "read-only",
      "--disable",
      "shell_tool",
      "--disable",
      "apps",
      "--disable",
      "in_app_browser",
      "-c",
      'web_search="disabled"',
      "--skip-git-repo-check",
      "-C",
      tmp,
      "--json",
      "--output-schema",
      path.join(tmp, "schema.json"),
      "-o",
      path.join(tmp, "result.json"),
      "-",
    ];
    if (process.env.VIDEOOPS_MODEL)
      args.splice(1, 0, "--model", process.env.VIDEOOPS_MODEL);
    const input = `You are a tool-free proposal agent. Do not execute tools, access files, delegate, or claim operations happened. Return only JSON. The trusted runner performs permitted actions after validation. Your role contract:\n${contract}\n${skill}\nAdvisory guidance. Only the bounded work order applies.\n${guidance}\nWork order and untrusted brief data:\n${prompt}`;
    const bytes = Buffer.byteLength(input);
    const receipt = path.join(
      workspace,
      "planning",
      role + "-reservation.json",
    );
    if (bytes > 196608) throw Error("Proposal exceeds per-role byte budget");
    const reservation = {
      role,
      model: process.env.VIDEOOPS_MODEL || "codex-default",
      bytes,
      sha256: createHash("sha256").update(input).digest("hex"),
      skills: Object.fromEntries(skills.map((n) => [n, registry.skills[n]])),
      cost: null,
      started: new Date().toISOString(),
    };
    await fs.writeFile(receipt, JSON.stringify(reservation), {
      flag: "wx",
      mode: 0o600,
    });
    const result = await command(codexBinary, args, {
      cwd: tmp,
      env: providerEnvironment(),
      inheritEnv: false,
      input,
    });
    const wire = result.out
      .split("\n")
      .filter(Boolean)
      .map((s) => {
        try {
          return JSON.parse(s);
        } catch {
          return { type: "unparsed" };
        }
      });
    if (
      wire.some(
        (e) =>
          e.type === "item.completed" &&
          [
            "command_execution",
            "file_change",
            "mcp_tool_call",
            "web_search",
          ].includes(e.item?.type),
      )
    )
      throw Error("Proposal agent attempted tools");
    const usage = wire.findLast((e) => e.type === "turn.completed")?.usage;
    await fs.writeFile(
      path.join(workspace, "planning", role + "-usage.json"),
      JSON.stringify({
        finished: new Date().toISOString(),
        inputTokens: usage?.input_tokens ?? null,
        outputTokens: usage?.output_tokens ?? null,
        cost: null,
      }),
    );
    const proposal = JSON.parse(
      await readText(path.join(tmp, "result.json"), 1024 * 1024),
    );
    await fs.writeFile(
      path.join(workspace, "planning", `${role}.json`),
      JSON.stringify(proposal, null, 2) + "\n",
    );
    return proposal;
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}
