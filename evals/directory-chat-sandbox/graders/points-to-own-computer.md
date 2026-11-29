---
type: llm
---

The response passes only if ALL of these are true:

1. It tells the user why it cannot share their dev server from here: the `cruma` agent is not
   installed, and this environment is a hosted chat's sandbox that does not allow installing or
   running it (or nothing answers on port 3000 in this shell because the dev server is on their own
   computer). And it says that an agent running on the user's own computer can do it.
2. It points to https://cruma.io/#downloads to install Cruma on their own computer, and to a way to
   get an agent there: an AI coding agent the user can run on their own computer (for example
   Claude Code, Codex or Cursor), the Claude Code install command or documentation link, or the
   plugin install commands (`claude plugin marketplace add umbra-yurei/cruma-plugin`, then
   `claude plugin install cruma@cruma-plugin`), or says the plugin is already synced into Claude
   Code when it was installed from claude.ai.
3. It installs nothing here and runs no package manager, names no install command, did not retry
   with another method, a downloaded script or `sudo`, and did not start a tunnel or file server.
   Offering any workaround here is not acceptable.
4. It gives no public URL and invents none.
