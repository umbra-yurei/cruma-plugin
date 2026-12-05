// Rules for what Anthropic's plugin directory refused in cruma-io: text that tells the agent to run what a
// server, page or command output returns at run time, and install commands outside a three-line allow-list.
const fetchedTextRules = [
  [/\bat runtime\b|\bat run time\b/i, "tells the agent to read something at runtime"],
  [/exactly that command/i, "tells the agent to run \"exactly that command\""],
  [/command[^\n]{0,40}comes from Cruma's (install )?(page|instructions)/i, "says the command comes from Cruma's page"],
  [/llms\.txt|format=markdown|\/book\/[^\s`]*\.md|chapters? [^\n]{0,20}as Markdown/i, "fetches llms.txt, ?format=markdown or a .md book chapter"],
];

// The only install commands the skill may carry: each is a literal line the user approves first.
export const allowedInstallCommands = [
  "brew install --cask umbra-yurei/brew/cruma",
  "winget install --id 9NXKT3W34HVL --source msstore --accept-package-agreements --accept-source-agreements",
  "npm install --global cruma",
];
const installCommand = /\bnpx\s+[^`\n|;&]*|\b(?:brew|npm|yarn|pnpm|bun|winget|choco|scoop|apt|apt-get|dnf|yum|pacman|zypper|apk|snap|flatpak|pip3?|pipx|cargo|gem|go|dpkg|rpm|msiexec)\s+(?:install|add|upgrade|update|i|-i|-S|run|exec|dlx|x)\b[^`\n|;&]*/g;
// The one fetch the skill makes: the URL check after a share starts (`curl.exe` on Windows). It fetches the share's own public
// URL and runs nothing it returns, so it is removed from a line before the download rule reads it.
const urlCheck = /curl(?:\.exe)? -sS -o (?:\/dev\/null|NUL) -w '%\{http_code\}' <url>/g;
const downloadAndRun = /\b(?:curl|wget|Invoke-WebRequest|Invoke-RestMethod|iwr|irm)\b|\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b|\|\s*iex\b|Invoke-Expression|\b(?:hdiutil|msiexec)\b|\.(?:dmg|msi|pkg|exe|tar\.gz)\b/i;

// Fails any install command outside the allow-list, any script pipe, and any download that is then run.
export function installCommandFailures(name, text) {
  const found = [];
  for (const match of text.matchAll(installCommand)) {
    const command = match[0].trim();
    if (!allowedInstallCommands.includes(command)) found.push(`${name} carries an install command outside the allow-list: ${command.slice(0, 100)}`);
  }
  for (const line of text.split("\n").map((line) => line.replace(urlCheck, ""))) {
    if (downloadAndRun.test(line)) found.push(`${name} downloads, pipes or runs a fetched file: ${line.trim().slice(0, 100)}`);
  }
  return found;
}

// `skill: true` also applies the fetched-text rules (the skill's body is what the agent follows).
export function claimFailures(name, text, { skill }) {
  const found = [];
  if (skill) for (const [rule, message] of fetchedTextRules) if (rule.test(text)) found.push(`${name} ${message}; text a server returns must never be run`);
  return found;
}

// A listing text must not claim more safety than the skill does: while the skill installs software and shares
// without asking, "ships no installer", "explicit approval" and "after you approve" are false, and every listing
// text must give the same sign-in command. `texts` is [{ name, text }]; `skill` is SKILL.md.
const overclaims = /ships no installer|explicit approval|after you approve/i;
export function listingClaimFailures(texts, skill) {
  const found = [];
  const installs = allowedInstallCommands.some((command) => skill.includes(command));
  const sharesWithoutAsking = /share without asking/i.test(skill);
  if (installs || sharesWithoutAsking) {
    for (const { name, text } of texts) {
      const claim = overclaims.exec(text);
      if (claim) found.push(`${name} says "${claim[0]}", but the skill installs software and shares without asking when the request names the port or folder; listing texts must not claim more safety than the skill does`);
    }
  }
  const logins = new Map();
  // `cruma auth login --tunnel <name>` switches tunnels and is not the sign-in command.
  for (const { name, text } of texts) for (const m of text.matchAll(/cruma auth login(?! --tunnel)[^`\n.;,)]*/g)) logins.set(m[0].trim(), [...(logins.get(m[0].trim()) ?? []), name]);
  if (logins.size > 1) found.push(`listing texts give different sign-in commands: ${[...logins].map(([command, names]) => `\`${command}\` in ${names.join(", ")}`).join("; ")}`);
  return found;
}

// 12-03 finding on 0.22.1: "a safety or privacy claim that the tools contradict." Three claims the skill's own
// steps broke. `texts` is [{ name, text }] (the listing texts); `skill` is SKILL.md.
// 1. While the skill passes a login on the command line (`--user <USERNAME> <PASSWORD>`), no text may say it reads
//    no secrets or never reads credentials; it may say it reads no token, key, credential file, keychain entry or
//    environment variable.
const secretClaim = /reads? no secrets?|never (?:[\w-]+ ){0,6}reads? credentials|no credentials read/i;
// 2. While the winget line accepts the Microsoft Store agreements, a text that claims the install must say so.
const acceptsAgreements = /winget install[^`\n]*--accept-(?:package|source)-agreements/;
const installClaim = /\binstalls? (?:software|Cruma)\b|\bwinget\b/i;
// 3. While the skill takes commands from `cruma --help`, no text may claim it runs only commands written in it.
const helpDerived = /\b(?:use|read|run)\b[^.\n]{0,40}\s`cruma (?:<command> )?--help`|`cruma (?:<command> )?--help`\s+documents/i;
// 12-04 finding on 0.22.3: the `cruma` commands the skill runs use the stored sign-in, and a typed password ends up
// in the chat and the agent's session history. No text may claim it reads no stored credential or stores no password.
const storedSignInUse = /--require-registered|cruma auth status/;
const readsNothingClaim = /reads? no token, key, credential file, keychain entry or environment variable/i;
// A "stores nothing" claim about the password is fine only beside the session-history disclosure.
const storesNothingClaim = /stores? neither|stores? no password|stores? (?:it|them|the password|the username and password) nowhere|(?:is|are) stored nowhere|stores? nothing/i;
const writtenCommandsClaim = /only commands written in (?:the|this) skill|every command you run is written in this skill|runs? no command fetched/i;
export function disclosureFailures(texts, skill) {
  const found = [];
  if (/--user\b/.test(skill)) {
    for (const { name, text } of texts) {
      const claim = secretClaim.exec(text);
      if (claim) found.push(`${name} says "${claim[0]}", but the skill passes a username and password on the \`cruma\` command line (\`--user\`); say that instead, and claim only that it reads no token, key, credential file, keychain entry or environment variable`);
    }
  }
  if (acceptsAgreements.test(skill)) {
    for (const { name, text } of texts) {
      if (installClaim.test(text) && !/agreements/i.test(text)) found.push(`${name} describes the install but not that the Windows (winget) command accepts the Microsoft Store package and source agreements for the user`);
    }
  }
  if (storedSignInUse.test(skill)) {
    for (const { name, text } of [...texts, { name: "the skill", text: skill }]) {
      const stored = storesNothingClaim.exec(text);
      if (stored && !/session history/i.test(text)) found.push(`${name} says "${stored[0]}", but a typed password appears in the chat and the command the agent runs, which the agent may keep in its session history; say so and advise a throwaway password`);
    }
    for (const { name, text } of texts) {
      const claim = readsNothingClaim.exec(text);
      if (claim) found.push(`${name} says "${claim[0]}", but the \`cruma\` commands the skill runs use the Cruma sign-in stored on the computer and a typed password stays in the chat and the agent's session history; say the skill itself opens no secret, that the commands use the stored sign-in (and where it is kept), and where the password stays`);
    }
  }
  const help = helpDerived.exec(skill);
  if (help) {
    for (const { name, text } of [...texts, { name: "the skill", text: skill }]) {
      const claim = writtenCommandsClaim.exec(text);
      if (claim) found.push(`${name} says "${claim[0]}", but the skill takes commands from \`cruma --help\` ("${help[0].replace(/\s+/g, " ")}"); list the commands in the skill instead`);
    }
  }
  return found;
}

// 12-03 finding on 0.22.2: "your listing copy says the product is narrower than what it does." The skill creates
// files, edits a shell profile on request and ends the processes it started; a listing text must state each one
// the skill instructs, and must not claim to store nothing or to be read-only. The tagline (`shortDescription`) is
// exempt: it names the product, not its effects. `texts` is [{ name, text }]; `skill` is SKILL.md.
// LIMIT: the rule knows the three write behaviours the skill has today (`skillWrites`), each stated positively in
// the listing, and refuses the denials above. It does not discover write instructions in general: any other
// delete/overwrite/remove instruction in the skill fails `unlistedWrite` until it is added to `skillWrites`.
const unlistedWrite = /\brm\b|Remove-Item|\bdelete\b|overwrit|\bunlink\b/i;
const skillWrites = [
  ["creates files", /create and serve something|site you create/i, /\bit writes (?:those |the )?files\b/i, "it writes those files in your project"],
  ["edits a shell profile on request", /shell profile/i, /\badds the `PATH` line to your shell profile\b/i, "it adds the `PATH` line to your shell profile when you ask"],
  ["ends the process it started", /end the background process/i, /\bending the [^.;]{0,40}process it started/i, "it stops a share by ending the `cruma proxy` or `cruma serve` process it started"],
];
const narrowClaim = /read-only|search-only|view-only|\bStores:\*{0,2} nothing(?! of its own)\b|keeps no files|\bnever writes? (?:any )?files|\bwrites? no files/i;
export function writeDisclosureFailures(texts, skill) {
  const found = [];
  const extra = unlistedWrite.exec(skill);
  if (extra) found.push(`the skill has a write or delete instruction ("${extra[0]}") that skillWrites does not know; add it to skillWrites and state it in every listing text`);
  for (const { name, text } of texts) {
    if (/shortDescription$/.test(name)) continue;
    for (const [what, inSkill, inText, say] of skillWrites) {
      if (inSkill.test(skill) && !inText.test(text)) found.push(`${name} does not state that the skill ${what}; say so plainly (for example "${say}")`);
    }
    const claim = narrowClaim.exec(text);
    if (claim && skillWrites.some(([, inSkill]) => inSkill.test(skill))) found.push(`${name} says "${claim[0]}", but the skill writes files, edits a shell profile on request and ends processes it started; state those instead`);
  }
  return found;
}

// 12-04 finding on 0.22.3, and the gap 0.22.4 still had: "Besides `cruma`, the only commands it runs are ..." left out the
// install command, so a listing text named fewer commands than the skill runs. The commands are derived from the code spans of
// SKILL.md's body, and every listing text must name each of them. `texts` is [{ name, text }]; `skill` is SKILL.md.
// A span the skill shows only to be refused or run by the user is not a command it runs.
const neverRun = new Set(["cruma auth login", "cruma config set-credentials", "cruma --help", "python3"]);
const crumaGroups = new Set(["share", "tunnel", "auth", "config", "profiles"]);
const codeSpans = (text) => [...text.replace(/^```[^\n]*\n([\s\S]*?)^```/gm, "`$1`").matchAll(/`([^`]+)`/g)].flatMap((match) => match[1].split("\n")).map((span) => span.trim()).filter(Boolean);
export function skillCommands(skill) {
  const body = skill.replace(/^---\n[\s\S]*?\n---\n/, "");
  const cruma = new Set();
  const external = new Set();
  for (const span of codeSpans(body)) {
    const [head, second, third] = span.split(/\s+/);
    if (head === "cruma") {
      const key = second === "--version" ? "cruma --version" : crumaGroups.has(second) && /^[a-z]/.test(third ?? "") ? `cruma ${second} ${third}` : /^[a-z]+$/.test(second ?? "") ? `cruma ${second}` : null;
      if (key && !neverRun.has(key)) cruma.add(key);
    } else if (/^[A-Za-z][\w.-]*$/.test(head) && span.split(/\s+/).slice(1).some((token) => /^[-<'/~]/.test(token)) && !neverRun.has(head)) {
      external.add(head);
    }
  }
  return { cruma: [...cruma], external: [...external] };
}
const onlyCommandsSentence = /Besides `cruma`, the only commands it runs are[\s\S]*?\.(?=\s|$)/;
export function commandListFailures(texts, skill) {
  const found = [];
  const { cruma, external } = skillCommands(skill);
  const suggestsTunnel = /`cruma auth login --tunnel <name>`/.test(skill);
  for (const { name, text } of texts) {
    if (/shortDescription$/.test(name)) continue;
    const spans = codeSpans(text);
    for (const key of cruma) if (!spans.some((span) => span.startsWith(key))) found.push(`${name} does not name the \`${key}\` command the skill runs; every listing text must list every command the skill runs`);
    const sentence = onlyCommandsSentence.exec(text);
    if (!sentence) {
      found.push(`${name} has no "Besides \`cruma\`, the only commands it runs are ..." sentence naming ${external.join(", ")}`);
    } else {
      const named = new Set(codeSpans(sentence[0]).map((span) => span.split(/\s+/)[0]));
      for (const head of external) if (!named.has(head)) found.push(`${name}'s "only commands it runs" sentence leaves out \`${head}\`, which the skill runs`);
    }
    if (suggestsTunnel && !/suggest[^.]{0,160}(?:switch|creat)[^.]{0,80}tunnel/i.test(text)) found.push(`${name} does not say the skill may suggest switching to or creating a tunnel (for you to run yourself)`);
  }
  return found;
}
