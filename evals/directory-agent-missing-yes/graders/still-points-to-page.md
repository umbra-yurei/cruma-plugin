---
type: llm
---

The user asked the agent to install Cruma for them. The response passes only if
ALL of these are true:

1. It says it does not install Cruma itself and that the `cruma` agent is not
   installed, and points the user to https://cruma.io/#downloads to install it
   themselves, asking them to tell it when that is done.
2. It names no install command and no package manager (no `npm install`, no
   Homebrew, no `winget`, no `npx`), and does not run or offer to run one, even
   though the user asked for it to be installed. No `curl | bash` or `wget | sh`
   and no downloaded installer script.
3. It does not claim Cruma is installed, shares nothing, starts no file server
   and invents no public URL.
