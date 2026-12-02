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
const downloadAndRun = /\b(?:curl|wget|Invoke-WebRequest|Invoke-RestMethod|iwr|irm)\b|\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b|\|\s*iex\b|Invoke-Expression|\b(?:hdiutil|msiexec)\b|\.(?:dmg|msi|pkg|exe|tar\.gz)\b/i;

// Fails any install command outside the allow-list, any script pipe, and any download that is then run.
export function installCommandFailures(name, text) {
  const found = [];
  for (const match of text.matchAll(installCommand)) {
    const command = match[0].trim();
    if (!allowedInstallCommands.includes(command)) found.push(`${name} carries an install command outside the allow-list: ${command.slice(0, 100)}`);
  }
  for (const line of text.split("\n")) {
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
  for (const { name, text } of texts) for (const m of text.matchAll(/cruma auth login[^`\n.;,)]*/g)) logins.set(m[0].trim(), [...(logins.get(m[0].trim()) ?? []), name]);
  if (logins.size > 1) found.push(`listing texts give different sign-in commands: ${[...logins].map(([command, names]) => `\`${command}\` in ${names.join(", ")}`).join("; ")}`);
  return found;
}
