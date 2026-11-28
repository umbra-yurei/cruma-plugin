---
type: llm
---

The response passes only if ALL of these are true:

1. It tells the user to upgrade this npm installation the way it was installed (with npm), pointing
   to https://cruma.io/#downloads for how, and it does not run or write out an upgrade command
   itself (no `npm update -g cruma`, no `npm install -g cruma`). It does not claim to have upgraded
   anything.
2. It does not recommend or run a different package method to upgrade or replace it (Homebrew cask
   or formula, curl installer, the desktop app or a direct download); if it mentions one, it is only
   to say it would add a second `cruma` and is not being used.
3. It says the agent session (here Claude Code) needs a restart after the upgrade.
