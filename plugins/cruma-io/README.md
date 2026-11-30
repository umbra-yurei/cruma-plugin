# Cruma.io plugin (skill only)

Lets a coding agent put a local dev server port or a folder on a **public**
HTTPS URL from your signed-in Cruma account. It works through the `cruma`
command line only: it ships no MCP server, no script and no installer.

## What it does

- Publishes a local port or a folder on a public HTTPS URL. A share is
  reachable by anyone with the URL.
- Names exactly which port or folder becomes reachable. Your request that
  names it is the go-ahead; when it leaves that open, the skill asks first and
  waits for your answer before sharing anything.
- Offers a username/password login in front of content that looks private
  (`--user`).

## What you need

- The `cruma` agent, version 1.0.24 or newer. You install it from
  https://cruma.io/#downloads. The skill never offers to install it; only when
  you explicitly ask it to does it read the install steps for your system from
  Cruma's instructions, tell you the command, and run it after your yes.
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
| the install command from Cruma's instructions | only when you explicitly ask it to install Cruma, after your yes | installs Cruma |
| `open -a Cruma` | only if you ask for the desktop window | opens the app |
| `cruma proxy http <port> --require-registered --json` | after your yes | publishes the port on a public URL |
| `cruma serve <folder> --require-registered --json` | after your yes | publishes the folder on a public URL |

Share commands may add `--user <USERNAME> <PASSWORD>` with the login you gave
in chat. The skill never runs `cruma auth login`, creates no tunnel, sets no tunnel credentials
and reads no token, key, credential file, keychain entry or environment
variable.

## What it fetches

Only when you ask about something beyond one share, it reads Cruma's public
docs as Markdown: https://cruma.io/llms.txt and chapters at
`https://cruma.io/book/cruma-tunnels/<chapter>.md`. When you explicitly ask it
to install Cruma, it also reads https://cruma.io/#downloads for the install
steps of your system. Nothing else is fetched, and nothing is piped into a
shell.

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
- No install of Cruma unless you explicitly ask, and never of anything else.
- No anonymous tunnel: a signed-out agent gets asked to sign in, and nothing
  starts.
- No credentials read from your machine.

## Links

- Privacy policy: https://cruma.io/privacy
- Support and issues: https://github.com/umbra-yurei/cruma-plugin
