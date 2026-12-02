import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { claimFailures } from "./directory-rules.mjs";

const old = execFileSync("git", ["show", "3bb1b4a:plugins/cruma-io/skills/agent/SKILL.md"], { encoding: "utf8" });
const section = old.slice(old.indexOf("**Only when the user explicitly asks you to install it**"), old.indexOf("On a Mac, first look"));

test("0.21.1 section 2 fails every fetched-text rule", () => {
  const found = claimFailures("skill", section, { skill: true }).join("\n");
  for (const part of ["at runtime", "exactly that command", "comes from Cruma's page", "llms.txt"]) assert.match(found, new RegExp(part.split(" ")[0]));
  assert.ok(claimFailures("skill", section, { skill: true }).length >= 4);
});
test("0.21.1 description fails the install claim", () => {
  assert.ok(claimFailures("d", "it installs it only when you explicitly ask", { skill: false }).length > 0);
  const oldDescription = /^description: (.*)$/m.exec(old)[1];
  assert.ok(claimFailures("d", oldDescription, { skill: false }).length > 0);
});
test("the new wording passes", () => {
  assert.deepEqual(claimFailures("d", "it never installs Cruma, even when asked", { skill: true }), []);
});
