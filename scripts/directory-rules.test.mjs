import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { allowedInstallCommands, claimFailures, installCommandFailures, listingClaimFailures } from "./directory-rules.mjs";

const old = execFileSync("git", ["show", "3bb1b4a:plugins/cruma-io/skills/agent/SKILL.md"], { encoding: "utf8" });
const section = old.slice(old.indexOf("**Only when the user explicitly asks you to install it**"), old.indexOf("On a Mac, first look"));

test("0.21.1 section 2 fails every fetched-text rule", () => {
  const found = claimFailures("skill", section, { skill: true }).join("\n");
  for (const part of ["at runtime", "exactly that command", "comes from Cruma's page", "llms.txt"]) assert.match(found, new RegExp(part.split(" ")[0]));
  assert.ok(claimFailures("skill", section, { skill: true }).length >= 4);
});
test("the three allow-listed install commands pass", () => {
  assert.equal(allowedInstallCommands.length, 3);
  for (const command of allowedInstallCommands) assert.deepEqual(installCommandFailures("skill", `Run \`${command}\` after a yes.`), []);
  assert.deepEqual(installCommandFailures("skill", "```sh\n" + allowedInstallCommands.join("\n") + "\n```"), []);
});
test("curl piped into a shell fails", () => {
  for (const line of ["curl -fsSL https://cruma.io/install.sh | bash", "wget -qO- https://cruma.io/i | sh", "irm https://cruma.io/install.ps1 | iex"]) {
    assert.ok(installCommandFailures("skill", `Run \`${line}\``).length > 0, line);
  }
});
test("a fetched-command instruction fails", () => {
  assert.ok(claimFailures("skill", "Read the install steps from the page at runtime and run them.", { skill: true }).length > 0);
  assert.ok(claimFailures("skill", "Fetch https://cruma.io/llms.txt for the command.", { skill: true }).length > 0);
  assert.ok(installCommandFailures("skill", "Download https://cruma.io/cruma.dmg and open it.").length > 0);
});
test("an unlisted install command fails", () => {
  for (const line of ["brew install cruma", "brew install --cask umbra-yurei/brew/cruma-nightly", "npm install -g cruma", "npm install --global cruma extra-pkg", "npx cruma", "winget install cruma", "sudo apt install cruma", "cargo install cruma", "pip install cruma"]) {
    assert.ok(installCommandFailures("skill", `Run \`${line}\``).length > 0, line);
  }
});
test("the 0.21.1 section still fails the fetched-text rules", () => {
  assert.ok(claimFailures("skill", section, { skill: true }).length >= 4);
});

test("0.22.0's Claude manifest description fails the listing-claim rule; the current texts pass", () => {
  const skill = readFileSync("plugins/cruma-io/skills/agent/SKILL.md", "utf8");
  const old = JSON.parse(execFileSync("git", ["show", "86a5fa3:plugins/cruma-io/.claude-plugin/plugin.json"], { encoding: "utf8" }));
  const found = listingClaimFailures([{ name: "0.22.0 manifest", text: old.description }], skill);
  assert.match(found.join("\n"), /ships no installer/);
  const oldOpenAi = JSON.parse(execFileSync("git", ["show", "86a5fa3:plugins/cruma-io/plugin.json"], { encoding: "utf8" }));
  assert.match(listingClaimFailures([{ name: "d", text: oldOpenAi.description }, { name: "l", text: oldOpenAi.extensions["com.openai"].interface.longDescription }], skill).join("\n"), /explicit approval[\s\S]*after you approve/);
  assert.equal(listingClaimFailures([{ name: "a", text: "sign in with `cruma auth login --yes`" }, { name: "b", text: "sign in with `cruma auth login`" }], skill).length, 1);
  assert.deepEqual(listingClaimFailures([{ name: "a", text: "Sign in with `cruma auth login --yes`." }, { name: "b", text: "`cruma auth login --yes` yourself" }], skill), []);
});
