// The only install commands a skill may carry: each is a literal line the user approves first.
export const allowedInstallCommands = [
  "brew install --cask umbra-yurei/brew/cruma",
  "winget install --id 9NXKT3W34HVL --source msstore --accept-package-agreements --accept-source-agreements",
  "npm install --global cruma",
];
const installCommand = /\bnpx\s+[^`\n|;&]*|\b(?:brew|npm|yarn|pnpm|bun|winget|choco|scoop|apt|apt-get|dnf|yum|pacman|zypper|apk|snap|flatpak|pip3?|pipx|cargo|gem|go|dpkg|rpm|msiexec)\s+(?:install|add|upgrade|update|i|-i|-S|run|exec|dlx|x)\b[^`\n|;&]*/g;
// The one fetch a skill makes: the URL check after a share starts (`curl.exe` on Windows). It fetches the share's own public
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
