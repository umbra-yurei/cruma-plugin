// Proves, with the Claude Code pinned in .github/workflows/validate.yml, that every name in
// marketplace.json `renames` is no longer offered and that an existing install of it moves to its target.
// For each rename it installs the old name from the last revision that listed it into a throwaway HOME,
// points that same marketplace at this tree, and starts a session: Claude Code must then have the target
// installed and enabled and the old name gone. A fresh install of the old name must be refused. The
// session start ends at "Not logged in"; plugins are loaded and migrated before that, so no credentials
// are used. The marketplace copies and HOMEs are throwaway directories under the OS temp directory.
import { spawnSync, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { CHECK_WORK, root } from "./codex-tools.mjs";

const PINNED_CLAUDE = /@anthropic-ai\/claude-code@(\d+\.\d+\.\d+)/;
const claudeVersion = PINNED_CLAUDE.exec(readFileSync(join(root, ".github/workflows/validate.yml"), "utf8"))?.[1];
if (!claudeVersion) throw new Error("validate.yml must pin @anthropic-ai/claude-code@<version>");
// Installed once into .check-work/claude-tools, like the pinned Codex in scripts/codex-tools.mjs.
const claudeTools = join(CHECK_WORK, "claude-tools");
const claudeManifest = join(claudeTools, "node_modules/@anthropic-ai/claude-code/package.json");
if (!existsSync(claudeManifest) || JSON.parse(readFileSync(claudeManifest, "utf8")).version !== claudeVersion) {
  const install = spawnSync("npm", ["install", "--no-save", "--no-package-lock", "--no-audit", "--no-fund", "--prefix", claudeTools, `@anthropic-ai/claude-code@${claudeVersion}`], { stdio: ["ignore", "inherit", "inherit"] });
  if (install.status !== 0) throw new Error(`npm install of @anthropic-ai/claude-code@${claudeVersion} failed`);
}
const claudeBin = join(claudeTools, "node_modules/.bin/claude");
const MARKETPLACE_FILE = ".claude-plugin/marketplace.json";
const TREES = [".claude-plugin", "plugins"];

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "buffer", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
const marketplace = JSON.parse(readFileSync(join(root, MARKETPLACE_FILE), "utf8"));
const renames = Object.entries(marketplace.renames ?? {});
const failures = [];

// The newest revision whose marketplace lists `name`, i.e. what an existing install was installed from.
function lastRevisionListing(name) {
  for (const revision of git("rev-list", "HEAD", "--", MARKETPLACE_FILE).toString().split("\n").filter(Boolean)) {
    let listed;
    try {
      listed = JSON.parse(git("show", `${revision}:${MARKETPLACE_FILE}`).toString());
    } catch {
      continue;
    }
    if ((listed.plugins ?? []).some((plugin) => plugin.name === name)) return revision;
  }
  return null;
}

function materialize(revision, into) {
  for (const file of git("ls-tree", "-r", "-z", "--name-only", revision, "--", ...TREES).toString().split("\0").filter(Boolean)) {
    mkdirSync(dirname(join(into, file)), { recursive: true });
    writeFileSync(join(into, file), git("show", `${revision}:${file}`));
  }
}

function useWorkingTree(into) {
  for (const tree of TREES) {
    rmSync(join(into, tree), { recursive: true, force: true });
    cpSync(join(root, tree), join(into, tree), { recursive: true });
  }
}

function claudeIn(home, cwd) {
  // PATH and HOME only: no caller credentials or Claude configuration reach the run.
  const env = { PATH: process.env.PATH, HOME: home };
  return (args) => spawnSync(claudeBin, args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 300_000 });
}

const installed = (claude) => {
  const result = claude(["plugin", "list", "--json"]);
  if (result.status !== 0) throw new Error(`claude plugin list exited ${result.status}:\n${result.stderr}`);
  return JSON.parse(result.stdout).map((plugin) => ({ id: plugin.id, enabled: plugin.enabled, version: plugin.version }));
};

for (const [from, to] of renames) {
  if (to === null) continue;
  const revision = lastRevisionListing(from);
  if (!revision) { failures.push(`no revision of ${MARKETPLACE_FILE} lists renamed name ${from}`); continue; }
  const work = mkdtempSync(join(tmpdir(), `cruma-check-renames-${from}-`));
  const [mkt, home, cwd, freshHome] = ["marketplace", "home", "cwd", "fresh-home"].map((dir) => join(work, dir));
  for (const dir of [mkt, home, cwd, freshHome]) mkdirSync(dir, { recursive: true });
  materialize(revision, mkt);

  const claude = claudeIn(home, cwd);
  const run = (args) => {
    const result = claude(args);
    if (result.status !== 0) throw new Error(`claude ${args.join(" ")} exited ${result.status}:\n${result.stdout}${result.stderr}`);
  };
  const oldId = `${from}@${marketplace.name}`;
  const newId = `${to}@${marketplace.name}`;
  run(["plugin", "marketplace", "add", mkt]);
  run(["plugin", "install", oldId]);
  if (!installed(claude).some((plugin) => plugin.id === oldId && plugin.enabled)) failures.push(`${oldId} did not install from ${revision.toString().slice(0, 7)}`);

  useWorkingTree(mkt);
  run(["plugin", "marketplace", "update", marketplace.name]);
  // Exits 0 after printing "Not logged in"; the plugin load that follows `renames` runs first.
  claude(["-p", "check renames", "--max-turns", "1"]);
  const after = installed(claude);
  if (after.some((plugin) => plugin.id === oldId)) failures.push(`existing install of ${oldId} is still installed after a session start: ${JSON.stringify(after)}`);
  if (!after.some((plugin) => plugin.id === newId && plugin.enabled)) failures.push(`existing install of ${oldId} did not move to ${newId}: ${JSON.stringify(after)}`);
  const enabled = JSON.parse(readFileSync(join(home, ".claude/settings.json"), "utf8")).enabledPlugins ?? {};
  if (oldId in enabled || enabled[newId] !== true) failures.push(`settings enabledPlugins must name ${newId}, not ${oldId}: ${JSON.stringify(enabled)}`);

  const fresh = claudeIn(freshHome, cwd);
  if (fresh(["plugin", "marketplace", "add", mkt]).status !== 0) throw new Error("fresh marketplace add failed");
  const freshInstall = fresh(["plugin", "install", oldId]);
  const freshInstalled = installed(fresh);
  if (freshInstall.status === 0 || freshInstalled.length !== 0) failures.push(`a new install of ${oldId} must be refused; it exited ${freshInstall.status} and installed ${JSON.stringify(freshInstalled)}`);

  console.log(`check-renames: ${oldId} (from ${revision.toString().slice(0, 7)}) -> ${after.map((plugin) => `${plugin.id} ${plugin.version} enabled=${plugin.enabled}`).join(", ")}; new install refused: ${freshInstall.status !== 0}`);
  rmSync(work, { recursive: true, force: true });
}

if (failures.length) { console.error(failures.map((failure) => `check-renames: ${failure}`).join("\n")); process.exit(1); }
console.log(`check-renames: ok (${renames.length} rename${renames.length === 1 ? "" : "s"}, Claude Code ${claudeVersion})`);
