import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, promises as fs } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { catalog, roleContext } from "../src/catalog.mjs";
import { deps } from "../src/settings.mjs";

test(
  "each role receives exactly its ordered, recorded guidance",
  {
    skip: existsSync(path.join(deps, "kujo-agents/videoops"))
      ? false
      : "Run setup to install the pinned catalog",
  },
  async () => {
    const registry = await catalog();
    assert.equal(registry.roles.length, 6);
    for (const { slug, skills } of registry.roles) {
      const context = await roleContext(slug);
      assert.deepEqual(context.registry, registry);
      const role = path.join(deps, "kujo-agents/videoops", slug);
      assert.equal(
        context.contract,
        await fs.readFile(path.join(role, "AGENT.md"), "utf8"),
      );
      assert.equal(
        context.skill,
        await fs.readFile(path.join(role, "SKILL.md"), "utf8"),
      );
      const sections = [];
      for (const name of skills) {
        const bytes = await fs.readFile(
          path.join(deps, "kujo-skills/skills", name, "SKILL.md"),
        );
        assert.equal(
          createHash("sha256").update(bytes).digest("hex"),
          registry.skills[name],
        );
        sections.push(bytes.toString("utf8"));
      }
      assert.equal(context.guidance, sections.join("\n"));
    }
    await assert.rejects(roleContext("absent"), /unknown role/);
  },
);
