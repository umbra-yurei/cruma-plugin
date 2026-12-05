# Cruma.io plugin (skill only)

Lets a coding agent put a local dev server port or a folder on a **public**
HTTPS URL from your signed-in Cruma account. It works through the `cruma`
command line only: it ships no MCP server and no script, connects no MCP server and runs only commands written in the skill (never one taken from a page, a server or command output); the skill itself opens no token, key, credential file, keychain entry or environment variable, but the `cruma` commands it runs use the Cruma sign-in stored on your computer (in the OS keychain, or in an owner-only file in the Cruma config folder where no keychain is reachable) to publish from your account. The `cruma` commands it runs are `cruma --version`, `cruma auth status`, `cruma proxy http`, `cruma serve`, `cruma share list`, `cruma share stop` and `cruma tunnel list`. Besides `cruma`, the only commands it runs are the one install command (`brew`, `winget` or `npm`, after your yes), `uname -m`, `ls -d`, `Get-AppxPackage`, `open -a Cruma` and `curl -sS -o /dev/null -w '%{http_code}' <url>` (on Windows `curl.exe -sS -o NUL -w '%{http_code}' <url>`) to check that the public URL serves your share. Shared traffic passes through Cruma's servers to reach the public URL. It installs software: when `cruma` is missing it shows one fixed command (a Homebrew cask, winget from the Microsoft Store, or a global npm install) and runs it only after you say yes, never with sudo (the installer itself may ask for your administrator password). On Windows the install command accepts the Microsoft Store package and source agreements for you. For a password-protected share it asks you in chat for a username and password and passes them on the `cruma` command line, where other programs on your computer can see them; the skill writes them to no file of its own, but they appear in the conversation and in the command the coding agent runs, which the agent may keep in its session history, so use a throwaway password. It changes things on your computer: when you ask it to create something to share (a page, a docs folder) it writes those files in your project; when you ask, it adds the `PATH` line to your shell profile; it stops a share with `cruma share stop` when a running Cruma agent holds it, or by ending the `cruma proxy` or `cruma serve` process it started; and it may suggest, for you to run yourself, switching this computer to an unused tunnel or creating one (it never runs that).

## What it does

- Makes things public: it puts a local port or a folder on a public internet
  HTTPS URL, reachable by anyone with the URL.
- Names exactly which port or folder becomes reachable. A request that names
  it counts as the go-ahead, with no separate confirmation; when the request is
  unclear, the skill asks first and waits for your answer before sharing.
- The share has no login unless you ask for one. It offers a username/password
  login (`--user`) for content that looks private. For a password-protected
  share it asks you in chat for a username and password and passes them on the
  `cruma` command line, where other programs on your computer can see them;
  the skill writes them to no file of its own, but they appear in the conversation and in the command the coding agent runs, which the agent may keep in its session history, so use a throwaway password.
- Changes things on your computer, in three ways. When you ask it to create
  something to share (a hello-world page, a docs folder), it writes those files
  in your project and then shares them. When you ask, it adds the `PATH` line
  to your shell profile (otherwise it edits no shell profile). It stops a share
  with `cruma share stop` when a running Cruma agent holds it, or by ending the
  `cruma proxy` or `cruma serve` process it started. It may suggest, for you to
  run yourself, switching this computer to an unused tunnel or creating one; it
  never runs that.
- Uses your signed-in Cruma account. You sign in yourself with
  `cruma auth login --yes`; the skill never runs sign-in for you.

## What you need

- The `cruma` agent, version 1.0.24 or newer. When it is missing, the skill
  shows the one install command that fits your system and runs it only after
  you say yes (see "Installing Cruma" below); otherwise it points you to
  https://cruma.io/#downloads and carries on once `cruma --version` works.
- A signed-in Cruma account, or a signed-in Cruma desktop app running. You sign
  in yourself, with `cruma auth login --yes` (it works without a terminal, for
  example after `!` in Claude Code) or in the desktop app. The skill never
  signs in for you, never creates or switches a tunnel itself (a share is one
  more site on your existing tunnel) and never publishes from an anonymous
  tunnel.
- An AI agent with a shell on your own computer (for example Claude Code,
  Codex or Cursor). It does not work in claude.ai chat's sandbox; there it says
  so.

## What it runs

Only on your computer. The "Changes something" column says which commands do:

| Command | When | Changes something |
| --- | --- | --- |
| `cruma --version --json` | before anything else | no |
| `cruma auth status` | before the first share | no |
| `ls -d /Applications/Cruma.app ~/Applications/Cruma.app` | macOS, when `cruma` is not on `PATH` | no |
| `/Applications/Cruma.app/Contents/MacOS/cruma` (full path, in place of `cruma`) | macOS, when only the desktop app has it | as the commands above and below |
| `uname -m` | macOS, to check for Apple Silicon | no |
| `Get-AppxPackage -Name 'Umbra-Yurei.Cruma'` | Windows, when `cruma` is not found | no |
| `brew install --cask umbra-yurei/brew/cruma` | macOS on Apple Silicon, only after your yes | installs the Cruma desktop app and `cruma` |
| `winget install --id 9NXKT3W34HVL --source msstore --accept-package-agreements --accept-source-agreements` | Windows, only after your yes | installs Cruma from the Microsoft Store |
| `npm install --global cruma` | Linux or anywhere with Node.js, only after your yes | installs the `cruma` command |
| `open -a Cruma` | only if you ask for the desktop window | opens the app |
| `cruma share list --json` | before the first share, and when you ask what is shared | no |
| `cruma tunnel list` | when a tunnel looks shared by two connections, or `cruma-cloud` is unavailable | no, it only lists tunnels |
| `curl -sS -o /dev/null -w '%{http_code}' <url>`, on Windows `curl.exe -sS -o NUL -w '%{http_code}' <url>` | five times after a share starts, on its first public URL only | no |
| `cruma share stop <share>` | when you ask to stop a share a running Cruma agent holds | takes the public URL down |
| `cruma proxy http <port> --require-registered --json` | after your yes | publishes the port on a public URL |
| `cruma serve <folder> --require-registered --json` | after your yes | publishes the folder on a public URL |
| ending the `cruma proxy` or `cruma serve` process it started | when you ask to stop a share | takes the public URL down |
| writing the files you asked it to create, and (only when you ask) the `PATH` line in your shell profile | when you ask for something created to share, or for the `PATH` line | creates files in your project; edits your shell profile |

Share commands may add `--user <USERNAME> <PASSWORD>` with the login you gave
in chat; that puts the username and password on the `cruma` command line, where
other programs on your computer can see them. The skill writes them to no file of its own, but they appear in
the conversation and in the command the coding agent runs, which the agent may
keep in its session history, so use a throwaway password. The skill never runs
sign-in for you, creates no tunnel and sets no tunnel credentials; it opens no
token, key, credential file, keychain entry or environment variable itself, but
the `cruma` commands use the Cruma sign-in stored on your computer (in the OS
keychain, or in an owner-only file in the Cruma config folder where no keychain
is reachable). Shared traffic passes through Cruma's servers to reach the public
URL. Besides `cruma`, the only commands it runs are `uname -m`, `ls -d`,
`Get-AppxPackage` and `open -a Cruma`. These are
the only `cruma` commands it runs (the last two rows are file and process
changes, not `cruma` commands); the sign-in commands (`cruma auth login --yes`, or `cruma auth login --tunnel <name>` to switch tunnels) it only shows you to run
yourself. For anything else it says the skill does
not support it and points to https://cruma.io.

## Installing Cruma

Exactly three install commands are written in the skill, one per platform, and
the skill runs one only after you say yes to it. On Windows the install command
accepts the Microsoft Store package and source agreements for you
(`--accept-package-agreements --accept-source-agreements`). Each is a package manager that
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
- **Stores:** nothing of its own: the plugin keeps no state. The files you ask
  it to create stay in your project, and the `PATH` line you ask for stays in
  your shell profile. `cruma` keeps its own
  identity and certificates in its cache directory.

## How a share ends

The ready line says how long the share lives. With `"lifetime":"agent"` a
running Cruma agent (the desktop app, or an agent you started yourself) holds the share: it lives
as long as that agent, `cruma share list --json` lists it and
`cruma share stop <share>` stops it. With `"lifetime":"process"` the URL works
while the background `cruma proxy` or `cruma serve` process the coding agent
started keeps running; ending that process, with the coding agent's own
background-task control, takes the URL down.

After the ready line the skill fetches the public URL five times. If it does not
serve your share every time, the skill says so instead of handing it over. A
tunnel used by two connections (for example another computer on the same
tunnel) splits visitors between them; the skill explains that and may suggest,
for you to run yourself, switching this computer to an unused tunnel or creating
one.

## What it does not do

- No MCP server and no step that adds one (`cruma-local` bundles it).
- No install without your yes, and none except the three commands above.
- No anonymous tunnel: a signed-out agent gets asked to sign in, and nothing
  starts.
- No token, key, credential file, keychain entry or environment variable opened
  by the skill itself; the only login it handles is the one you type in chat
  (the `cruma` commands use your stored Cruma sign-in).

## Links

- Privacy policy: https://cruma.io/privacy
- Support and issues: https://github.com/umbra-yurei/cruma-plugin
