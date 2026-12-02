# Cruma.io plugin (skill only)

Lets a coding agent put a local dev server port or a folder on a **public**
HTTPS URL from your signed-in Cruma account. It works through the `cruma`
command line only: it ships no MCP server and no script, and it connects no MCP server, runs no command fetched from a page or server, and reads no secrets. It installs software: when `cruma` is missing it shows one fixed command (a Homebrew cask, winget from the Microsoft Store, or a global npm install) and runs it only after you say yes, never with sudo.

## What it does

- Makes things public: it puts a local port or a folder on a public internet
  HTTPS URL, reachable by anyone with the URL.
- Names exactly which port or folder becomes reachable. A request that names
  it counts as the go-ahead, with no separate confirmation; when the request is
  unclear, the skill asks first and waits for your answer before sharing.
- The share has no login unless you ask for one. It offers a username/password
  login (`--user`) for content that looks private.
- Uses your signed-in Cruma account. You sign in yourself with
  `cruma auth login --yes`; the skill never runs sign-in for you or reads
  credentials.

## What you need

- The `cruma` agent, version 1.0.24 or newer. When it is missing, the skill
  shows the one install command that fits your system and runs it only after
  you say yes (see "Installing Cruma" below); otherwise it points you to
  https://cruma.io/#downloads and carries on once `cruma --version` works.
- A signed-in Cruma account, or a signed-in Cruma desktop app running. You sign
  in yourself, with `cruma auth login --yes` (it works without a terminal, for
  example after `!` in Claude Code) or in the desktop app. The skill never
  signs in for you, never creates a tunnel (a share is one more site on your
  existing tunnel) and never publishes from an anonymous tunnel.
- An AI agent with a shell on your own computer (for example Claude Code,
  Codex or Cursor). It does not work in claude.ai chat's sandbox; there it says
  so.

## What it runs

Only on your computer. The "Changes something" column says which commands do:

| Command | When | Changes something |
| --- | --- | --- |
| `cruma --version --json` | before anything else | no |
| `cruma auth status` | before the first share | no |
| `cruma --help` | before a share, to use only the commands it documents | no |
| `cruma <command> --help` | when you ask for something beyond one share | no |
| `ls -d /Applications/Cruma.app ~/Applications/Cruma.app` | macOS, when `cruma` is not on `PATH` | no |
| `/Applications/Cruma.app/Contents/MacOS/cruma` (full path, in place of `cruma`) | macOS, when only the desktop app has it | as the commands above and below |
| `uname -m` | macOS, to check for Apple Silicon | no |
| `Get-AppxPackage -Name 'Umbra-Yurei.Cruma'` | Windows, when `cruma` is not found | no |
| `brew install --cask umbra-yurei/brew/cruma` | macOS on Apple Silicon, only after your yes | installs the Cruma desktop app and `cruma` |
| `winget install --id 9NXKT3W34HVL --source msstore --accept-package-agreements --accept-source-agreements` | Windows, only after your yes | installs Cruma from the Microsoft Store |
| `npm install --global cruma` | Linux or anywhere with Node.js, only after your yes | installs the `cruma` command |
| `open -a Cruma` | only if you ask for the desktop window | opens the app |
| `cruma proxy http <port> --require-registered --json` | after your yes | publishes the port on a public URL |
| `cruma serve <folder> --require-registered --json` | after your yes | publishes the folder on a public URL |

Share commands may add `--user <USERNAME> <PASSWORD>` with the login you gave
in chat. The skill never runs sign-in for you, creates no tunnel, sets no tunnel credentials
and reads no token, key, credential file, keychain entry or environment
variable.

## Installing Cruma

Exactly three install commands are written in the skill, one per platform, and
the skill runs one only after you say yes to it. Each is a package manager that
verifies what it installs: Homebrew checks the cask checksum, winget installs
from the Microsoft Store, npm checks the registry's integrity hashes. Intel
Macs have no build, and when `brew` or `npm` is missing the skill does not
install them: it points to https://cruma.io/#downloads. If you decline or the
command fails, it does the same. The skill never downloads and runs an
installer, never pipes into a shell and never runs an install step that a page
or server returned.

## What it fetches

Nothing. It runs only commands written in the skill, and never text that a
server, web page or command output returns.

## What it sends and stores

- **Sends:** `cruma` connects to Cruma's tunnel service and relays the traffic
  of the port or folder you named to its public URL. The tunnel registration
  carries how the agent was launched, the build flavour, the version, the
  operating system and the CPU architecture, plus a random install ID unless
  telemetry is off (`CRUMA_NO_TELEMETRY=1`); no user content and no machine
  hostname. Request logs stay on your computer.
- **Stores:** nothing. The plugin keeps no files or state. `cruma` keeps its own
  identity and certificates in its cache directory.

## How a share ends

The URL works while the background `cruma proxy` or `cruma serve` process the
agent started keeps running. Ending that process takes the URL down. There is
no list or stop command; the agent keeps its own list of what it started in the
session.

## What it does not do

- No MCP server and no step that adds one (`cruma-local` bundles it).
- No install without your yes, and none except the three commands above.
- No anonymous tunnel: a signed-out agent gets asked to sign in, and nothing
  starts.
- No credentials read from your machine.

## Links

- Privacy policy: https://cruma.io/privacy
- Support and issues: https://github.com/umbra-yurei/cruma-plugin
