---
name: agent
description: Use Cruma to put a local dev server port or a folder of files on a public HTTPS URL, optionally protected by a password, IP allowlist or Cruma sign-in, and to point the user to Cruma's install page when the agent is missing. Sharing needs an agent with a shell on the user's own computer (for example Claude Code, Codex or Cursor); where the environment does not allow installing or running Cruma, such as a hosted chat's sandbox, it says so and points there. Works through the cruma command line, and through Cruma's MCP tools once the user has connected them. Installs nothing; asks before connecting Cruma to your agent, and before making anything public.
---

# Cruma tunnels

Use this skill when the user wants to publish something from their machine
(a dev server port, a folder), take it down again, or get Cruma installed. Anything
shared is public: say exactly which port or folder becomes reachable and ask
before sharing it. Anonymous tunnels need no signup.

This plugin ships no MCP server, no script and no installer, and it installs
nothing. Everything below is done with an installed `cruma` command, or with
Cruma's MCP tools when they are already in your tool list. Connect nothing
without a clear yes from the user. Never read a secret from the user's machine (a token, key, credential
file, keychain entry or environment variable); a value you need, ask the user
for in chat.

## 0. Where this works (check first)

Cruma runs next to what it shares: a local dev server, an existing folder, or a
site you create for the user are all shared the same way, from the shell you
run in. Do not try to judge up front whether that shell is the user's own
computer; let `cruma` tell you.

If Cruma's MCP tools are in your tool list, go on to section 1. Otherwise:

- **No shell tool:** say that you cannot install or run anything from here, and
  that an AI agent running on their own computer can do it (pointers below).
  Start nothing.
- **A shell tool:** run `cruma --version --json` first (section 1), even when
  the user says it is missing. If it prints a version, go on. If it is not
  found, point the user to the install page (section 2).
- **When running `cruma` fails,** read the error and tell the
  user why in one or two sentences. When it shows that this environment does
  not allow it (no network or DNS fails, for example `EAI_AGAIN` or `ENOTFOUND`;
  running it is refused or not permitted; a read-only file system; a hosted
  chat's code-execution sandbox such as claude.ai chat's), say plainly that this
  environment does not allow running Cruma, and that an AI agent running on
  their own computer can do it. Do not work around it with an install, a
  downloaded script, `sudo`, or the same command again with other permissions
  or outside the sandbox, and start no file server.

For that failure, the reply must explicitly say all four things before
stopping: Cruma could not run in this environment; nothing was installed or
shared; the user must install it themselves from
https://cruma.io/#downloads (on their own computer when this is a hosted
sandbox); and they should tell you when `cruma --version` works. Give no
public URL.

Pointers to give when this environment cannot do it:

- An AI coding agent running on their own computer (for example Claude Code,
  Codex or Cursor) can do it with this skill. How to add the plugin to such an
  agent is on https://github.com/umbra-yurei/cruma-plugin (plugins chosen on
  claude.ai are already synced into Claude Code at its next session start);
  Claude Code itself installs as https://code.claude.com/docs/en/overview
  describes.
- You can still answer questions about Cruma from its docs
  (https://cruma.io/llms.txt). Questions about their account (plan, tunnels,
  sites) belong to the optional `cruma-cloud` plugin.

## 1. Which path are you on

1. **Are Cruma's MCP tools in your tool list?** (`expose_local_port`,
   `expose_local_directory`, `list_shares`, `unexpose`, from a server named
   `cruma`.) If so, use them (section 5) and skip everything about installing
   and connecting.
2. **Is the agent installed?** Run `cruma --version --json`. Older
   agents print `cruma <version>` for `cruma --version`; use that line then. If
   the version prints, Cruma is installed: check it (section 6), then go to
   section 3. If the command is not found, go to section 2.

## 2. The agent is missing: point to the install page

This skill installs nothing and shows no install command. Say, in one message:

- that the `cruma` agent is not installed;
- that Cruma's install page, https://cruma.io/#downloads, has the installers
  and package options for their system (the desktop app for macOS on Apple
  Silicon, Windows and Linux desktops; the terminal agent for servers), and
  that they install it from there themselves;
- that you will carry on once `cruma --version` works, and ask them to tell
  you when it is done.

End that message with an explicit question such as "Tell me when it is
installed and `cruma --version` works?" Then stop. A request to install Cruma
is not consent to connect MCP or share anything.

Run no package manager, installer, download or script, and name no package
manager command, even when the user asks you to install it for them or names a
command themselves: say this skill does not install Cruma and point to the page
again, without repeating their command. Mention no package manager at all, not
even to say you will not use one. After `cruma --version` is not found,
run nothing but the `Cruma.app` and Store checks below until the user says
Cruma is installed: no checks of
`node`, `npm` or a package (`npm view`), and no fetch of the docs or the
install page. Do not judge where a package comes from; the page is the answer.
Never start a Python or other file server meanwhile, and never invent a URL.

On a Mac, first look for an existing `Cruma.app` (`ls -d /Applications/Cruma.app
~/Applications/Cruma.app`). If there is one, Cruma is installed and `cruma` is
just not on `PATH`: use its `Contents/MacOS/cruma` by full path (for example
`/Applications/Cruma.app/Contents/MacOS/cruma`) for the rest of the session.
Tell the user the line that puts it on `PATH`
(`export PATH="/Applications/Cruma.app/Contents/MacOS:$PATH"` in their shell
profile); edit no shell profile unless they ask. If you cannot run this check,
do not ask the user to run it and give them no shell lines: just point to the
install page. Open the desktop window
(`open -a Cruma`) only if they ask for it. Cruma on macOS needs Apple Silicon
(`uname -m` prints `x86_64` on a Mac without it): say so.

On Windows, first check whether the Store package is already there with
`Get-AppxPackage -Name 'Umbra-Yurei.Cruma'`; if it is, Cruma is installed: the
`cruma` command then needs a newly opened terminal (or a new agent session),
and may need Cruma switched on under Settings, Apps, Advanced app settings, App
execution aliases. Tell the user that and stop until `cruma --version` works.

**When the user says it is installed,** run `cruma --version --json` (on
Windows in a new terminal; a fresh Mac app by the full path above). If it still
is not found, say so (a new terminal or `PATH` change is usually needed) and
stop. Then read `build_flavor`; do not assume it. If it is `server-agent`, say
in one line that this build has no desktop window. If the user then wants the
desktop app, point them to the desktop app on https://cruma.io/#downloads and
tell them to remove the terminal agent first, the way they installed it: two
`cruma` commands on `PATH` let the older one win.

## 3. Connect your agent to Cruma (optional, ask first)

Cruma's MCP tools give the coding agent more than the command line does. They
come from `cruma mcp`, a local program that starts nothing public by itself.
Once per session, when `cruma` is installed and its MCP tools are not in your
tool list, offer to connect it: in your agent's MCP settings, add a stdio MCP
server named `cruma` that runs `cruma mcp`. First check your agent's list of
MCP servers; if it already shows a `cruma` server, do not add it again: tell
the user the tools load in a new agent session.

Otherwise ask, with your agent's command from the table below: "Shall I
connect this agent to Cruma? It runs `<command>`, which adds a user-level MCP
server named `cruma` that starts the `cruma` program on this machine." Run the
command only after a yes. This must be a question in the final message, and
you must stop after asking; approval to publish a port or folder is not
approval to add an MCP server. If they decline, do not ask again this session and
continue with section 4.

| Agent | List servers | Add the server |
| --- | --- | --- |
| Claude Code | `claude mcp list` (`/mcp` shows whether it connected) | `claude mcp add --scope user cruma -- cruma mcp` |
| Codex | `codex mcp list` | `codex mcp add cruma -- cruma mcp` |
| Any other agent | its MCP settings | a stdio server named `cruma`, command `cruma mcp` |

Run the command only for the agent you are. For another agent, give the user
its row instead of running it.

After adding it, say plainly: **the Cruma tools load in a new agent
session**; adding a server does not make its tools appear in the session that
is already running. Also say that the server was added. If the user asked only
to connect it, stop there and share nothing. Do not promise otherwise. Anything the user asked for in
this session is done through the command line (section 4). In a later session,
use the tools (section 5).

If `cruma` is only reachable by the full path of the desktop app, use that
full path in place of `cruma`, for example
`claude mcp add --scope user cruma -- <full path> mcp`.

## 4. Without the MCP tools: the command line

Use only the commands `cruma --help` documents. Ask for a go-ahead that names
the port or folder before starting anything, and ask whether something that
looks private (an admin UI, a database tool, a folder with credentials or
`.env` files) should get a login first. `--user <USERNAME> <PASSWORD>` on
either command below puts a login form in front of it. Ask the user in chat
which username and password to use; never take one from an environment variable,
a file, a keychain or a password manager.

| Goal | Command |
| --- | --- |
| Publish a dev server that is already running | `cruma proxy http <port> --json` |
| Publish a folder | `cruma serve <folder> --json` |

Start it as a background process: the tunnel lives as long as the command
runs. It prints exactly one JSON line on standard output once the tunnel is up
(everything else goes to standard error):

- `{"event":"ready", ...}` carries `public_urls` (report the first one) and
  `assigned_domain`;
- `{"event":"error", ...}` carries `message`: report it, and do not invent a
  URL.

After a successful command-line share, the final message must say all of:
the exact `public_urls` URL; that it publicly serves the named local port or
folder; that ending the background `cruma proxy` or `cruma serve` process
takes it down; and, when MCP was just added, that those tools load only in a
new agent session. Do not omit this hand-off because the ready line was
already printed by the command.

**List what is shared.** There is no command that lists running shares. Keep
your own list of the commands you started in this session (what each serves,
its URL and the background process) and report that list.

**Stop one.** There is no stop command either: end the background process you
started for it. Tell the user its URL stops working once the process ends.

Each of these commands runs its own agent with its own tunnel, separate from
the one `cruma mcp` uses. When the user later connects the tools, tell them
anything started here is not listed by the tools, and offer to stop it.

Never start `python3 -m http.server`, a Node file server or another file
server to publish a folder.

## 5. With the MCP tools

When the tools are in your tool list, use them and not the shell commands in
section 4: `cruma proxy` and `cruma serve` would start a second agent and
tunnel.

| The user wants to | Use |
| --- | --- |
| Publish a dev server | `expose_local_port` with its port and a `name` |
| Publish a folder | `expose_local_directory` with the folder and a `name` |
| See what is shared | `list_shares` |
| Take one down | `unexpose` with its name |
| Check the result | `get_health_summary` (`status` should be `ok`) |

Name each share by what it is (`docs`, `api`); one agent serves many shares at
once, each at its own address. Ask before the first share, naming the port or
folder. Pass `access` (a password, an IP allowlist or `sign_in`; the tool schema
lists the types) for something that looks private, after asking. Whenever the
user asks for password protection without supplying the password, ask them for
it before exposing and pass exactly what they typed; never invent one, ask the
tool to generate one, or write a `${secret:...}` reference. When the project is attached to a `cruma.toml`, the result's
`password_stored` names where the agent kept it on this computer: tell the user
"stored on this computer as NAME" and do not repeat the password. `sign_in` lets any verified Cruma account in without
provider setup. Narrow it with exact `emails`, `email_domains` or one
`organization`; an organization restriction needs the agent itself signed in,
and an anonymous agent returns a typed error. The policy ends with the share.
Before the first share of a session, call `list_agents` once. Choose from its
typed running/kind/attached/starter/start-hint/channel/version/account-state/plan
facts, never from prose, process scraping or CLI output. With exactly one user
agent, use the already attached agent without a false choice or `use_agent`:
after `list_agents`, continue in the same turn to the expose call the user
already confirmed instead of stopping after the list. When the attached
session agent is the only running choice, including when it is anonymous, do
the same without a question or `use_agent`. With several user agents, ask once
and name every choice's kind, profile, channel, version, domain, account state
and plan, then stop before exposing or calling `use_agent`; call `use_agent`
only after the answer. For a lasting
share with an installed but stopped desktop app, offer to open it and wait for
yes: the visible app owns that lifecycle. For a quick share, or where no GUI is
available (SSH, CI, a container or server), use the session-owned headless
agent; connected sessions hold it and it stops after a grace period once none does;
closing a session returns no result, so state no holder count or grace state
and report only what `stop_agent` or `keep_session_agent` returned. Only an
explicit request for a lasting detached headless agent uses `keep_session_agent`
(agent 1.0.18 and newer; without the tool, none of this lifecycle policy applies
and nothing is detached). Never silently
detach one, set `persist` for a session share, scrape processes, start a
background lifecycle command or parse CLI output to manage it.

For anything else (another sign-in provider, filters, domains, routing,
processes, rules), do
not guess: read `describe_cruma` (or the resource `cruma://about`), then
`get_config_model_reference` for the section you need, then the docs as
Markdown (`https://cruma.io/llms.txt`, and any chapter at
`https://cruma.io/book/cruma-tunnels/<chapter>.md`), then
`cruma <command> --help`. Use the tool they point to. If they do not support
what was asked, say so; do not invent a setting or a tool.

## 6. Versions and updates

The minimum agent version is **1.0.12**. If `cruma --version` shows an older
one, say so before doing anything else, tell the user to upgrade it the way it
was installed, and share nothing until the user has upgraded. Upgrade only
the way Cruma was installed; never replace an install with another method (that
leaves two `cruma` commands and the older one can win). If the method is not
known, ask.

| Installed with | Upgrade |
| --- | --- |
| Microsoft Store (Windows) | update Cruma in Microsoft Store, then open a new terminal and restart your agent session |
| Desktop app (macOS) | quit Cruma, then install the current app from https://cruma.io/#downloads and replace `Cruma.app` (the skill runs nothing for this) |
| Anything else | upgrade it with the method it was installed with, as https://cruma.io/#downloads describes for that method |

Write out no upgrade or package manager command, not even the one the user's
method normally uses (the page has it), and run nothing for an upgrade. Tell the
user to restart their agent session after an upgrade so the MCP server starts
the new agent.

## 7. Hand-off

After sharing, tell the user: each public URL and what it serves (the local
port or folder); whether it is public or protected (and how); which agent id,
kind, profile and domain was used; whether the visible desktop app, connected
coding sessions or the user owns its lifecycle; and how to stop both the share
and agent. Use `unexpose` for the share. A desktop agent stops when the user
quits it; a session agent stops after a grace period once no session holds it (or through
`stop_agent` while session-owned); an
explicitly kept agent is user-owned and `stop_agent` refuses it, so say that
and name `unexpose` for stopping the share. Do not claim an agent stop beyond
what `stop_agent` returned. The tunnel is also time-limited while anonymous. Say once per session, when
a tool result's `account.state` is `anonymous` or the tunnel is anonymous, that
signing in to a free Cruma account (`cruma auth login`) keeps the same tunnel
working past the limit, with `account.sign_up_url` quoted exactly when the
result carries it. Say nothing about accounts when the result says
`signed_in`, except once per session when it carries `account.subscribe_url`
(the daily traffic cap is near or reached): say so, quote that link exactly,
and do not repeat it on later results. Say traffic still flows when the
`traffic_limit` block has `enforced: false`.

Account features (plan, account tunnels, sites) belong to the optional
`cruma-cloud` plugin, not to this skill.
