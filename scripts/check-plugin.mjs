import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { allowedInstallCommands, claimFailures, disclosureFailures, installCommandFailures, listingClaimFailures, writeDisclosureFailures } from "./directory-rules.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const directory = join(root, "plugins/cruma-io");
const local = join(root, "plugins/cruma-local");
const cloud = join(root, "plugins/cruma-cloud");
const failures = [];

function json(directory, file) { return JSON.parse(readFileSync(join(directory, file), "utf8")); }
function count(directory) { return readdirSync(directory, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).length; }
function validIcon(file) {
  const contents = readFileSync(file);
  if (contents.length < 24 || contents.subarray(1, 4).toString() !== "PNG") return false;
  const width = contents.readUInt32BE(16);
  const height = contents.readUInt32BE(20);
  return width === height && width >= 512 && width <= 2048 && statSync(file).size < 2_000_000;
}

const localClaude = json(local, ".mcp.json");
const localCodex = json(local, "mcp.json").mcpServers;
if (Object.keys(localClaude).join() !== "cruma" || Object.keys(localCodex).join() !== "cruma") failures.push("cruma-local manifests must declare only `cruma`");
if (localClaude.cruma?.args?.length !== 1 || localCodex.cruma?.args?.length !== 1) failures.push("cruma-local manifests must pass only the launcher file; the launcher owns origin arguments");
const claudeLauncher = localClaude.cruma?.args?.[0]?.replace("${CLAUDE_PLUGIN_ROOT}/", "");
const codexLauncher = localCodex.cruma?.args?.[0]?.replace("${PLUGIN_ROOT}/", "");
if (localClaude.cruma?.command !== "node" || claudeLauncher !== codexLauncher || !existsSync(join(local, claudeLauncher ?? ""))) failures.push("cruma-local manifests must run the same in-plugin Node launcher");

const agent = readFileSync(join(local, "skills/agent/SKILL.md"), "utf8");
if (!/^name: agent$/m.test(agent) || /^disable-model-invocation:/m.test(agent)) failures.push("cruma-local agent skill must be model-invocable and named agent");
if (/session_context|\/cruma:(board|memory)|skills\/(board|memory)/.test(agent)) failures.push("cruma-local agent skill must not contain cloud session, board, or memory instructions");
const launcher = readFileSync(join(local, "mcp/launcher.mjs"), "utf8");
const minimumAgentVersion = /^export const MINIMUM_AGENT_VERSION = "(\d+\.\d+\.\d+)";$/m.exec(launcher)?.[1];
if (!minimumAgentVersion) failures.push("cruma-local launcher must export its typed minimum agent version");
else {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const minimumVersionConsumers = [
    ["cruma-local skill", agent],
    ["README", readme],
    ["outdated-agent grader", readFileSync(join(root, "evals/outdated-agent-upgrade-first/graders/upgrade-first.md"), "utf8")],
  ];
  for (const [name, contents] of minimumVersionConsumers) {
    if (!contents.includes(minimumAgentVersion)) failures.push(`${name} must match the typed minimum agent version ${minimumAgentVersion}`);
  }
  if (!readme.includes(`\`cruma-local\` skill, which needs agent ${minimumAgentVersion} or newer`)) failures.push("README must distinguish cruma-local's typed minimum from the skill-only cruma minimum");
}

// The directory-bound plugin is a skill and nothing else: no MCP server, hook, launcher or script.
for (const entry of readdirSync(directory, { recursive: true })) {
  if (/(^|[/\\])(\.?mcp\.json|mcp|hooks|scripts|bin)([/\\]|$)/.test(entry) || entry.endsWith(".mjs") || entry.endsWith(".sh")) failures.push(`cruma ships only a skill; remove ${entry}`);
}
// Anthropic's directory refuses any other file type from an organization that is not verified.
const directoryFileTypes = /\.(md|txt|json|ya?ml|png|jpe?g|gif|webp|ico)$/i;
for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
  if (entry.isFile() && !directoryFileTypes.test(entry.name) && !["LICENSE", "README", ".gitignore"].includes(entry.name)) failures.push(`cruma ships a file type the directory refuses: ${join(entry.parentPath, entry.name).slice(directory.length + 1)}`);
}
const directorySkill = readFileSync(join(directory, "skills/agent/SKILL.md"), "utf8");
if (!/^name: agent$/m.test(directorySkill) || /^disable-model-invocation:/m.test(directorySkill)) failures.push("cruma agent skill must be model-invocable and named agent");
if (readdirSync(join(directory, "skills")).join() !== "agent") failures.push("cruma must ship only the agent skill");
// Anthropic's directory refuses a plugin whose text tells Claude or the user to add an MCP server it does not
// declare (only a verified organization's plugin may carry a local server): cruma-io is command-line only.
if (/mcp (add|list)/.test(directorySkill)) failures.push("cruma agent skill must not tell anyone to add or list an MCP server (`mcp add`, `mcp list`); the bundled `cruma mcp` server is cruma-local's");
// The directory also refuses publishing without a signed-in account behind it: every share command line refuses
// an anonymous tunnel, and the skill checks the sign-in first.
// A share command line is any inline code span or code-block line that runs `cruma proxy <kind> <target>` or
// `cruma serve <folder>` (by name or full path); a bare mention such as "the `cruma proxy` process" is not one.
const fencedLines = [...directorySkill.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].flatMap((match) => match[1].split("\n"));
const codeLines = [...directorySkill.replace(/^```[\s\S]*?^```/gm, "").matchAll(/`([^`\n]+)`/g)].map((match) => match[1]).concat(fencedLines);
const shareCommands = codeLines.filter((line) => /cruma (proxy \w+|serve) \S/.test(line));
for (const command of shareCommands) {
  if (!command.includes("--require-registered")) failures.push(`cruma agent skill share command \`${command.trim()}\` must carry --require-registered`);
}
if (!shareCommands.some((line) => line.includes("cruma proxy http <port> --require-registered --json")) || !shareCommands.some((line) => line.includes("cruma serve <folder> --require-registered --json"))) failures.push("cruma agent skill must give `cruma proxy http <port> --require-registered --json` and `cruma serve <folder> --require-registered --json`");
if (!/^## 3\. Sharing needs a signed-in Cruma account/m.test(directorySkill) || !directorySkill.includes("`cruma auth status`") || !directorySkill.includes("`cruma auth login`")) failures.push("cruma agent skill must check `cruma auth status` and send a signed-out user to `cruma auth login` in a `## 3. Sharing needs a signed-in Cruma account` section");
const directoryReadme = readFileSync(join(directory, "README.md"), "utf8");
for (const required of ["--require-registered", "cruma auth status", "https://cruma.io/privacy"]) {
  if (!directoryReadme.includes(required)) failures.push(`plugins/cruma-io/README.md must exist and name ${required}`);
}
if (/anonymous tunnels? (need|needs) no|time-limited|sign in later/i.test(directorySkill)) failures.push("cruma agent skill must not offer anonymous or time-limited tunnels");
if (/ditto |codesign|spctl/.test(directorySkill)) failures.push("cruma agent skill must not carry a download-and-install procedure");
// The skill installs Cruma only with the three literal package-manager commands, each after an explicit yes; any other install command, script pipe or download-and-run fails.
failures.push(...installCommandFailures("cruma agent skill", directorySkill));
for (const command of allowedInstallCommands) if (!directorySkill.includes(`\`${command}\``)) failures.push(`cruma agent skill must give the install command \`${command}\``);
if (/--create-tunnel|tunnel create/.test(directorySkill)) failures.push("cruma agent skill must carry no tunnel-creating command");
if (!/Shall I run this to install Cruma\?/.test(directorySkill) || !/Intel Mac/.test(directorySkill)) failures.push("cruma agent skill must ask before running an install command and say Intel Macs have no build");
if (/session_context|\/cruma:(board|memory)|skills\/(board|memory)/.test(directorySkill)) failures.push("cruma agent skill must not contain cloud session, board, or memory instructions");
// The directory refuses text that tells the agent to run what a server returns at run time.
failures.push(...claimFailures("cruma agent skill", directorySkill, { skill: true }));
failures.push(...claimFailures("plugins/cruma-io/README.md", directoryReadme, { skill: false }));
for (const file of [".claude-plugin/plugin.json", "plugin.json"]) failures.push(...claimFailures(`cruma ${file} description`, json(directory, file).description ?? "", { skill: false }));
failures.push(...claimFailures("cruma agent skill description", /^description: (.*)$/m.exec(directorySkill)?.[1] ?? "", { skill: false }));
{
  const marketplaceEntry = json(root, ".claude-plugin/marketplace.json").plugins.find((plugin) => plugin.name === "cruma-io");
  const manifest = json(directory, "plugin.json");
  const openai = manifest.extensions?.["com.openai"]?.interface ?? {};
  const listingTexts = [
    { name: "cruma-io .claude-plugin/plugin.json description", text: json(directory, ".claude-plugin/plugin.json").description ?? "" },
    { name: "cruma-io plugin.json description", text: manifest.description ?? "" },
    { name: "cruma-io plugin.json shortDescription", text: openai.shortDescription ?? "" },
    { name: "cruma-io plugin.json longDescription", text: openai.longDescription ?? "" },
    { name: "marketplace cruma-io description", text: marketplaceEntry?.description ?? "" },
    { name: "cruma agent skill description", text: /^description: (.*)$/m.exec(directorySkill)?.[1] ?? "" },
    { name: "plugins/cruma-io/README.md", text: directoryReadme },
  ];
  failures.push(...listingClaimFailures(listingTexts, directorySkill));
  failures.push(...writeDisclosureFailures([...listingTexts, { name: "README.md cruma-io section", text: (() => { const r = readFileSync(join(root, "README.md"), "utf8"); const s = r.indexOf("## The `cruma-io` plugin"); return r.slice(s, r.indexOf("### Submitting the `cruma-io` plugin", s)); })() }], directorySkill));
  // The root README's description of cruma-io is part of the listing too: its section up to the submission notes,
  // which quote refused claims on purpose.
  const rootReadme = readFileSync(join(root, "README.md"), "utf8");
  const sectionStart = rootReadme.indexOf("## The `cruma-io` plugin");
  const sectionEnd = rootReadme.indexOf("### Submitting the `cruma-io` plugin", sectionStart);
  const rootSection = sectionStart < 0 || sectionEnd < 0 ? "" : rootReadme.slice(sectionStart, sectionEnd);
  if (!rootSection) failures.push("README.md must keep its `## The `cruma-io` plugin` section followed by `### Submitting the `cruma-io` plugin`");
  failures.push(...disclosureFailures([...listingTexts, { name: "README.md cruma-io section", text: rootSection }], directorySkill));
}
const directoryDescription = /^description: (.*)$/m.exec(directorySkill)?.[1] ?? "";
if (!directoryDescription.includes("an agent with a shell on the user's own computer") || !/^## 0\. Where this works/m.test(directorySkill)) failures.push("cruma agent skill must say in its description that sharing needs an agent with a shell on the user's own computer and must check that in a `## 0. Where this works` section");
if (/CLAUDECODE|printenv|\$env:/.test(directorySkill)) failures.push("cruma agent skill must not read environment variables (no `CLAUDECODE`, `printenv` or `$env:`)");
for (const file of [".claude-plugin/plugin.json", "plugin.json"]) {
  const manifest = json(directory, file);
  if (!/Claude Code|coding agent/.test(manifest.description ?? "") || !/claude\.ai chat/.test(manifest.description ?? "")) failures.push(`cruma ${file} description must say it needs a coding agent on your own computer and not claude.ai chat`);
  if (file === "plugin.json" && (/Codex or|or Codex/.test(manifest.description) || !manifest.description.includes("cruma-local"))) failures.push("cruma plugin.json (Codex) description must name cruma-local for Codex");
  for (const key of ["hooks", "mcpServers", "modules", "bin"]) if (key in manifest) failures.push(`cruma ${file} must not declare ${key}`);
}

for (const name of ["board", "memory"]) {
  const file = join(cloud, `skills/${name}/SKILL.md`);
  const text = readFileSync(file, "utf8");
  if (!new RegExp(`^name: ${name}$`, "m").test(text) || !/^disable-model-invocation: true$/m.test(text)) failures.push(`cruma-cloud ${name} skill must be user-invoked only`);
  if (!text.includes(`/cruma-cloud:${name}`)) failures.push(`cruma-cloud ${name} skill must name its cloud command`);
}
const cloudSkill = readFileSync(join(cloud, "skills/cloud/SKILL.md"), "utf8");
if (!/^name: cloud$/m.test(cloudSkill) || /^disable-model-invocation:/m.test(cloudSkill)) failures.push("cruma-cloud cloud skill must be model-invocable");
for (const [plugin, name] of [[directory, "agent"], [local, "agent"], [cloud, "cloud"], [cloud, "board"], [cloud, "memory"]]) {
  if (/\|\s*(ba)?sh\b/.test(readFileSync(join(plugin, `skills/${name}/SKILL.md`), "utf8"))) failures.push(`${plugin.slice(root.length + 1)} ${name} skill pipes into a shell`);
}
if (existsSync(join(local, "skills/agent/scripts"))) failures.push("cruma-local agent skill must not ship installer scripts");

const hooks = json(cloud, "hooks/hooks.json").hooks;
if (Object.keys(hooks).join() !== "SessionStart") failures.push("cruma-cloud hooks must declare only SessionStart");
const hookCommands = (hooks.SessionStart ?? []).flatMap((entry) => entry.hooks);
const hook = hookCommands.length === 1 ? hookCommands[0] : undefined;
const hookFile = /^\$\{CLAUDE_PLUGIN_ROOT\}\/([^"']+)$/.exec(hook?.args?.length === 1 ? hook.args[0] : "")?.[1];
if (hook?.command !== "node") failures.push("cruma-cloud hook command must be the Node interpreter");
if (!hookFile || !existsSync(join(cloud, hookFile))) failures.push("cruma-cloud must run one in-plugin SessionStart hook");
else if (!readFileSync(join(cloud, hookFile), "utf8").includes('from "../mcp/launcher.mjs"')) failures.push("cruma-cloud hook must use its own launcher");

for (const [plugin, name] of [[local, "cruma-local"], [cloud, "cruma-cloud"]]) {
  for (const entry of readdirSync(plugin, { recursive: true })) {
    if (!entry.endsWith(".mjs")) continue;
    const file = join(plugin, entry);
    const source = readFileSync(file, "utf8");
    if (/process\.env\b(?!\[name\])/g.test(source)) failures.push(`${name} ${file.slice(plugin.length + 1)} reads the whole process environment`);
  }
}

for (const [plugin, name] of [[directory, "cruma-io"], [local, "cruma-local"], [cloud, "cruma-cloud"]]) {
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
for (const name of ["cruma-io", "cruma-local", "cruma-cloud"]) {
  if (marketplace.plugins.find((plugin) => plugin.name === name)?.source !== `./plugins/${name}`) failures.push(`marketplace ${name} source must be ./plugins/${name}`);
}
if (!/coding agent with a shell on your own computer/.test(marketplace.plugins.find((plugin) => plugin.name === "cruma-io")?.description ?? "")) failures.push("marketplace cruma-io entry description must say it needs a coding agent with a shell on your own computer");
if (!marketplace.plugins.find((plugin) => plugin.name === "cruma-io")?.relevance) failures.push("marketplace cruma-io entry must keep its relevance block");
if (marketplace.plugins.find((plugin) => plugin.name === "cruma-local")?.relevance) failures.push("marketplace cruma-local entry must not carry relevance; only cruma-io is suggested");
for (const plugin of marketplace.plugins) if ("version" in plugin) failures.push(`marketplace entry ${plugin.name} must not set version`);

if (failures.length) { console.error(failures.map((failure) => `check-plugin: ${failure}`).join("\n")); process.exit(1); }
console.log(`check-plugin: ok (cruma-io ${count(directory)} files; cruma-local ${count(local)} files; cruma-cloud ${count(cloud)} files)`);
