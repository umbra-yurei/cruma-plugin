# Cruma coding-agent plugins

`cruma-io` is the Cruma plugin: it lets a coding agent put a dev server port or
a folder on a public Cruma URL, protect it, and manage your running Cruma.
Shares are public unless you protect them. A plain share needs no account.

| Plugin | What it is | Who it is for |
| --- | --- | --- |
| `cruma-io` | The plugin, listed as "Cruma": one `agent` skill plus a bundled local MCP server (`cruma mcp`) that attaches to your running Cruma app or agent, or starts a temporary session agent when none runs (on the tunnel `cruma auth login` saved, else anonymous). Installs Cruma on request. | Everyone |
| `cruma` | Retired skill-only name. Its skill tells existing installs how to move to `cruma-io`; it has no MCP server. | Existing installs only: move to `cruma-io` (below) |
| `cruma-cloud` | Optional hosted MCP server for your Cruma account. | People who ask about their plan, tunnels and sites |

## Install

Claude Code:

```sh
claude plugin marketplace add umbra-yurei/cruma-plugin
claude plugin install cruma-io@cruma-plugin
```

Codex:

```sh
codex plugin marketplace add umbra-yurei/cruma-plugin
codex plugin add cruma-io@cruma-plugin
```

Other skills-compatible agents (the skill only, without the bundled MCP server;
it uses the `cruma` command line until a `cruma` MCP server is connected):

```sh
npx skills add https://github.com/umbra-yurei/cruma-plugin/tree/main/plugins/cruma-io
```

### Moving from `cruma` or `cruma-local`

First update the marketplace so the retired entry is available. If the installed
name is `cruma`, run:

```sh
claude plugin marketplace update cruma-plugin
claude plugin install cruma-io@cruma-plugin
claude plugin uninstall cruma@cruma-plugin
```

`cruma-local` is retired and not offered. Claude Code moves an existing install
to `cruma-io` at the first session start after the marketplace updates.
Otherwise, and in Codex, run `claude plugin install cruma-io@cruma-plugin` and
`claude plugin uninstall cruma-local@cruma-plugin`, or
`codex plugin add cruma-io@cruma-plugin` and
`codex plugin remove cruma-local@cruma-plugin`.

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

## The `cruma-io` plugin

Its skill is `plugins/cruma-io/skills/agent/SKILL.md` (`cruma-io:agent`).
`cruma-io` needs agent 1.0.19 or newer.

### What the bundled server does

The plugin connects a local MCP server named `cruma`: Claude Code reads
`plugins/cruma-io/.mcp.json` (`node ${CLAUDE_PLUGIN_ROOT}/mcp/cruma-mcp.mjs`),
Codex reads `plugins/cruma-io/mcp.json` (`node ${PLUGIN_ROOT}/mcp/cruma-mcp.mjs`).
The launcher needs Node.js. It starts `cruma mcp --origin plugin` from the
`cruma` installed on your machine (Cruma Preview first, then the macOS app,
Homebrew, `/usr/local/bin`, `~/.local/bin`, the Windows Store alias, then
`PATH`; the newest wins). `cruma mcp` attaches to your running Cruma agent
through its local socket, so the coding agent works on that agent's sites,
routes, middlewares and auth, processes, firewall/WAF rules, request recording
and config; with no agent running it starts a temporary session agent, which
serves on the tunnel this machine saved with `cruma auth login` when one is
saved, and is anonymous otherwise. It exposes nothing until the coding agent
calls a tool that does.

The launcher passes `cruma mcp` only the environment variables named in
`plugins/cruma-io/mcp/environment.mjs`, so a process the agent hosts for you
(`upsert_process`) does not inherit the rest of your shell's environment. It
downloads nothing: when no `cruma` is installed it prints where to get it and
exits, and the skill offers to install Cruma with one fixed command
(`brew install --cask umbra-yurei/brew/cruma`, the Microsoft Store `winget`
line, or `npm install --global cruma`), run only after you say yes, never with
sudo. The tools connect after `/mcp` reconnect or a session restart; until
then the skill shares with `cruma proxy http <port> --json` or
`cruma serve <folder> --json`, anonymously unless you want your own account's
tunnel.

For anything beyond a plain share, the skill reads what Cruma says about itself
first (`cruma://about`, the config model reference, the glossary, then the docs
at [cruma.io/llms.txt](https://cruma.io/llms.txt) and the book as Markdown) and
uses the tool they point to. It asks before protecting or exposing something
that looks private, before switching to another of your agents, and before
saving a change to your agent's config.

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
services it lists. Its first use opens your browser to sign in. `cruma-io` does not include it,
so local tunnels never ask you to sign in.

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
  then `claude plugin update cruma-io@cruma-plugin`, and restart Claude Code.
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

  The skills upgrade nothing themselves: an installed agent is upgraded by you,
  the way it was installed. They read the build flavour from `cruma --version --json`.
  The skill checks `cruma --version`, and with
  the MCP tools connected it mentions a newer stable release once, from the
  `version` block of `get_runtime_summary`. Restart Claude Code after
  upgrading so the MCP server starts the new agent.

## Checks

CI (`.github/workflows/validate.yml`) runs these, and a change is accepted on them alone: no model-graded runs are involved.

| Check | What it proves |
| --- | --- |
| `claude plugin validate --strict` (pinned) | each plugin and the root marketplace are valid |
| `node scripts/check-plugin.mjs` | every name ever published in marketplace history stays listed or is a key in the marketplace's `renames`; a renamed name is not listed and points at a listed plugin (`cruma-local` → `cruma-io`); retired aliases give the complete migration commands and `cruma` remains skill-only; `cruma-io`'s manifests declare only `cruma` and run the in-plugin launcher; the launcher's typed `MINIMUM_AGENT_VERSION` matches its skill (and cruma-io's the README); icons and versions are valid; install commands stay inside the fixed allow-list in `scripts/install-commands.mjs` |
| `node scripts/check-version-bump.mjs` | a changed plugin carries a version bump |
| `node scripts/check-renames.mjs` | with the pinned Claude Code (installed into `.check-work/claude-tools`), an install of each renamed name from the last revision that listed it moves to the rename's target at the next session start, and a new install of the old name is refused |
| `node scripts/check-codex.mjs` | the pinned Codex CLI installs every marketplace plugin (MCP-bearing aliases in separate sets) at its `plugin.json` version, lists every skill, resolves the declared `mcp.json` servers, and validates every manifest against its agent-plugins.org schema; the CLI is installed into `.check-work/tools` (ignored by git) on first use |
| `node --test mcp/cruma-mcp.test.mjs` | the launcher passes `cruma mcp` and `cruma agent-context` only the environment variables named in `mcp/environment.mjs`, and the hook's note is empty whenever no agent answers or `agent-context` fails |
