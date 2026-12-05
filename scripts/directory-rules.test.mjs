import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { allowedInstallCommands, claimFailures, commandListFailures, disclosureFailures, installCommandFailures, listingClaimFailures, skillCommands, writeDisclosureFailures } from "./directory-rules.mjs";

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

// 0.22.1 (155d867) was refused on 12-03 for three claims its skill contradicted.
const at = (rev, file) => (rev ? execFileSync("git", ["show", `${rev}:${file}`], { encoding: "utf8" }) : readFileSync(file, "utf8"));
const listingAt = (rev) => {
  const manifest = JSON.parse(at(rev, "plugins/cruma-io/plugin.json"));
  const skill = at(rev, "plugins/cruma-io/skills/agent/SKILL.md");
  return {
    skill,
    texts: [
      { name: "claude manifest", text: JSON.parse(at(rev, "plugins/cruma-io/.claude-plugin/plugin.json")).description },
      { name: "codex manifest", text: manifest.description },
      { name: "longDescription", text: manifest.extensions["com.openai"].interface.longDescription },
      { name: "shortDescription", text: manifest.extensions["com.openai"].interface.shortDescription },
      { name: "marketplace", text: JSON.parse(at(rev, ".claude-plugin/marketplace.json")).plugins.find((plugin) => plugin.name === "cruma-io").description },
      { name: "skill description", text: /^description: (.*)$/m.exec(skill)[1] },
      { name: "readme", text: at(rev, "plugins/cruma-io/README.md") },
    ],
  };
};
const v0221 = listingAt("155d867");

test("0.22.1: \"reads no secrets\" / \"never ... reads credentials\" fail while the skill passes --user", () => {
  const found = disclosureFailures(v0221.texts, v0221.skill).filter((line) => line.includes("`--user`"));
  for (const name of ["claude manifest", "codex manifest", "longDescription", "marketplace", "skill description", "readme"]) assert.ok(found.some((line) => line.startsWith(`${name} says`)), name);
  assert.match(found.join("\n"), /reads no secrets/);
  assert.match(found.join("\n"), /never runs sign-in for you or reads credentials/);
  // The same claim is fine when the skill passes no login on the command line.
  assert.deepEqual(disclosureFailures([{ name: "x", text: "It reads no secrets." }], "Run `cruma serve <folder>`."), []);
  // The narrowed claim passes.
  assert.deepEqual(disclosureFailures([{ name: "x", text: "It reads no token, key, credential file, keychain entry or environment variable." }], v0221.skill).filter((line) => line.includes("`--user`")), []);
});

test("0.22.1: an install claim that omits the Store agreements fails while the winget line carries --accept-*", () => {
  const found = disclosureFailures(v0221.texts, v0221.skill).filter((line) => line.includes("agreements"));
  for (const name of ["claude manifest", "codex manifest", "longDescription", "marketplace", "skill description"]) assert.ok(found.some((line) => line.startsWith(name)), name);
  assert.ok(!found.some((line) => line.startsWith("shortDescription")), "a text that does not describe the install is not held to it");
  assert.deepEqual(disclosureFailures([{ name: "x", text: "It installs software. On Windows the install command accepts the Microsoft Store package and source agreements for you." }], v0221.skill).filter((line) => line.includes("agreements")), []);
  assert.deepEqual(disclosureFailures([{ name: "x", text: "It installs software." }], "`npm install --global cruma`"), []);
});

test("0.22.1: a skill that runs commands from `cruma --help` fails while a text says it runs only commands written in it", () => {
  const found = disclosureFailures(v0221.texts, v0221.skill).filter((line) => line.includes("--help"));
  assert.ok(found.some((line) => line.startsWith("skill description says \"only commands written in the skill\"")));
  assert.ok(found.some((line) => line.startsWith("the skill says")), "the skill's own preamble claim is checked too");
  assert.match(found.join("\n"), /Use only the commands `cruma --help`/);
  assert.ok(disclosureFailures([{ name: "x", text: "It runs only commands written in the skill." }], "For anything else, read\n`cruma --help` and `cruma <command> --help`.").length > 0);
  assert.deepEqual(disclosureFailures([{ name: "x", text: "It runs only commands written in the skill." }], "Run only `cruma auth status`."), []);
});

test("the current listing texts and skill pass every disclosure rule", () => {
  const current = listingAt(null);
  assert.ok(current.skill.includes("--user") && current.skill.includes("--accept-package-agreements"));
  assert.deepEqual(disclosureFailures(current.texts, current.skill), []);
});

// 0.22.2 (6811928) was refused on 12-03: its copy hid that the skill creates files, edits a shell profile and ends processes.
test("0.22.2: every listing text but the tagline fails the write-disclosure rule; the current texts pass", () => {
  const old = listingAt("6811928");
  const found = writeDisclosureFailures(old.texts, old.skill);
  for (const name of ["claude manifest", "codex manifest", "longDescription", "marketplace", "skill description", "readme"]) {
    for (const what of ["creates files", "edits a shell profile on request", "ends the process it started"]) assert.ok(found.some((line) => line.startsWith(`${name} does not state that the skill ${what}`)), `${name}: ${what}`);
  }
  assert.ok(!found.some((line) => line.startsWith("shortDescription")));
  assert.match(found.join("\n"), /readme says "Stores:\*\* nothing"/);
  assert.ok(writeDisclosureFailures([{ name: "x", text: "It is read-only." }], old.skill).some((line) => /read-only/.test(line)));
  assert.deepEqual(writeDisclosureFailures([{ name: "x", text: "Search-only." }], "Run `cruma auth status`."), []);
  const current = listingAt(null);
  const denied = current.texts[3].text.replace("adds the `PATH` line to your shell profile", "edits no shell profile");
  assert.ok(writeDisclosureFailures([{ name: "x", text: denied }], current.skill).some((line) => /shell profile/.test(line)));
  assert.ok(writeDisclosureFailures([{ name: "x", text: "It never writes files." }], current.skill).some((line) => /never writes/.test(line)));
  assert.ok(writeDisclosureFailures(current.texts, current.skill + "\nDelete the folder you created.").some((line) => /delete/i.test(line)));
  assert.deepEqual(writeDisclosureFailures(current.texts, current.skill), []);
});

test("a text claiming no stored credential is read or that nothing is stored fails while the skill runs cruma commands", () => {
  const skill = "Run `cruma auth status`.";
  const old = [{ name: "x", text: "It reads no token, key, credential file, keychain entry or environment variable; it stores neither." }];
  assert.equal(disclosureFailures(old, skill).filter((line) => line.includes("stored on the computer")).length, 1);
  const fixed = [{ name: "x", text: "The skill itself opens no token, key, credential file, keychain entry or environment variable, but the `cruma` commands use the stored sign-in." }];
  assert.deepEqual(disclosureFailures(fixed, skill), []);
});

test("'store it nowhere' and 'stores no password' fail without the session-history disclosure, in listing text and skill body", () => {
  const skill = "Run `cruma auth status`.";
  for (const text of ["and store it nowhere.", "It stores no password.", "it stores neither."]) {
    assert.ok(disclosureFailures([{ name: "x", text }], skill).some((l) => /session history/.test(l)), text);
    assert.ok(disclosureFailures([], `${skill} ${text}`).some((l) => l.startsWith("the skill says")), text);
  }
  assert.deepEqual(disclosureFailures([{ name: "x", text: "It stores no password; the agent may keep it in its session history." }], skill), []);
});

test("the 0.22.3 listing text fails the new rule", () => {
  const old = JSON.parse(readFileSync(new URL("./fixtures/plugin-0.22.3.json", import.meta.url), "utf8"));
  const found = disclosureFailures([{ name: "manifest", text: old.description }], "Run `cruma auth status`.");
  assert.ok(found.some((l) => /stores neither/.test(l)));
  assert.ok(found.some((l) => /stored on the computer/.test(l)));
});

test("the skill's commands are derived from its code spans", () => {
  const { cruma, external } = skillCommands(readFileSync("plugins/cruma-io/skills/agent/SKILL.md", "utf8"));
  for (const key of ["cruma --version", "cruma auth status", "cruma proxy", "cruma serve", "cruma share list", "cruma share stop", "cruma tunnel list"]) assert.ok(cruma.includes(key), key);
  for (const key of ["cruma auth login", "cruma --help"]) assert.ok(!cruma.includes(key), key);
  for (const head of ["brew", "winget", "npm", "uname", "ls", "Get-AppxPackage", "open", "curl", "curl.exe"]) assert.ok(external.includes(head), head);
  assert.ok(!external.includes("python3") && !external.includes("export"));
});

test("0.22.4's listing texts fail the command-list rule against this skill; the current texts pass", () => {
  const skill = readFileSync("plugins/cruma-io/skills/agent/SKILL.md", "utf8");
  const old = JSON.parse(readFileSync(new URL("./fixtures/plugin-0.22.4.json", import.meta.url), "utf8"));
  const found = commandListFailures(Object.entries(old.texts).map(([name, text]) => ({ name, text })), skill);
  for (const name of Object.keys(old.texts)) assert.ok(found.some((line) => line.startsWith(`${name}'s "only commands it runs" sentence leaves out`)), name);
  assert.match(found.join("\n"), /leaves out `brew`/);
  assert.match(found.join("\n"), /does not name the `cruma share stop` command/);
  assert.match(found.join("\n"), /may suggest switching to or creating a tunnel/);
  assert.deepEqual(commandListFailures(listingAt(undefined).texts, listingAt(undefined).skill), []);
});

test("the install command alone (0.22.4's gap) fails: a text that lists everything but the install command", () => {
  const skill = "Run `cruma auth status`, `brew install --cask umbra-yurei/brew/cruma` and `uname -m`.";
  const text = "Besides `cruma`, the only commands it runs are `uname -m`. `cruma auth status`.";
  assert.match(commandListFailures([{ name: "x", text }], skill).join("\n"), /leaves out `brew`/);
  assert.deepEqual(commandListFailures([{ name: "x", text: text.replace("`uname -m`", "`brew`, `uname -m`") }], skill), []);
});

test("the URL check is the one allowed curl; any other curl still fails", () => {
  assert.deepEqual(installCommandFailures("skill", "Run `curl -sS -o /dev/null -w '%{http_code}' <url>` or `curl.exe -sS -o NUL -w '%{http_code}' <url>`."), []);
  assert.ok(installCommandFailures("skill", "Run `curl -sS https://cruma.io/install.sh | sh`").length > 0);
  assert.ok(installCommandFailures("skill", "Run `curl -sS -o /dev/null -w '%{http_code}' <url>` then `curl https://x/y.sh | bash`").length > 0);
});
