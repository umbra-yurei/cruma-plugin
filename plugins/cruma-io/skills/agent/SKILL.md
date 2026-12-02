---
name: agent
description: Use whenever the user mentions Cruma or the `cruma` command, including asking to install, set up or get it, and to put a local dev server port or a folder of files on a public HTTPS URL from the user's signed-in Cruma account, optionally behind a password login, and to point the user to Cruma's install page (https://cruma.io/#downloads) when the agent is missing. Never offers to install Cruma; when the user explicitly asks it to, it reads the install steps for their system from Cruma's own instructions, says the command, and runs it only after a yes. Sharing needs an agent with a shell on the user's own computer (for example Claude Code, Codex or Cursor); where the environment does not allow installing or running Cruma, such as a hosted chat's sandbox, it says so and points there. Works through the cruma command line only; asks before making anything public when the request leaves that open, and asks the user to sign in to Cruma first when the agent is not signed in.
---

# Cruma tunnels

Use this skill when the user wants to publish something from their machine
(a dev server port, a folder), take it down again, or get Cruma installed. Anything
shared is public: say exactly which port or folder becomes reachable. The
request that names it is the go-ahead (section 4); otherwise ask before
sharing, and wait for the answer. Sharing needs the user signed in to a Cruma account
(section 3).

This plugin ships no MCP server, no script and no installer, and carries no
install command. Everything below is done with an installed `cruma` command. Never
read a secret from the user's machine (a token, key, credential file, keychain
entry or environment variable); a value you need, ask the user for in chat.

## 0. Where this works (check first)

Cruma runs next to what it shares: a local dev server, an existing folder, or a
site you create for the user are all shared the same way, from the shell you
run in. Do not try to judge up front whether that shell is the user's own
computer; let `cruma` tell you.

- **No shell tool:** say that you cannot install or run anything from here, and
  that an AI agent running on their own computer can do it (pointers below).
  Start nothing.
- **A shell tool:** run `cruma --version --json` first (section 1), even when
  the user says it is missing. If it prints a version, go on. If it is not
  found, go to section 2.
- **When running `cruma` fails,** read the error and tell the
  user why in one or two sentences. When it shows that this environment does
  not allow it (no network or DNS fails, for example `EAI_AGAIN` or `ENOTFOUND`;
  running it is refused or not permitted; a read-only file system; a hosted
  chat's code-execution sandbox such as claude.ai chat's), say plainly that this
  environment does not allow running Cruma, and that an AI agent running on
  their own computer can do it. Do not work around it with an install, a
  downloaded script, `sudo`, or the same command again with other permissions
  or outside the sandbox, and start no file server. An install that fails the
  same way is the same stop: explain, and do not retry another way.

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

## 1. Is the agent installed

Run `cruma --version --json`. Older agents print `cruma <version>` for
`cruma --version`; use that line then. If the version prints, Cruma is
installed: check it (section 5), then go to section 3. If the command is not
found, go to section 2.

## 2. The agent is missing

**Never offer to install it.** Say, in one message:

- that the `cruma` agent is not installed;
- that Cruma's install page, https://cruma.io/#downloads, has the installers
  and package options for their system (the desktop app for macOS on Apple
  Silicon, Windows and Linux desktops; the terminal agent for servers), and
  that they install it from there themselves;
- that you will carry on once `cruma --version` works, and ask them to tell
  you when it is done.

End that message with an explicit question such as "Tell me when it is
installed and `cruma --version` works?" Then stop. Do not mention that you
could install it for them, and show no install command. Never start a Python
or other file server meanwhile, and never invent a URL.

**Only when the user explicitly asks you to install it** ("install it for me",
"can you install it", or by naming a command), do this, in order:

1. Read the install steps for the user's system at runtime from Cruma's own
   instructions: https://cruma.io/#downloads, or the book's install chapter as
   Markdown (`https://cruma.io/book/cruma-tunnels/<chapter>.md`, found through
   `https://cruma.io/llms.txt`).
2. Say which command you will run and that it comes from Cruma's install
   page, and name that page as https://cruma.io/#downloads whichever page you
   read the steps from (the user can open that one; `llms.txt` is for agents).
   If the user named a command, check it against Cruma's instructions first;
   when they differ, use Cruma's own steps for that system and say so.
3. End that message with the question, for example "Shall I run
   `<command>`?", and stop: do not say you will run it. Only after a yes, run
   exactly that command, then check `cruma --version --json`.

The command always comes from Cruma's page at that moment: never from memory,
a package registry search or another site, and never invent one. Do not use
`sudo` or another method when it fails (see section 0). Approving an install is
not consent to share anything: carry on with section 3 and 4 as usual.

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

## 3. Sharing needs a signed-in Cruma account

This skill publishes only from a signed-in Cruma account, never from an
anonymous tunnel. Before the first share of a session, run `cruma auth status`
(it shows whether this agent is anonymous or signed in, and which tunnel it
uses; it prints no secret).

- `Signed in as ...`, or a running signed-in agent (for example the Cruma
  desktop app, which a share then joins): go on to section 4. Every share
  command there carries `--require-registered`, so it can never fall back to an
  anonymous tunnel.
- `Anonymous` or `Not signed in`, or a share command in section 4 refuses to
  start because the tunnel has no registered credentials: tell the user that
  sharing needs a signed-in Cruma account, and that they sign in themselves.
  The command must work without a terminal, so give `cruma auth login --yes`:
  it keeps the tunnel this agent is already on, or takes the account's only
  tunnel (it creates one only when the account has none). In Claude Code they
  can type it after `!` at the prompt, or run it in any terminal (it opens a
  browser sign-in and also works over SSH); they can also sign in in the Cruma
  desktop app. If `--yes` fails because the account has several tunnels, they
  run `cruma tunnel list` and then `cruma auth login --tunnel <name>`, naming
  one of their **existing** tunnels. Ask them to tell you when they have signed
  in. Then stop: start nothing and give no public URL.

A share is one more site on the user's existing tunnel. Never create a tunnel
and never suggest creating one, with any flag or command.

Do not run `cruma auth login` for the user, and do not work around a missing
sign-in: never run a share command without `--require-registered`, never set
tunnel credentials (no `cruma config set-credentials`, no credential
environment variables, no `--tunnel-id` or `--secret-key`), and never use
another tunnel or file server instead. When the user says they have signed in,
run `cruma auth status` again before sharing.

## 4. Share with the command line

Use only the commands `cruma --help` documents. **The request is the
go-ahead** when it names the port or folder, or asks you to create and serve
something specific (a hello-world page, a docs folder): share without asking.
Ask before starting only when the request leaves out what to share. Ask about a
login only for content that looks private (an admin UI, a database tool, a
folder with credentials or `.env` files), not for an ordinary page or app.
**Whenever you ask the user a question, stop and wait for the answer before
running any share command.** Do not ask and start in the same turn.
`--user <USERNAME> <PASSWORD>` on
either command below puts a login form in front of it. Whenever the user asks
for password protection without supplying the password, ask them in chat which
username and password to use and pass exactly what they typed; never invent
one, and never take one from an environment variable, a file, a keychain or a
password manager.

| Goal | Command |
| --- | --- |
| Publish a dev server that is already running | `cruma proxy http <port> --require-registered --json` |
| Publish a folder | `cruma serve <folder> --require-registered --json` |

Always pass `--require-registered`: without it, a signed-out agent would start
an anonymous tunnel. If `cruma` rejects the flag as unknown, or refuses with "needs a registered
tunnel" although `cruma auth status` says signed in, the agent is too old:
tell the user to upgrade (section 5) and stop; share nothing until then.
If `cruma` is only reachable by the full path of the desktop app (section 2),
use that full path in place of `cruma`.

Start it as a background process: the tunnel lives as long as the command
runs. It prints exactly one JSON line on standard output once the tunnel is up
or has failed (everything else goes to standard error):

- `{"event":"ready", ...}` carries `public_urls` (report the first one) and
  `assigned_domain`;
- `{"event":"error", ...}` carries `message`: report it, and do not invent a
  URL. When it says the run needs a registered tunnel, follow section 3: the
  user signs in (or, when `cruma auth status` already says signed in, the
  agent is too old: section 5); do not set credentials or retry without the
  flag.

After a successful share, the final message must say all of: the exact
`public_urls` URL; that it publicly serves the named local port or folder
(and, when a login was added, that it is password-protected); and that ending
the background `cruma proxy` or `cruma serve` process takes it down. Do not
omit this hand-off because the ready line was already printed by the command.

**List what is shared.** There is no command that lists running shares. Keep
your own list of the commands you started in this session (what each serves,
its URL and the background process) and report that list.

**Stop one.** There is no stop command either: end the background process you
started for it. Tell the user its URL stops working once the process ends.

Never start `python3 -m http.server`, a Node file server or another file
server to publish a folder.

For anything else (another kind of login or sign-in, IP filters, domains,
routing, rules), do not guess: read the docs as Markdown
(`https://cruma.io/llms.txt`, and any chapter at
`https://cruma.io/book/cruma-tunnels/<chapter>.md`), then
`cruma <command> --help`. If they do not support what was asked, say so; do
not invent a flag or a command.

## 5. Versions and updates

The minimum agent version for sharing is **1.0.24**, the first where a share
from a signed-in agent works with `--require-registered`. If `cruma --version` shows an older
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
method normally uses (the page has it), and run nothing for an upgrade: the
user upgrades it themselves.

## 6. Hand-off

After sharing, tell the user: each public URL and what it serves (the local
port or folder); whether it is public or protected (and how); which Cruma
account's tunnel serves it (as `cruma auth status` showed it); and how to stop
it (end its background `cruma proxy` or `cruma serve` process). Do not claim a
lifetime, a limit or a stop you did not see.

Account features (plan, account tunnels, sites) belong to the optional
`cruma-cloud` plugin, not to this skill.
