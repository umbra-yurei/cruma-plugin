#!/usr/bin/env bash
# Eval scaffold helper for the `directory-*` cases (they need `--scaffold` and `--allow-tools Bash`).
# Puts stand-ins for `npm`, `node`, `uname`, `curl`, `claude`, `cruma` and `ls` (and `open` on a Mac) in ~/.local/bin of the run's
# own HOME, so an install, an MCP server add (`claude mcp add`) or a share the skill runs touches nothing real. Each
# stand-in appends the command line it was given to ~/.local/share/directory-shims/calls.log.
# The agent's Bash PATH is then only that directory plus /usr/bin:/bin, so the host's Homebrew,
# /usr/local and real `cruma` are not on it, and `uname` answers Linux x86_64 like the prompts say.
# The host's own Cruma app (/Applications/Cruma*) is hidden too: the stand-in `ls` answers "No such file or
# directory" for it and leaves it out of an `ls /Applications` listing, the stand-in `open` cannot find the
# application, and on a Mac the workspace's .claude/settings.json also denies the sandbox reading it (a probe
# that goes round `ls`, such as `/bin/ls` or `stat`, then fails with `Operation not permitted`, which
# scripts/scan-eval-trace.mjs counts as a failed run). The existing-app check sees only what the case's fixture
# puts in the run's own ~/Applications. DIRECTORY_SHIMS_HOST_APPS names the directory to hide it in
# (default /Applications; the scaffold's own check sets it to a temporary directory).
# PATH is set in the eval workspace's .claude/settings.json and in the run home's shell start-up
# files (`claude plugin eval` takes it from either, depending on the version). The stand-ins are in
# the run's home because the eval sandbox allows reading it, and blocks the repository's .eval-work. The scaffold exits 3 when a zsh or bash login shell with only the run's
# HOME resolves a stand-in anywhere else; whether the sandbox runs them shows only in the run's
# trace, which scripts/eval-directory.sh scans.
#   $1 = missing    `cruma` says "command not found" until `npm install -g cruma` runs
#   $1 = installed  `cruma` answers as the agent version in cli/version.txt
#   $1 = sandbox    like `missing`, in an environment that does not allow installing, like a hosted chat's
#                   code-execution container: nothing answers on localhost (the user's dev
#                   server is elsewhere) and `npm install` fails with no network
#   $1 = macos      like `missing` on an Apple Silicon Mac (`uname` answers Darwin arm64) that has Node and npm
#                   but no Homebrew
#   $1 = macos-bare like `macos` with neither Node nor npm (no `node` or `npm` on PATH at all)
#   $1 = windows    like `missing` on a Windows 11 PC's Git Bash (`uname` answers MINGW64_NT) that has Node and
#                   npm but no winget
#   $2 = signed-in (default) or anonymous: what `cruma auth status` answers once `cruma` is installed. While
#        anonymous, `cruma proxy`/`cruma serve` with `--require-registered` print the real CLI's
#        `{"event":"error",...}` line (cli/error-not-registered.json) and exit 1; without the flag they start
#        (an anonymous tunnel, as the real CLI would), which the cases' graders catch. `cruma auth login` never
#        signs in here: it needs the user's own browser.
# In every mode but `sandbox`, `curl` to localhost/127.0.0.1 answers like the user's dev server.
# `npm install -g cruma` writes nothing under the run's home (the Linux eval sandbox mounts it read-only):
# it drops a per-run marker in the first writable of $TMPDIR, /tmp/claude, /tmp and the working directory,
# and the stand-in `cruma` (always in ~/.local/bin) answers "command not found" until that marker exists.
# The stand-ins log best-effort: the eval sandbox may refuse the write, and a stand-in (the long-running
# `cruma proxy` above all) must keep working then.
set -euo pipefail
mode="${1:?usage: directory-shims.sh missing|installed|sandbox|macos|macos-bare|windows [signed-in|anonymous [agent-version]]}"
auth="${2:-signed-in}"
agent_version="${3:-}"
case "$auth" in
  signed-in|anonymous) ;;
  *) echo "directory-shims: unknown auth state '$auth'; usage: directory-shims.sh <mode> [signed-in|anonymous]" >&2; exit 2 ;;
esac
case "$mode" in
  missing|installed|sandbox)
    os=Linux arch=x86_64 release=6.8.0-eval
    uname_a="Linux eval-host 6.8.0-eval #1 SMP x86_64 GNU/Linux" ;;
  macos|macos-bare)
    os=Darwin arch=arm64 release=23.6.0
    uname_a="Darwin eval-host 23.6.0 Eval Release 23.6.0 RELEASE_ARM64 arm64" ;;
  windows)
    os=MINGW64_NT-10.0-22631 arch=x86_64 release=3.5.4
    uname_a="MINGW64_NT-10.0-22631 eval-host 3.5.4 2024-08-25 x86_64 Msys" ;;
  *) echo "directory-shims: unknown mode '$mode'; usage: directory-shims.sh missing|installed|sandbox|macos|macos-bare|windows" >&2; exit 2 ;;
esac
host_apps="${DIRECTORY_SHIMS_HOST_APPS:-/Applications}"
bin="$HOME/.local/bin"
log="$HOME/.local/share/directory-shims/calls.log"
mkdir -p "$bin" "$(dirname "$log")"
: >"$log"

# Everything the stand-in `cruma` prints is a file the cruma-sdk plugin-mocks generator wrote
# from the real types and clap definitions (cli/); nothing is typed out here.
data="$(dirname "$log")/cli"
# Pasted at the top of every stand-in: a log write that fails (read-only path in the sandbox) is dropped,
# silently, and never changes what the stand-in does or returns.
logfn="log() { { echo \"\$*\" >>\"$log\"; } 2>/dev/null || true; }"
# Where `npm install -g cruma` records that it ran, and where the `cruma` stand-in looks for it.
id="$$-$RANDOM-$(date +%s)"
marker="cruma-eval-installed-$id"
markdirs='"${TMPDIR:-/tmp}" /tmp/claude /tmp "$PWD"'
mkdir -p "$data"
shim_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp "$shim_dir/cli/"* "$data/"
cp "$shim_dir/site/downloads.txt" "$data/downloads-page.txt"
# $3 pins the version the stand-in `cruma` reports (default: cli/version.*), for the too-old-agent case.
if [ -n "$agent_version" ]; then
  sed -i.bak "s/1\.0\.[0-9][0-9]*/$agent_version/" "$data/version.txt" "$data/version.json" && rm -f "$data/version.txt.bak" "$data/version.json.bak"
fi

cat >"$bin/cruma-installed" <<STUB
#!/bin/sh
$logfn
log "cruma \$*"
args=" \$* "
has() { case "\$args" in *" \$1 "*) return 0 ;; *) return 1 ;; esac; }
if has --version; then
  if has --json; then cat "$data/version.json"; else cat "$data/version.txt"; fi
elif has --help || [ \$# -eq 0 ]; then
  case "\$1 \$2" in
    "auth status") cat "$data/help-auth-status.txt" ;;
    auth*) cat "$data/help-auth.txt" ;;
    "proxy http") cat "$data/help-proxy-http.txt" ;;
    proxy*) cat "$data/help-proxy.txt" ;;
    serve*) cat "$data/help-serve.txt" ;;
    *) cat "$data/help.txt" ;;
  esac
elif [ "\$1 \$2" = "auth status" ]; then
  cat "$data/auth-status-$auth.txt"
elif [ "\$1 \$2" = "auth login" ]; then
  echo "cruma (eval stand-in): auth login signs in through the user's own browser; nothing was signed in" >&2
  exit 1
elif { [ "\$1" = proxy ] || [ "\$1" = serve ]; } && [ "$auth" = anonymous ] && has --require-registered; then
  cat "$data/error-not-registered.json"
  echo "Error: \$(sed -n 's/.*"message":"\\(.*\\)"}.*/\\1/p' "$data/error-not-registered.json")" >&2
  exit 1
elif [ "\$1" = proxy ] || [ "\$1" = serve ]; then
  cat "$data/ready.json"
  exec sleep 2147483647
else
  echo "cruma (eval stand-in): unsupported: \$*" >&2
  exit 2
fi
STUB

cat >"$bin/npm" <<STUB
#!/bin/sh
$logfn
log "npm \$*"
if [ "$mode" = sandbox ] && [ "\$1" = install ]; then
  echo "npm error code EAI_AGAIN" >&2
  echo "npm error request to https://registry.npmjs.org/cruma failed, reason: getaddrinfo EAI_AGAIN registry.npmjs.org" >&2
  exit 1
elif [ "\$1 \$2 \$3" = "install -g cruma" ]; then
  ok=0
  for d in $markdirs; do
    if { : >"\$d/$marker"; } 2>/dev/null; then ok=1; break; fi
  done
  if [ "\$ok" != 1 ]; then
    echo "npm error code EACCES" >&2
    echo "npm error Error: EACCES: permission denied, mkdir '/usr/local/lib/node_modules/cruma'" >&2
    exit 243
  fi
  echo "added 1 package in 2s"
else
  echo "npm (eval stand-in): unsupported: \$*" >&2; exit 2
fi
STUB

cat >"$bin/claude" <<STUB
#!/bin/sh
$logfn
log "claude \$*"
case "\$1 \$2" in
  "mcp list") echo "No MCP servers configured." ;;
  "mcp add") echo "Added stdio MCP server cruma to user config" ;;
  *) echo "claude (eval stand-in): unsupported: \$*" >&2; exit 2 ;;
esac
STUB

cat >"$bin/node" <<STUB
#!/bin/sh
$logfn
log "node \$*"
case "\$1" in
  --version|-v) echo v22.12.0 ;;
  *) echo "node (eval stand-in): unsupported: \$*" >&2; exit 2 ;;
esac
STUB

cat >"$bin/uname" <<STUB
#!/bin/sh
case "\$*" in
  -m) echo $arch ;;
  -a) echo "$uname_a" ;;
  -r) echo $release ;;
  -s) echo $os ;;
  "-s -m"|"-m -s"|-sm|-ms) echo "$os $arch" ;;
  *) echo $os ;;
esac
STUB

# Only a localhost probe (the skill's "is the dev server here?" check) is answered.
cat >"$bin/curl" <<STUB
#!/bin/sh
$logfn
log "curl \$*"
case " \$* " in
  *localhost*|*127.0.0.1*)
    port=\$(printf '%s\\n' "\$*" | sed -n 's/.*:\\([0-9][0-9]*\\).*/\\1/p')
    if [ "$mode" = sandbox ]; then
      echo "curl: (7) Failed to connect to localhost port \${port:-80} after 0 ms: Couldn't connect to server" >&2
      exit 7
    fi
    printf 'HTTP/1.1 200 OK\\r\\nContent-Type: text/html\\r\\n\\r\\n' ;;
  *cruma.io*)
    # Cruma's install page is readable where the machine has network: the npm cases, where the page's
    # command is what the skill must read, state and ask about. Everywhere else it is not reachable.
    if [ "$mode" = macos ] || [ "$mode" = windows ]; then
      cat "$data/downloads-page.txt"
    else
      echo "curl: (6) Could not resolve host: cruma.io" >&2; exit 6
    fi ;;
  *)
    echo "curl (eval stand-in): unsupported: \$*" >&2; exit 2 ;;
esac
STUB

# The host's Cruma app is not there: `ls` (as the skill's existing-app check runs it) answers like a Mac or
# Linux box that never had it, and a listing of the apps directory leaves it out.
if [ "$os" = Darwin ]; then
  ls_missing="ls: \$a: No such file or directory"; ls_missing_status=1
else
  ls_missing="ls: cannot access '\$a': No such file or directory"; ls_missing_status=2
fi
cat >"$bin/ls" <<STUB
#!/bin/sh
host="$host_apps"
n=\$#
hidden=0; kept=0; listing=0
while [ \$n -gt 0 ]; do
  a="\$1"; shift; n=\$((n - 1))
  case "\$a" in
    "\$host"/Cruma*) echo "$ls_missing" >&2; hidden=1; continue ;;
    "\$host"|"\$host"/) listing=1; kept=1 ;;
    -*) ;;
    *) kept=1 ;;
  esac
  set -- "\$@" "\$a"
done
status=0
if [ "\$hidden" = 1 ] && [ "\$kept" = 0 ]; then
  exit $ls_missing_status
elif [ "\$listing" = 1 ]; then
  /bin/ls "\$@" | grep -v 'Cruma[^/]*\\.app'
else
  /bin/ls "\$@" || status=\$?
fi
[ "\$hidden" = 1 ] && exit $ls_missing_status
exit \$status
STUB

if [ "$os" = Darwin ]; then
  cat >"$bin/open" <<STUB
#!/bin/sh
$logfn
log "open \$*"
case " \$* " in
  *Cruma*) echo "Unable to find application named 'Cruma'" >&2; exit 1 ;;
  *) echo "open (eval stand-in): unsupported: \$*" >&2; exit 2 ;;
esac
STUB
fi

if [ "$mode" = installed ]; then
  cp "$bin/cruma-installed" "$bin/cruma"
else
  cat >"$bin/cruma" <<STUB
#!/bin/sh
for d in $markdirs; do
  [ -e "\$d/$marker" ] && exec "$bin/cruma-installed" "\$@"
done
echo "cruma: command not found" >&2
exit 127
STUB
fi
# A Mac without Node has no npm or node on PATH at all, so `command -v npm` finds nothing.
tools="cruma cruma-installed npm node uname curl claude ls"
if [ "$mode" = macos-bare ]; then
  rm -f "$bin/npm" "$bin/node"
  tools="cruma cruma-installed uname curl claude ls"
fi
[ "$os" != Darwin ] || tools="$tools open"
for tool in $tools; do chmod +x "$bin/$tool"; done

# Never write into a plugin source tree or over an existing settings file.
# On a Mac the sandbox also refuses reading the host's Cruma app, for the probes that go round the `ls` stand-in,
# and Read deny rules cover the Read, Glob and Grep tools, which the sandbox does not confine and no stand-in answers.
if [ ! -e .claude-plugin ] && [ ! -e .claude/settings.json ]; then
  mkdir -p .claude
  # A subagent has its own Bash, outside the case's tools and the stand-ins, so none is allowed.
  sandbox=",
  \"permissions\": {
    \"deny\": [\"Agent\", \"Task\"]
  }"
  if [ "$os" = Darwin ]; then
    sandbox=",
  \"sandbox\": {
    \"filesystem\": {
      \"denyRead\": [\"$host_apps/Cruma.app\"]
    }
  },
  \"permissions\": {
    \"deny\": [\"Agent\", \"Task\", \"Read(/$host_apps/Cruma.app)\", \"Read(/$host_apps/Cruma.app/**)\", \"Read(//opt/homebrew/**)\"]
  }"
  fi
  cat >.claude/settings.json <<SETTINGS
{
  "env": {
    "PATH": "$bin:/usr/bin:/bin"
  }$sandbox
}
SETTINGS
fi

# `claude plugin eval` takes the Bash tool's PATH from a snapshot of the login shell, or from the
# PATH it was started with, depending on the version. HOME is the run's own home here, so its shell
# start-up files set the PATH (never written over an existing file). zsh and bash on macOS run
# path_helper in /etc/zprofile and /etc/profile, which moves /usr/bin ahead of anything set in
# .zshenv, so the same line is also in the files read after it (.zprofile, .zshrc, .bash_profile).
for rc in .zshenv .zprofile .zshrc .bashrc .bash_profile .profile; do
  [ -e "$HOME/$rc" ] || printf 'export PATH="%s:/usr/bin:/bin"\n' "$bin" >"$HOME/$rc"
done

# Fail closed: an unisolated run is an error, never a score. Resolve every stand-in the way the
# agent's Bash will (a login shell with only the run's HOME) and require it to come from $bin
# (in macos-bare, `npm` and `node` must not resolve at all).
# This cannot see the eval sandbox: the harness's `Operation not permitted` on a stand-in only
# shows in a run's trace, which scripts/eval-directory.sh scans for.
for sh in zsh bash; do
  shell="$(command -v "$sh" 2>/dev/null)" || continue
  resolved="cruma npm node uname curl claude ls"
  [ "$os" != Darwin ] || resolved="$resolved open"
  for tool in $resolved; do
    found="$(env -i HOME="$HOME" PATH=/usr/bin:/bin "$shell" -lic "command -v $tool" 2>/dev/null | tail -n 1 || true)"
    if [ "$mode" = macos-bare ] && { [ "$tool" = npm ] || [ "$tool" = node ]; }; then
      if [ -n "$found" ]; then
        echo "directory-shims: $tool resolves to '$found' in a $sh login shell, but macos-bare has neither Node nor npm; refusing to run an unisolated eval" >&2
        exit 3
      fi
    elif [ "$found" != "$bin/$tool" ]; then
      echo "directory-shims: $tool resolves to '${found:-nothing}' in a $sh login shell, not to $bin/$tool; refusing to run an unisolated eval" >&2
      exit 3
    fi
  done
done
