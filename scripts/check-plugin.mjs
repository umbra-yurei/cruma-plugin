import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { allowedInstallCommands, installCommandFailures } from "./install-commands.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const directory = join(root, "plugins/cruma-io");
const local = join(root, "plugins/cruma-local");
const cloud = join(root, "plugins/cruma-cloud");
const retired = join(root, "plugins/cruma");
const failures = [];

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

function json(directory, file) { return JSON.parse(readFileSync(join(directory, file), "utf8")); }
function count(directory) { return readdirSync(directory, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).length; }
function validIcon(file) {
  const contents = readFileSync(file);
  if (contents.length < 24 || contents.subarray(1, 4).toString() !== "PNG") return false;
  const width = contents.readUInt32BE(16);
  const height = contents.readUInt32BE(20);
  return width === height && width >= 512 && width <= 2048 && statSync(file).size < 2_000_000;
}

// cruma-io and cruma-local each bundle the local MCP server: both manifests declare only `cruma`, run the
// same in-plugin Node launcher, and pass it only the launcher file (the launcher owns the origin arguments).
const readme = readFileSync(join(root, "README.md"), "utf8");
const skills = new Map();
for (const [plugin, name] of [[directory, "cruma-io"], [local, "cruma-local"]]) {
  const claude = json(plugin, ".mcp.json");
  const codex = json(plugin, "mcp.json").mcpServers;
  if (Object.keys(claude).join() !== "cruma" || Object.keys(codex).join() !== "cruma") failures.push(`${name} manifests must declare only \`cruma\``);
  if (claude.cruma?.args?.length !== 1 || codex.cruma?.args?.length !== 1) failures.push(`${name} manifests must pass only the launcher file; the launcher owns origin arguments`);
  const claudeLauncher = claude.cruma?.args?.[0]?.replace("${CLAUDE_PLUGIN_ROOT}/", "");
  const codexLauncher = codex.cruma?.args?.[0]?.replace("${PLUGIN_ROOT}/", "");
  if (claude.cruma?.command !== "node" || codex.cruma?.command !== "node" || claudeLauncher !== codexLauncher || !existsSync(join(plugin, claudeLauncher ?? ""))) failures.push(`${name} manifests must run the same in-plugin Node launcher`);

  const skill = readFileSync(join(plugin, "skills/agent/SKILL.md"), "utf8");
  skills.set(name, skill);
  if (!/^name: agent$/m.test(skill) || /^disable-model-invocation:/m.test(skill)) failures.push(`${name} agent skill must be model-invocable and named agent`);
  if (/session_context|\/cruma:(board|memory)|skills\/(board|memory)/.test(skill)) failures.push(`${name} agent skill must not contain cloud session, board, or memory instructions`);
  if (existsSync(join(plugin, "skills/agent/scripts"))) failures.push(`${name} agent skill must not ship installer scripts`);

  const launcher = readFileSync(join(plugin, "mcp/launcher.mjs"), "utf8");
  const minimumAgentVersion = /^export const MINIMUM_AGENT_VERSION = "(\d+\.\d+\.\d+)";$/m.exec(launcher)?.[1];
  if (!minimumAgentVersion) failures.push(`${name} launcher must export its typed minimum agent version`);
  else if (!skill.includes(minimumAgentVersion)) failures.push(`${name} skill must match the typed minimum agent version ${minimumAgentVersion}`);
  else if (name === "cruma-io" && !readme.includes(`\`cruma-io\` needs agent ${minimumAgentVersion} or newer`)) failures.push(`README must state cruma-io's typed minimum agent version ${minimumAgentVersion}`);
}
const agent = skills.get("cruma-local");
if (!/^## This plugin is retired: move to `cruma-io`$/m.test(agent.split("\n## ").slice(0, 2).join("\n## "))) failures.push("cruma-local agent skill must open with its retirement section");
for (const command of ["claude plugin marketplace update cruma-plugin", "claude plugin install cruma-io@cruma-plugin", "claude plugin uninstall cruma-local@cruma-plugin", "codex plugin add cruma-io@cruma-plugin", "codex plugin remove cruma-local@cruma-plugin"]) {
  if (!agent.includes(`\`${command}\``)) failures.push(`cruma-local agent skill must give the migration command \`${command}\``);
}

const directorySkill = skills.get("cruma-io");
// The one plugin says what it runs: the local MCP server, attached to the running agent.
if (!directorySkill.includes("`cruma mcp`") || !/local MCP server/.test(directorySkill)) failures.push("cruma-io agent skill must name its local MCP server (`cruma mcp`)");
// A skill installs Cruma only with the three literal package-manager commands; any other install command, script pipe or download-and-run fails.
failures.push(...installCommandFailures("cruma-io agent skill", directorySkill));
failures.push(...installCommandFailures("cruma-local agent skill", agent));
for (const command of allowedInstallCommands) if (!directorySkill.includes(`\`${command}\``)) failures.push(`cruma-io agent skill must give the install command \`${command}\``);

for (const name of ["board", "memory"]) {
  const file = join(cloud, `skills/${name}/SKILL.md`);
  const text = readFileSync(file, "utf8");
  if (!new RegExp(`^name: ${name}$`, "m").test(text) || !/^disable-model-invocation: true$/m.test(text)) failures.push(`cruma-cloud ${name} skill must be user-invoked only`);
  if (!text.includes(`/cruma-cloud:${name}`)) failures.push(`cruma-cloud ${name} skill must name its cloud command`);
}
const cloudSkill = readFileSync(join(cloud, "skills/cloud/SKILL.md"), "utf8");
if (!/^name: cloud$/m.test(cloudSkill) || /^disable-model-invocation:/m.test(cloudSkill)) failures.push("cruma-cloud cloud skill must be model-invocable");
for (const [plugin, name] of [[directory, "agent"], [local, "agent"], [cloud, "cloud"], [cloud, "board"], [cloud, "memory"]]) {
  const text = readFileSync(join(plugin, `skills/${name}/SKILL.md`), "utf8");
  const where = `${plugin.slice(root.length + 1)} ${name} skill`;
  if (/\|\s*(ba)?sh\b/.test(text)) failures.push(`${where} pipes into a shell`);
  // Anonymous shares need no account: a share command never carries `--require-registered` by default. The
  // flag may be named on its own, as the opt-in for the user's own account tunnel.
  for (const [command] of text.matchAll(/`cruma (?:proxy http|serve)\b[^`]*`/g)) {
    if (command.includes("--require-registered")) failures.push(`${where} gives ${command} with --require-registered as a share command; anonymous is the default`);
  }
}

const hooks = json(cloud, "hooks/hooks.json").hooks;
if (Object.keys(hooks).join() !== "SessionStart") failures.push("cruma-cloud hooks must declare only SessionStart");
const hookCommands = (hooks.SessionStart ?? []).flatMap((entry) => entry.hooks);
const hook = hookCommands.length === 1 ? hookCommands[0] : undefined;
const hookFile = /^\$\{CLAUDE_PLUGIN_ROOT\}\/([^"']+)$/.exec(hook?.args?.length === 1 ? hook.args[0] : "")?.[1];
if (hook?.command !== "node") failures.push("cruma-cloud hook command must be the Node interpreter");
if (!hookFile || !existsSync(join(cloud, hookFile))) failures.push("cruma-cloud must run one in-plugin SessionStart hook");
else if (!readFileSync(join(cloud, hookFile), "utf8").includes('from "../mcp/launcher.mjs"')) failures.push("cruma-cloud hook must use its own launcher");

for (const [plugin, name] of [[directory, "cruma-io"], [local, "cruma-local"], [cloud, "cruma-cloud"], [retired, "cruma"]]) {
  for (const entry of readdirSync(plugin, { recursive: true })) {
    if (!entry.endsWith(".mjs")) continue;
    const file = join(plugin, entry);
    const source = readFileSync(file, "utf8");
    if (/process\.env\b(?!\[name\])/g.test(source)) failures.push(`${name} ${file.slice(plugin.length + 1)} reads the whole process environment`);
  }
}

for (const [plugin, name] of [[directory, "cruma-io"], [local, "cruma-local"], [cloud, "cruma-cloud"], [retired, "cruma"]]) {
  const versions = [".claude-plugin/plugin.json", "plugin.json"].map((file) => json(plugin, file).version);
  if (new Set(versions).size !== 1 || !versions[0]) failures.push(`${name} manifest versions differ or are missing`);
  // The directory's automated review blocks on its UNKNOWN_KEY finding for privacyPolicyUrl, so the
  // Claude manifests leave it out; the privacy policy URL is given in the directory submission form.
  const claudeManifest = json(plugin, ".claude-plugin/plugin.json");
  if ("privacyPolicyUrl" in claudeManifest) failures.push(`${name} Claude manifest must not declare privacyPolicyUrl (give it in the directory submission form)`);
  if (!claudeManifest.displayName) failures.push(`${name} Claude manifest must declare displayName for its directory listing`);
  const icon = join(plugin, ".claude-plugin/icon.png");
  if (!existsSync(icon) || !validIcon(icon)) failures.push(`${name} Claude plugin icon must be a square 512–2048 px PNG under 2 MB`);
  if (!existsSync(join(plugin, "LICENSE"))) failures.push(`${name} must include LICENSE`);
  if (count(plugin) >= 512) failures.push(`${name} has ${count(plugin)} files; must stay below 512`);
}

// The `mcpServers` form is the one claude.ai documents for a plugin's Connectors tab; Claude Code reads it too.
const cloudClaude = Object.keys(json(cloud, ".mcp.json").mcpServers ?? {});
const cloudCodex = Object.keys(json(cloud, "mcp.json").mcpServers);
if (cloudClaude.join() !== "cruma-cloud" || cloudCodex.join() !== "cruma-cloud") failures.push("cruma-cloud manifests must declare only `cruma-cloud`");
const marketplace = json(root, ".claude-plugin/marketplace.json");
for (const name of ["cruma", "cruma-io", "cruma-local", "cruma-cloud"]) {
  if (marketplace.plugins.find((plugin) => plugin.name === name)?.source !== `./plugins/${name}`) failures.push(`marketplace ${name} source must be ./plugins/${name}`);
}
if (!marketplace.plugins.find((plugin) => plugin.name === "cruma-io")?.relevance) failures.push("marketplace cruma-io entry must keep its relevance block");
if (marketplace.plugins.find((plugin) => plugin.name === "cruma-local")?.relevance) failures.push("marketplace cruma-local entry must not carry relevance; only cruma-io is suggested");
for (const plugin of marketplace.plugins) if ("version" in plugin) failures.push(`marketplace entry ${plugin.name} must not set version`);

// Published names are permanent migration handles. A full history is required so a shallow
// checkout can never silently bless the removal of an alias that predates its boundary.
if (git("rev-parse", "--is-shallow-repository") === "true") {
  failures.push("git history is shallow; fetch full history so published marketplace names can be checked");
} else {
  const historicalNames = new Set();
  for (const revision of git("rev-list", "--all", "--", ".claude-plugin/marketplace.json").split("\n").filter(Boolean)) {
    let historical;
    try {
      historical = JSON.parse(git("show", `${revision}:.claude-plugin/marketplace.json`));
    } catch {
      continue;
    }
    for (const plugin of historical.plugins ?? []) if (typeof plugin.name === "string") historicalNames.add(plugin.name);
  }
  const currentNames = new Set(marketplace.plugins.map((plugin) => plugin.name));
  for (const name of [...historicalNames].sort()) {
    if (!currentNames.has(name)) failures.push(`marketplace is missing previously published plugin name ${name}`);
  }
}

const retiredAliases = [
  ["cruma", retired, "claude plugin uninstall cruma@cruma-plugin", "codex plugin remove cruma@cruma-plugin"],
  ["cruma-local", local, "claude plugin uninstall cruma-local@cruma-plugin", "codex plugin remove cruma-local@cruma-plugin"],
];
for (const [name, plugin, claudeUninstall, codexRemove] of retiredAliases) {
  const skill = readFileSync(join(plugin, "skills/agent/SKILL.md"), "utf8");
  const description = marketplace.plugins.find((entry) => entry.name === name)?.description ?? "";
  for (const command of ["claude plugin marketplace update cruma-plugin", "claude plugin install cruma-io@cruma-plugin", claudeUninstall]) {
    if (!skill.includes(`\`${command}\``)) failures.push(`${name} retirement skill must give the migration command \`${command}\``);
    if (!description.includes(`\`${command}\``)) failures.push(`marketplace ${name} retirement description must give the migration command \`${command}\``);
  }
  for (const command of ["codex plugin add cruma-io@cruma-plugin", codexRemove]) {
    if (!skill.includes(`\`${command}\``)) failures.push(`${name} retirement skill must give the migration command \`${command}\``);
  }
  if (marketplace.plugins.find((entry) => entry.name === name)?.relevance) failures.push(`marketplace ${name} entry must not carry relevance; retired aliases are not suggested`);
}
if (existsSync(join(retired, ".mcp.json")) || existsSync(join(retired, "mcp.json"))) failures.push("retired cruma plugin must not ship an MCP server");

if (failures.length) { console.error(failures.map((failure) => `check-plugin: ${failure}`).join("\n")); process.exit(1); }
console.log(`check-plugin: ok (cruma-io ${count(directory)} files; cruma-local ${count(local)} files; cruma-cloud ${count(cloud)} files; cruma ${count(retired)} files)`);
