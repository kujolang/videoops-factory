import path from "node:path";
import { createHash } from "node:crypto";
import { readText, readBytes } from "./files.mjs";
import { deps, root } from "./settings.mjs";
import { load, requireThat, slug } from "./plan.mjs";
import { containedFile } from "./contracts.mjs";

export async function catalog() {
  return (await inspectCatalog()).registry;
}

export async function roleContext(role) {
  const { registry, guidance, contract, skill } = await inspectCatalog(role);
  const assignment = registry.roles.find((item) => item.slug === role);
  requireThat(assignment, "unknown role");
  return {
    registry,
    contract,
    skill,
    skills: assignment.skills,
    guidance: assignment.skills.map((name) => guidance.get(name)).join("\n"),
  };
}

async function inspectCatalog(selected) {
  const base = path.join(deps, "kujo-agents/videoops");
  const roles = (await load(containedFile(base, "videoops-catalog.json")))
    .agents;
  const expected = [
    "producer",
    "creative-director",
    "asset-scout",
    "media-generator",
    "hyperframes-editor",
    "video-critic",
  ];
  requireThat(
    roles.length === 6 &&
      expected.every((r) => roles.some((a) => a.slug === r)),
    "production team",
  );
  const selectedSkills = new Set(
    roles.find((r) => r.slug === selected)?.skills,
  );
  const guidance = new Map();
  let contract, skill;
  const skills = {},
    workflows = {};
  for (const role of roles) {
    for (const file of ["AGENT.md", "SKILL.md"]) {
      const text = await readText(
        containedFile(base, role.slug + "/" + file),
        262144,
      );
      if (role.slug === selected) {
        if (file === "AGENT.md") contract = text;
        else skill = text;
      }
    }
    for (const name of role.skills) {
      requireThat(slug.test(name), "skill ID");
      if (Object.hasOwn(skills, name)) continue;
      const file = containedFile(
        path.join(deps, "kujo-skills"),
        "skills/" + name + "/SKILL.md",
      );
      const bytes = await readBytes(file, 65536);
      const text = bytes.toString("utf8");
      if (selectedSkills.has(name)) guidance.set(name, text);
      requireThat(
        text.split("\n").includes("name: " + name),
        "skill metadata " + name,
      );
      skills[name] = createHash("sha256").update(bytes).digest("hex");
    }
    for (const name of role.workflows) {
      requireThat(slug.test(name), "workflow ID");
      if (Object.hasOwn(workflows, name)) continue;
      const file = containedFile(
        path.join(deps, "kujo-workflows"),
        name + "/workflow.json",
      );
      const bytes = await readBytes(file, 1024 * 1024);
      const wf = JSON.parse(bytes.toString("utf8"));
      requireThat(
        wf.id === name && wf.schema === "videoops.workflow/v1",
        "workflow " + name,
      );
      workflows[name] = createHash("sha256").update(bytes).digest("hex");
    }
  }
  return {
    contract,
    skill,
    guidance,
    registry: {
      roles: roles.map(({ slug, skills, workflows, maximum }) => ({
        slug,
        skills,
        workflows,
        maximum,
      })),
      workflows,
      skills,
      skillSource: await load(path.join(root, "skills.lock.json")),
    },
  };
}
