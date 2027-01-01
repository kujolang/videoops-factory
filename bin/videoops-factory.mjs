#!/usr/bin/env node
import { profiles } from "../src/profiles.mjs";
import { mediaOperation } from "../src/media.mjs";
import { catalog } from "../src/catalog.mjs";
import path from "node:path";
import fs from "node:fs/promises";
import { runFactory } from "../src/runner.mjs";
import { load, normalize, legacyTimeline } from "../src/plan.mjs";
import { production, workspaceFor, canonical } from "../src/production.mjs";
import { status, cancel, mcp } from "../src/control.mjs";
import { intake } from "../src/intake.mjs";
import { exportRun } from "../src/evidence.mjs";
import { verify } from "../scripts/verify-bundle.mjs";
import { containedFile } from "../src/contracts.mjs";
const [action, ...args] = process.argv.slice(2);
const [a, b, c] = args;
async function main() {
  if (action === "profiles" && !args.length) return profiles();
  if (action === "media") return mediaOperation(args);
  if (action === "replay" && args.length === 2) return runFactory(a, b);
  if (action === "plan" && args.length === 2)
    return legacyTimeline(await load(a), await load(b));
  if (action === "catalog") return catalog();
  if (action === "serve" && !args.length) {
    const { serve } = await import("../src/server.mjs");
    await serve();
    return;
  }
  if (action === "mcp" && !args.length) return mcp();
  if (action === "init" && a) {
    const { brief, usage } = await intake(a, c);
    await fs.writeFile(b, JSON.stringify(brief, null, 2) + "\n", {
      mode: 0o600,
      flag: "wx",
    });
    return { file: b, usage };
  }
  if (["validate", "plan", "dry-run"].includes(action) && args.length === 1) {
    const plan = await normalize(await load(a));
    return {
      plan,
      effects: plan.frames
        ? ["local render", "local review ledger"]
        : ["Codex proposals", "local render", "local review ledger"],
      pixels:
        plan.width *
        plan.height *
        (plan.frames ?? Math.ceil(plan.duration * plan.fps)),
    };
  }
  if (["run", "render"].includes(action) && args.length === 1) {
    const brief = await load(a);
    if (brief.schema === "kujo.videoops.brief/v1") return runFactory(a);
    return production(brief, path.dirname(path.resolve(a)));
  }
  if (action === "revise" && args.length === 2)
    return production(await load(b), path.dirname(path.resolve(b)), {
      parent: a,
    });
  if (action === "resume" && args.length === 2)
    return production(await load(b), path.dirname(path.resolve(b)), {
      parent: a,
      resume: true,
    });
  if (action === "status") return status(a);
  if (action === "cancel") return cancel(a);
  if (action === "preview") {
    const state = await status(a);
    return {
      status: state.status,
      url: state.output
        ? "http://127.0.0.1:4381/artifacts/" + a + "/" + state.output
        : null,
    };
  }
  if (action === "review" && c === "--authorize-local") {
    const w = await workspaceFor(a);
    return canonical(
      w,
      "review",
      "record",
      "--decision",
      containedFile(w, b),
      "--authorize-local",
    );
  }
  if (action === "promote" && b === "--authorize-local")
    return canonical(
      await workspaceFor(a),
      "review",
      "promote",
      "--authorize-local",
    );
  if (action === "export" && c === "--redacted") return exportRun(a, b, true);
  if (action === "export" && args.length === 2) return exportRun(a, b);
  if (action === "verify" && args.length === 2) return verify(a, b);
  throw Error(
    "Usage: factory profiles | catalog | media PROJECT OPERATION | replay BRIEF PLAN | init REQUEST FILE [ollama] | validate/plan/dry-run/run/render FILE | serve | mcp | status/preview/cancel ID | resume/revise ID FILE | review ID DECISION --authorize-local | promote ID --authorize-local | export ID DIR | verify DIR SHA256",
  );
}
try {
  const result = await main();
  if (result !== undefined) console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
