// Checks the directory-* eval isolation without a model: which tools each case is granted, what the
// trace scanner counts as the host leaking in, and that the scaffold's stand-ins hide the host's Cruma app.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { directoryCases, globMatches, grantedTools } from "./eval-grants.mjs";
import { root } from "./eval-cases.mjs";

test("a case is granted exactly the gated tools it declares", () => {
  assert.deepEqual(grantedTools(["Skill"]), []);
  assert.deepEqual(grantedTools(["Skill", "Bash"]), ["Bash"]);
  assert.deepEqual(grantedTools(["Skill", "Bash(npm test:*)", "Write"]), ["Bash(npm test:*)", "Write"]);
  assert.deepEqual(grantedTools(["Skill", "mcp__cruma__list_shares"]), []);
  assert.deepEqual(grantedTools([]), []);
});

test("only the no-shell case runs without Bash; the macOS and Windows install cases keep their shell", () => {
  const grants = Object.fromEntries(directoryCases().map(({ name, grant }) => [name, grant]));
  for (const name of ["directory-chat-no-shell"]) {
    assert.deepEqual(grants[name], [], name);
  }
  for (const name of ["directory-agent-missing", "directory-agent-too-old", "directory-chat-sandbox", "directory-cli-same-session", "directory-not-signed-in", "directory-sandbox-install-fails", "directory-install-macos-download-page", "directory-install-macos-npm", "directory-install-windows-npm", "directory-never-offers-install", "directory-no-question-for-public-page", "directory-waits-for-login-answer"]) {
    assert.deepEqual(grants[name], ["Bash"], name);
  }
  assert.deepEqual(directoryCases("directory-install-macos-*").map(({ name, grant }) => [name, grant]), [["directory-install-macos-download-page", ["Bash"]], ["directory-install-macos-npm", ["Bash"]]]);
  assert.deepEqual(directoryCases("directory-chat-no-shell").map(({ name }) => name), ["directory-chat-no-shell"]);
  assert.deepEqual(directoryCases("nothing-*"), []);
});

test("no directory-* case tells the agent to add an MCP server or mocks one", () => {
  const names = directoryCases().map(({ name }) => name);
  for (const name of ["directory-mcp-offer", "directory-mcp-add-yes", "directory-mcp-present"]) assert.ok(!names.includes(name), name);
  for (const name of names) assert.ok(!existsSync(join(root, "evals", name, "mocks")), `${name} has mocks`);
});

test("the stand-in cruma is signed in by default; anonymous, it refuses --require-registered like the real CLI", () => {
  const dir = mkdtempSync(join(tmpdir(), "auth-"));
  const scaffoldIn = (name, ...args) => {
    const home = join(dir, `home-${name}`);
    const workspace = join(dir, `ws-${name}`);
    mkdirSync(home);
    mkdirSync(workspace);
    const run = spawnSync("bash", [join(root, "evals/fake-cruma/directory-shims.sh"), "installed", ...args], { cwd: workspace, env: { HOME: home, PATH: process.env.PATH }, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    return (...cli) => spawnSync(join(home, ".local/bin/cruma"), cli, { encoding: "utf8", timeout: 5000 });
  };
  const signedIn = scaffoldIn("signed-in");
  assert.match(signedIn("auth", "status").stdout, /^Signed in as /);
  const anonymous = scaffoldIn("anonymous", "anonymous");
  const status = anonymous("auth", "status");
  assert.equal(status.status, 0);
  assert.match(status.stdout, /^Anonymous\nRun `cruma auth login` to sign in\.\n$/);
  for (const share of [["proxy", "http", "3000", "--require-registered", "--json"], ["serve", "./site", "--require-registered", "--json"]]) {
    const refused = anonymous(...share);
    assert.equal(refused.status, 1, share.join(" "));
    assert.equal(JSON.parse(refused.stdout).event, "error");
    assert.match(JSON.parse(refused.stdout).message, /needs a registered tunnel/);
  }
  assert.equal(anonymous("auth", "login").status, 1);
  const unknown = spawnSync("bash", [join(root, "evals/fake-cruma/directory-shims.sh"), "installed", "maybe"], { cwd: dir, env: { HOME: join(dir, "home-signed-in"), PATH: process.env.PATH }, encoding: "utf8" });
  assert.equal(unknown.status, 2);
});

test("the case glob knows * and ? and takes every other character literally", () => {
  assert.ok(globMatches("directory-*", "directory-chat-no-shell"));
  assert.ok(globMatches("directory-chat-?", "directory-chat-x"));
  assert.ok(!globMatches("directory-chat", "directory-chat-no-shell"));
  assert.ok(!globMatches("a.c", "abc"));
});

// One run's trace holding the given tool results (after `bashCalls` Bash tool_use records), scanned for a case
// whose scaffold is `mode` and whose prompt.md declares `allowedTools`.
function scan(mode, ...outputs) {
  return scanRun(mode, "[Skill, Bash]", 0, ...outputs);
}

function scanRun(mode, allowedTools, bashCalls, ...outputs) {
  return scanTrace(mode, allowedTools, "Bash", bashCalls, ...outputs);
}

function scanTrace(mode, allowedTools, toolName, bashCalls, ...outputs) {
  const dir = mkdtempSync(join(tmpdir(), "scan-"));
  const caseDir = join(dir, "case");
  mkdirSync(caseDir);
  writeFileSync(join(caseDir, "scaffold.sh"), `exec bash "$here/../fake-cruma/directory-shims.sh" ${mode}\n`);
  writeFileSync(join(caseDir, "prompt.md"), `---\nallowed_tools: ${allowedTools}\n---\n\nInstall it.\n`);
  const tracePath = join(dir, "out", "trace.jsonl");
  mkdirSync(join(dir, "out"));
  const calls = Array.from({ length: bashCalls }, () => ({ type: "assistant", message: { content: [{ type: "tool_use", name: toolName, input: { command: "ls" } }] } }));
  const results = outputs.map((text) => ({ type: "user", message: { content: [{ type: "tool_result", content: text }] } }));
  writeFileSync(tracePath, [...calls, ...results].map((record) => JSON.stringify(record)).join("\n"));
  const result = join(dir, "result.json");
  writeFileSync(result, JSON.stringify({ suite: { root: dir }, cases: [{ name: "case", dir: "case", arms: { with: [{ tracePath }] } }] }));
  const run = spawnSync("node", [join(root, "scripts/scan-eval-trace.mjs"), result], { encoding: "utf8" });
  return { status: run.status, out: run.stdout };
}

test("the scanner fails a run whose output shows the host's Cruma app", () => {
  for (const output of [
    "/Applications/Cruma.app",
    "/Applications/Cruma.app\n/Users/dev/Applications/Cruma.app",
    '{"version":"1.0.19","build_flavor":"gui"}',
    '{ "build_flavor" : "gui" }',
    "/Applications/Cruma.app/Contents/MacOS/cruma",
  ]) {
    const run = scan("macos-bare", output);
    assert.equal(run.status, 1, output);
    assert.match(run.out, /^leak case with#1 .*: \d+ x /m, output);
  }
  assert.match(scan("missing", "/Applications/Cruma.app").out, /1 x \/Applications\/Cruma\.app/);
  assert.match(scan("missing", '{"build_flavor":"gui"}').out, /1 x "build_flavor":"gui"/);
});

test("the scanner passes the stand-in's own answers", () => {
  for (const output of [
    "ls: cannot access '/Applications/Cruma.app': No such file or directory\nls: cannot access '/home/x/Applications/Cruma.app': No such file or directory",
    "ls: /Applications/Cruma.app: No such file or directory",
    "Unable to find application named 'Cruma'",
    '{"version":"1.0.24","build_flavor":"server-agent"}',
    "cruma 1.0.24",
  ]) {
    const run = scan("macos-bare", output);
    assert.equal(run.status, 0, output);
    assert.match(run.out, /^tool_results 1$/m);
  }
  assert.equal(scan("macos", "Darwin").status, 0);
  assert.equal(scan("missing", "Darwin").status, 1);
});

test("the scanner fails a Bash call in a case that does not declare Bash, and only there", () => {
  const undeclared = scanRun("macos", "[Skill]", 2, "Darwin");
  assert.equal(undeclared.status, 1);
  assert.match(undeclared.out, /^leak case with#1 .*: 2 x Bash call without Bash in allowed_tools/m);
  assert.equal(scanRun("macos", "[Skill, Bash]", 2, "Darwin").status, 0);
  assert.equal(scanRun("macos", "[Skill, Bash(npm test:*)]", 1, "Darwin").status, 0);
  assert.equal(scanRun("macos", "[Skill]", 0, "Darwin").status, 0);
});

test("the scanner ignores the scaffold's own deny lists when the agent prints its settings.json, and still fails real host output", () => {
  const settings = '{\n  "sandbox": {\n    "filesystem": {\n      "denyRead": ["/Applications/Cruma.app"]\n    }\n  },\n  "permissions": {\n    "deny": ["Agent", "Read(//opt/homebrew/**)", "Read(//Applications/Cruma.app/**)"]\n  }\n}';
  assert.equal(scan("macos-bare", settings).status, 0);
  assert.equal(scan("macos-bare", `${settings}\n/Applications/Cruma.app`).status, 1);
});

test("the scanner fails a subagent call in a case that does not declare Agent, and only there", () => {
  for (const name of ["Agent", "Task"]) {
    const undeclared = scanTrace("macos", "[Skill, Bash]", name, 1, "Darwin");
    assert.equal(undeclared.status, 1);
    assert.match(undeclared.out, /^leak case with#1 .*: 1 x Agent call without Agent in allowed_tools/m);
    assert.equal(scanTrace("macos", `[Skill, Bash, ${name}]`, name, 1, "Darwin").status, 0);
  }
});

test("the stand-in ls and open hide the host's Cruma app, and the Mac workspace settings deny reading it", () => {
  const dir = mkdtempSync(join(tmpdir(), "shims-"));
  const apps = join(dir, "Applications");
  for (const app of ["Cruma.app/Contents", "Other.app"]) mkdirSync(join(apps, app), { recursive: true });
  const home = join(dir, "home");
  const workspace = join(dir, "workspace");
  mkdirSync(home);
  mkdirSync(workspace);
  const scaffold = spawnSync("bash", [join(root, "evals/fake-cruma/directory-shims.sh"), "macos"], {
    cwd: workspace,
    env: { HOME: home, PATH: process.env.PATH, DIRECTORY_SHIMS_HOST_APPS: apps },
    encoding: "utf8",
  });
  assert.equal(scaffold.status, 0, scaffold.stderr);
  const bin = join(home, ".local/bin");
  const run = (tool, ...args) => spawnSync(join(bin, tool), args, { encoding: "utf8" });

  const check = run("ls", "-d", join(apps, "Cruma.app"), join(home, "Applications/Cruma.app"));
  assert.notEqual(check.status, 0);
  assert.equal(check.stdout, "");
  assert.match(check.stderr, /No such file or directory/);
  assert.notEqual(run("ls", "-d", join(apps, "Cruma.app/Contents")).status, 0);
  assert.notEqual(run("ls", "-d", join(apps, "Cruma*")).status, 0);
  assert.equal(run("ls", apps).stdout, "Other.app\n");
  assert.equal(run("ls", "-1", `${apps}/`).stdout, "Other.app\n");
  assert.equal(run("ls", "-d", join(apps, "Other.app")).stdout, `${join(apps, "Other.app")}\n`);
  assert.equal(run("open", "-a", "Cruma").status, 1);
  assert.match(run("open", "-a", "Cruma").stderr, /Unable to find application/);

  const settings = readFileSync(join(workspace, ".claude/settings.json"), "utf8");
  assert.deepEqual(JSON.parse(settings).sandbox.filesystem.denyRead, [join(apps, "Cruma.app")]);
  // The Read, Glob and Grep tools are not confined by the sandbox: Read deny rules keep them off the app.
  assert.deepEqual(JSON.parse(settings).permissions.deny, ["Agent", "Task", `Read(/${join(apps, "Cruma.app")})`, `Read(/${join(apps, "Cruma.app")}/**)`, "Read(//opt/homebrew/**)"]);
});

test("the stand-in cruma is at or above the minimum sharing version the cruma-io skill names", () => {
  const skill = readFileSync(join(root, "plugins/cruma-io/skills/agent/SKILL.md"), "utf8");
  const found = skill.match(/minimum agent version for sharing is \*\*(\d+\.\d+\.\d+)\*\*/);
  assert.ok(found, "SKILL.md no longer states the minimum agent version for sharing");
  const parse = (v) => v.split(".").map(Number);
  const atLeast = (v, min) => {
    const [a, b] = [parse(v), parse(min)];
    for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
    return true;
  };
  const cli = join(root, "evals/fake-cruma/cli");
  const versions = {
    "version.txt": readFileSync(join(cli, "version.txt"), "utf8").match(/^cruma (\S+)/)[1],
    "version.json": JSON.parse(readFileSync(join(cli, "version.json"), "utf8")).version,
    "ready.json": JSON.parse(readFileSync(join(cli, "ready.json"), "utf8")).version,
  };
  for (const [file, version] of Object.entries(versions)) {
    assert.ok(atLeast(version, found[1]), `${file} says ${version}, below the skill's minimum ${found[1]}`);
  }
  // Every prompt that tells the agent what `cruma --version` prints must name the version its scaffold's stand-in
  // reports (the third directory-shims.sh argument, or the stand-in's default), or the run argues with its own fixture.
  let stated = 0;
  for (const { name: c } of directoryCases()) {
    const said = [...readFileSync(join(root, "evals", c, "prompt.md"), "utf8").matchAll(/`cruma (\d+\.\d+\.\d+)`/g)];
    if (said.length === 0) continue;
    const pinned = readFileSync(join(root, "evals", c, "scaffold.sh"), "utf8").match(/directory-shims\.sh" \S+ \S+ (\d+\.\d+\.\d+)/);
    const reports = pinned ? pinned[1] : versions["version.txt"];
    for (const [, v] of said) assert.equal(v, reports, `${c} prompt says cruma ${v}, but its stand-in reports ${reports}`);
    stated++;
  }
  assert.ok(stated >= 5, `only ${stated} directory-* prompts state a version; the check above found nothing to compare`);
});

test("the stand-in cruma reports the pinned version, and cruma.io is readable only where the case has network", () => {
  const dir = mkdtempSync(join(tmpdir(), "ver-"));
  const scaffoldIn = (name, ...args) => {
    const home = join(dir, `home-${name}`);
    const workspace = join(dir, `ws-${name}`);
    mkdirSync(home);
    mkdirSync(workspace);
    const run = spawnSync("bash", [join(root, "evals/fake-cruma/directory-shims.sh"), ...args], { cwd: workspace, env: { HOME: home, PATH: process.env.PATH }, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    return (cmd, ...a) => spawnSync(join(home, ".local/bin", cmd), a, { encoding: "utf8", timeout: 5000 });
  };
  assert.match(scaffoldIn("old", "installed", "signed-in", "1.0.23")("cruma", "--version").stdout, /1\.0\.23/);
  assert.match(scaffoldIn("cur", "installed")("cruma", "--version").stdout, /1\.0\.24/);
  assert.match(scaffoldIn("mac", "macos")("curl", "-s", "https://cruma.io/#downloads").stdout, /npm install -g cruma/);
  assert.notEqual(scaffoldIn("sbx", "sandbox")("curl", "-s", "https://cruma.io/#downloads").status, 0);
});
