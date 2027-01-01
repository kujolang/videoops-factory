import path from "node:path";
import { readText, digestFile } from "./files.mjs";
import { deps, root } from "./settings.mjs";
import { load, requireThat, slug } from "./plan.mjs";
import { containedFile } from "./contracts.mjs";

export async function catalog() {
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
  const skills = {},
    workflows = {};
  for (const role of roles) {
    for (const file of ["AGENT.md", "SKILL.md"])
      await readText(containedFile(base, role.slug + "/" + file), 262144);
    for (const name of role.skills) {
      requireThat(slug.test(name), "skill ID");
      const file = containedFile(
        path.join(deps, "kujo-skills"),
        "skills/" + name + "/SKILL.md",
      );
      requireThat(
        (await readText(file, 65536)).split("\n").includes("name: " + name),
        "skill metadata " + name,
      );
      skills[name] = await digestFile(file);
    }
    for (const name of role.workflows) {
      requireThat(slug.test(name), "workflow ID");
      const file = containedFile(
        path.join(deps, "kujo-workflows"),
        name + "/workflow.json",
      );
      const wf = await load(file);
      requireThat(
        wf.id === name && wf.schema === "videoops.workflow/v1",
        "workflow " + name,
      );
      workflows[name] = await digestFile(file);
    }
  }
  return {
    roles: roles.map(({ slug, skills, workflows, maximum }) => ({
      slug,
      skills,
      workflows,
      maximum,
    })),
    workflows,
    skills,
    skillSource: await load(path.join(root, "skills.lock.json")),
  };
}
