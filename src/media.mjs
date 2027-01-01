import path from "node:path";
import fs from "node:fs/promises";
import { videoopsBinary, root } from "./settings.mjs";
import { containedFile } from "./contracts.mjs";
import { command } from "./process.mjs";
import { requireThat, slug } from "./plan.mjs";

// Canonical media workspaces stay outside the read-only Floor and exports.
// The operator supplies the grant separately from any model-authored brief.
export async function mediaOperation([project, action, ...args]) {
  requireThat(
    typeof project === "string" && slug.test(project),
    "media project",
  );
  const operations = [
    "doctor",
    "providers",
    "fingerprint",
    "import",
    "authorize",
    "status",
    "generate",
    "reconcile",
    "revoke",
  ];
  requireThat(operations.includes(action), "media operation");
  const privileged = ["generate", "authorize", "reconcile", "revoke"].includes(
    action,
  );
  if (privileged)
    requireThat(args.pop() === "--authorize-local", "local authorization");
  const [value, disposition] = args;
  const count = ["doctor", "providers"].includes(action)
    ? 0
    : action === "reconcile"
      ? 2
      : 1;
  requireThat(args.length === count, "media arguments");
  const workspace = path.join(root, ".runtime/media", project);
  await fs.mkdir(workspace, { recursive: true, mode: 0o700 });
  requireThat((await fs.realpath(workspace)) === workspace, "media root");
  const params = ["media", action, "--workspace", workspace];
  if (["authorize", "fingerprint", "import", "generate"].includes(action)) {
    params.push(
      action === "authorize" ? "--authorization" : "--request",
      containedFile(workspace, value),
    );
  } else if (value) {
    requireThat(/^[a-z0-9][a-z0-9_.-]{0,99}$/i.test(value), "media ID");
    params.push(
      action === "revoke" ? "--authorization-id" : "--request-id",
      value,
    );
  }
  if (action === "reconcile") {
    requireThat(
      ["confirmed-cancelled", "confirmed-failed"].includes(disposition),
      "reconciliation disposition",
    );
    params.push("--disposition", disposition);
  }
  if (privileged && action !== "generate") params.push("--authorize-local");
  const env = providerEnvironment(action);
  const { out, code } = await command(videoopsBinary, params, {
    inheritEnv: false,
    env,
    allowNonzero: true,
  });
  const result = JSON.parse(out);
  if (code !== 0)
    throw Error(
      result.error || result.state || "Canonical media request failed",
    );
  return result;
}

export function providerEnvironment(action) {
  const env = { PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: "1" };
  if (
    ["authorize", "generate"].includes(action) &&
    process.env.ELEVENLABS_API_KEY
  )
    env.ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
  return env;
}
