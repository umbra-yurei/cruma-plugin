# Cruma coding-agent plugins

This marketplace has three plugins. All of them let a coding agent put a dev
server port or a folder on a public Cruma URL. A tunnel makes the selected
local service reachable by anyone, so the skills say exactly what they share;
`cruma-io` takes a request that names the port or folder as the go-ahead and
asks first only when the request leaves it out. The skill-only `cruma-io` plugin shares only from a
signed-in Cruma account; `cruma-local`'s tools can also use an anonymous tunnel.

| Plugin | What it is | Who it is for |
| --- | --- | --- |
| `cruma-io` | Skill only, command line only: no MCP server, no hooks, no scripts, and no step that adds one. Submitted to Anthropic's plugin directory. Sharing needs a coding agent with a shell on your own computer and a signed-in Cruma account. | Everyone; install this one from the directory |
| `cruma-local` | The same skill plus a bundled local MCP server (`mcp/launcher.mjs` starts `cruma mcp`), for any harness that loads plugin MCP servers (for example Claude Code through `.mcp.json`, Codex through `mcp.json`). Never submitted to the directory. | People who want the tools from the first session, with no separate step to connect `cruma mcp` |
| `cruma-cloud` | Optional hosted MCP server for your Cruma account. | People who ask about their plan, tunnels and sites |

### Packaging

One repository serves more than one harness. Each manifest names its format in
`$schema`, the one field both Claude's schema (whose `--strict` validation
rejects unknown keys) and the Agent Plugins schema accept for it.

| File | Read by (examples) | Schema (`$schema`) |
| --- | --- | --- |
| `.claude-plugin/marketplace.json` | Claude Code, Codex (`codex plugin marketplace add`) | `https://anthropic.com/claude-code/marketplace.schema.json` |
| `plugins/*/.claude-plugin/plugin.json` | Claude Code, claude.ai, Anthropic's plugin directory | `https://anthropic.com/claude-code/plugin.schema.json` |
| `plugins/*/plugin.json` | Codex and other Agent Plugins harnesses | `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` |
| `plugins/*/.mcp.json` | Claude Code, claude.ai | Claude's plugin MCP form (no `$schema`) |
| `plugins/*/mcp.json` | Codex and other Agent Plugins harnesses | `https://agent-plugins.org/schemas/1.0.0/mcp.schema.json` |

Both `plugin.json` files of a plugin carry the same version.

## The `cruma-io` plugin (skill only)

Listed as "Cruma.io". Until 0.20.0 its id was `cruma` (listed as "Cruma"); Anthropic's directory
turned that name down as too close to another, so it is `cruma-io` now (see below to move).

```sh
claude plugin marketplace add umbra-yurei/cruma-plugin
claude plugin install cruma-io@cruma-plugin
```

The plugin directory holds only file types Anthropic's directory accepts from an
unverified organization (Markdown, text, JSON, YAML, PNG/JPEG/GIF/WebP/ICO images,
plus the license); `scripts/check-plugin.mjs` fails when another type appears, and
its icon is `.claude-plugin/icon.png`.

### What it does and needs

`plugins/cruma-io/README.md` is the one description of this plugin: what it
runs, fetches, sends and stores, what it needs (agent 1.0.24 or newer, a
signed-in Cruma account, an agent with a shell on your own computer) and what it
does not do. Its skill is `plugins/cruma-io/skills/agent/SKILL.md`. In short:
it runs only commands written in the skill. The `cruma` commands it runs are `cruma --version`, `cruma auth status`, `cruma proxy http`, `cruma serve`, `cruma share list`, `cruma share stop` and `cruma tunnel list`. Besides `cruma`, the only commands it runs are the one install command (`brew`, `winget` or `npm`, after your yes), `uname -m`, `ls -d`, `Get-AppxPackage`, `open -a Cruma` and `curl -sS -o /dev/null -w '%{http_code}' <url>` (on Windows `curl.exe -sS -o NUL -w '%{http_code}' <url>`) to check that the public URL serves your share. The skill itself opens no token, key,
credential file, keychain entry or environment variable, but the `cruma`
commands use the Cruma sign-in stored on your computer (in the OS keychain, or
in an owner-only file in the Cruma config folder where no keychain is
reachable). For a password-protected share it asks you in chat for a username
and password and passes them on the `cruma` command line, where other programs
on your computer can see them; they appear in the conversation and the command
the coding agent runs, which it may keep in its session history, so use a
throwaway password. On Windows the install command accepts the Microsoft Store package and
source agreements for you. It changes things on your computer: when you ask it to create something to share (a page, a docs folder) it writes those files in your project; when you ask, it adds the `PATH` line to your shell profile; it stops a share with `cruma share stop` when a running Cruma agent holds it, or by ending the `cruma proxy` or `cruma serve` process it started; and it may suggest, for you to run yourself, switching this computer to an unused tunnel or creating one (it never runs that).

Codex and other skills-compatible agents can also use the `cruma-local` skill, which needs agent 1.0.19 or newer and whose plugin bundles the MCP server:
`npx skills add https://github.com/umbra-yurei/cruma-plugin/tree/main/plugins/cruma-local`
(the repository holds two skills named `agent`, so the command names the plugin's
directory).

## The `cruma-local` plugin (bundled MCP server)

```sh
claude plugin install cruma-local@cruma-plugin
codex plugin marketplace add umbra-yurei/cruma-plugin
codex plugin add cruma-local@cruma-plugin
```

Its skill is `cruma-local:agent`. Codex reads `plugins/cruma-local/mcp.json`
(Agent Plugins form: `node ${PLUGIN_ROOT}/mcp/cruma-mcp.mjs`); Claude Code reads
`plugins/cruma-local/.mcp.json`. It asks for no sign-in.

### Moving from `cruma` to `cruma-io` (0.20.0)

The skill-only plugin's id changed from `cruma` to `cruma-io`; nothing else changed.
An installed `cruma` stops getting updates, so swap it:

```sh
claude plugin uninstall cruma@cruma-plugin
claude plugin marketplace update cruma-plugin
claude plugin install cruma-io@cruma-plugin
```

Codex: `codex plugin remove cruma@cruma-plugin`, then `codex plugin add cruma-io@cruma-plugin`.
A `cruma` MCP server you added yourself (`claude mcp add ... cruma -- cruma mcp`) keeps working in your agent,
but since 0.21.0 the `cruma-io` skill no longer uses it (it is command line only); `cruma-local` bundles the tools.

### Moving from the original bundled `cruma` plugin

Before this split, `cruma` was the bundled-server plugin. That plugin is now
`cruma-local`, with the same files and version line. If you installed the old
one and want to keep the bundled server:

```sh
claude plugin uninstall cruma@cruma-plugin
claude plugin marketplace update cruma-plugin
claude plugin install cruma-local@cruma-plugin
```

Codex: `codex plugin remove cruma@cruma-plugin`, then
`codex plugin add cruma-local@cruma-plugin`. The MCP tool names change from
`mcp__plugin_cruma_cruma__*` to `mcp__plugin_cruma-local_cruma__*`. If you would
rather use the skill-only plugin, install `cruma-io` instead: it works through the
command line only and needs a signed-in Cruma account.

### What the bundled server does

The plugin connects a local MCP server named `cruma` (`plugins/cruma-local/.mcp.json` runs
`node ${CLAUDE_PLUGIN_ROOT}/mcp/cruma-mcp.mjs`, a short launcher in this
repository that needs Node.js). The launcher starts `cruma mcp` from the `cruma`
installed on your machine (the macOS app, Homebrew, `/usr/local/bin`,
`~/.local/bin`, the Windows Store alias, then `PATH`; the newest wins) with its
own anonymous agent, and exposes nothing until Claude calls a tool that does.
It passes `cruma mcp` only the environment variables named in
`plugins/cruma-local/mcp/environment.mjs`, so a process the agent hosts for you (started with
`upsert_process`) does not inherit the rest of your shell's environment, such as
`NODE_ENV` or `GOPATH`: put what it needs in the process's own settings. It downloads nothing. When `cruma` is not installed, it points to
https://cruma.io/#downloads and the MCP server fails to start and the skill falls
back to `cruma proxy http <port> --json` for a port; a folder waits for the MCP
tools. With the tools connected the skill never starts a Python or other file
server and never runs `cruma serve` or `cruma proxy`. Every share has its own
name and URL (`<name>.<your tunnel domain>`), the final message lists each one
and what it serves, and the URLs end with the session (or earlier, when an
anonymous tunnel reaches its time limit; the skill tells you how long is left).

For anything beyond sharing one port or folder (sign-in, IP filters, WAF rules,
custom domains, routing), the skill does not guess: it reads what Cruma says
about itself first (the agent's `cruma://about` and config model reference,
then the docs at [cruma.io](https://cruma.io/llms.txt) as Markdown, then
`cruma <command> --help`) and uses the tool they point to. Before it exposes
something that looks private (an admin UI, a database tool, internal docs,
credentials) it asks whether to protect it and suggests a password. Sign-in
with a Cruma account needs no setup (optionally limited to emails, email
domains or one organization); Google or another provider needs one configured
on your own Cruma, otherwise the skill offers a password or a Cruma sign-in.

When a signed-in Cruma of yours is running (the desktop app or a headless agent
with tunnel credentials), the skill asks once, before the first share, whether
to use it or a temporary anonymous tunnel, and keeps your answer for the
session. With no such agent running, or where it cannot ask, it uses the
temporary tunnel without a question and says so.

To work on your own running Cruma (the desktop app or a headless agent: its
sites, routes, processes and logs) instead of the temporary session tunnel,
ask for it; the skill lists your running agents and asks before switching to
one.

Ask to expose a local service, for example: “Expose my dev
server on port 3000.” The skill checks for the agent (and points you to
https://cruma.io/#downloads when it is missing), asks for confirmation before making anything public, and
reports the public URL.

### When Claude Code suggests the plugin

The marketplace entry declares `relevance` signals, so Claude Code can suggest
installing the plugin ("Working with tunnels? Install the cruma plugin: …").
Matching happens locally on your machine; nothing is reported to Cruma or
Anthropic, and nothing installs until you confirm. Claude Code suggests the
plugin when, in a session:

- Claude runs a command that starts with `ngrok`, `cloudflared`, `localtunnel`,
  `lt` or `cruma` (only the first word of a command counts), or
- Claude reads a `package.json` that depends on `vite`, `next`,
  `@sveltejs/kit` or `webpack-dev-server`.

Suggestions appear only when your organization has listed this marketplace
(`cruma-plugin`) or the official directory in `pluginSuggestionMarketplaces`
in its managed settings, and at most once every three sessions. Setting
`spinnerTipsEnabled` to `false` turns off the spinner tip and the
session-start notice.

## Cruma cloud (optional)

`cruma-cloud` is a second plugin in this marketplace. It holds one MCP server,
Cruma's hosted `https://mcp.cruma.io/mcp`, for questions about your Cruma
account: your plan, the tunnels and sites on the account, and the other
services it lists. Its first use opens your browser to sign in. Neither `cruma` nor `cruma-local`
includes it, so local tunnels never ask you to sign in.

```sh
claude plugin install cruma-cloud@cruma-plugin   # Claude Code
codex plugin add cruma-cloud@cruma-plugin        # Codex, after `codex plugin marketplace add umbra-yurei/cruma-plugin`
```

Or add the server by hand, in any agent, as an HTTP (streamable) MCP server
named `cruma-cloud` at exactly `https://mcp.cruma.io/mcp` (no trailing slash):
`claude mcp add --transport http cruma-cloud https://mcp.cruma.io/mcp`, or
`codex mcp add cruma-cloud --url https://mcp.cruma.io/mcp` then `codex mcp login
cruma-cloud`. With it connected, the skill starts account
questions with `list_services` and `describe_service`; without it, it says the
server is optional and gives these commands.

**claude.ai chat, the desktop app's chat and Cowork** list the plugin's server on
the plugin's **Connectors** tab (Customize > Plugins > `cruma-cloud`), but adding
the plugin neither adds nor connects it: the skill loads with no `mcp.cruma.io`
tools until the user selects **Add** (when it reads "Not added"; on Team and Enterprise plans an Owner adds it), then
**Connect**, signs in, and starts a new chat. Adding `https://mcp.cruma.io/mcp`
under Customize > Connectors > **Add custom connector** works the same way. The
`cloud`, `board` and `memory` skills give these steps when the tools are absent.
Claude Code reads `.mcp.json` itself and asks for sign-in through `/mcp`.
`.mcp.json` uses the `{"mcpServers": {…}}` form that claude.ai documents for a
plugin's Connectors tab; `scripts/check-plugin.mjs` requires it.

## Board and memory for your coding agents (optional)

Two skills turn Cruma's board and memory on or off for your coding agents. Only
you run them; the model never loads them on its own:

```text
/cruma-cloud:board on     /cruma-cloud:board off
/cruma-cloud:memory on    /cruma-cloud:memory off
```

They need `cruma-cloud` signed in. `on` turns the setting on, lists your boards
(or memory spaces), asks which to enable and which is the default, and asks
whether agents may write (one permission covers the board and memory). `off`
turns it off and keeps your choices for the next `on`. The settings live on
your Cruma account, so they apply to every new session on every machine signed
in to it, not to one folder or repository.

At session start, any agent with `cruma-cloud` connected calls its
`session_context` tool once and follows the note it returns: the boards and
memory to use, empty when both are off. In Claude Code the cloud plugin's
`SessionStart` hook (`plugins/cruma-cloud/hooks/hooks.json`) adds the same note
without the call: it runs `cruma agent-context` through its bundled launcher
(`mcp/launcher.mjs`) and adds what it prints to the session, which needs the
`cruma` on this machine signed in to the account (`cruma auth login`); with
both off, no `cruma`, no sign-in or an agent older than the command, it adds
nothing and the agent calls `session_context`.

## Updating

The plugin and the `cruma` agent update separately; updating one does not
change the other.

- **The plugin** (this skill): `claude plugin marketplace update cruma-plugin`,
  then `claude plugin update cruma-io@cruma-plugin` (or `cruma-local@cruma-plugin`), and restart Claude Code.
  Installed copies only update when `version` in `.claude-plugin/plugin.json` changes
  (the Codex manifest `plugin.json` must match; the marketplace entry carries none),
  so every change to the plugin bumps it. `node scripts/check-plugin.mjs` enforces this.
- **The agent**, the way you installed it:

  | Installed with | Upgrade |
  | --- | --- |
  | Homebrew cask (macOS) | `brew upgrade --cask umbra-yurei/brew/cruma` |
  | Homebrew formula (Linux) | `brew upgrade umbra-yurei/brew/cruma` |
  | Linux installer script | run the installer you used again; see [cruma.io](https://cruma.io) |
  | npm | `npm update -g cruma` |
  | Desktop app from cruma.io (macOS) | download the current app from https://cruma.io yourself and replace `Cruma.app` |
  | Microsoft Store (Windows) | update Cruma in Microsoft Store |

  The skills install and upgrade nothing themselves: a missing agent is sent to
  https://cruma.io/#downloads, and an installed one is upgraded by you, the way
  it was installed. They read the build flavour from `cruma --version --json`.
  The `cruma-local` skill needs agent 1.0.19 or newer. It checks `cruma --version`, and with
  the MCP tools connected it mentions a newer stable release once, from the
  `version` block of `get_runtime_summary`. Restart Claude Code after
  upgrading so the MCP server starts the new agent.

## Checks

CI (`.github/workflows/validate.yml`) runs these, and a change is accepted on them alone: no model-graded runs are involved.

| Check | What it proves |
| --- | --- |
| `claude plugin validate --strict` (pinned) | each plugin and the root marketplace are valid |
| `node scripts/check-plugin.mjs` | `cruma-local`'s manifests declare only `cruma` and run the in-plugin launcher; the typed `MINIMUM_AGENT_VERSION` matches the skill and README; icons are valid; skill names match their directories; both `plugin.json` versions agree; a skill shows no install command outside the fixed allow-list in `scripts/install-commands.mjs` |
| `node scripts/check-version-bump.mjs` | a changed plugin carries a version bump |
| `node scripts/check-codex.mjs` | the pinned Codex CLI installs the marketplace and each plugin at its `plugin.json` version, lists every skill, resolves the `mcp.json` servers, and every manifest validates against its agent-plugins.org schema; the CLI is installed into `.check-work/tools` (ignored by git) on first use |
| `node --test mcp/cruma-mcp.test.mjs` | the launcher passes `cruma mcp` and `cruma agent-context` only the environment variables named in `mcp/environment.mjs`, and the hook's note is empty whenever no agent answers or `agent-context` fails |
