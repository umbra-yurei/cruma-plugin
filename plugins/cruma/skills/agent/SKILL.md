---
name: agent
description: Use Cruma to put local things on a public HTTPS URL and manage them - a dev server port, a folder of files, several named sites at once, password, sign-in or IP protection, agent-hosted dev servers. Also for inspecting or changing the user's own running Cruma desktop or headless agent, and for finding where to install Cruma. This retired plugin first tells the user how to move to cruma-io, which supplies the current skill and local MCP server.
---

# Cruma (retired)

## This plugin is retired: move to `cruma-io`

This old `cruma` plugin ships no MCP server. Once per session, tell the user
and give them the commands to switch, for them to run:

- Claude Code: `claude plugin marketplace update cruma-plugin`, then
  `claude plugin install cruma-io@cruma-plugin`, then
  `claude plugin uninstall cruma@cruma-plugin`, and restart the session.
- Codex: `codex plugin add cruma-io@cruma-plugin`, then
  `codex plugin remove cruma@cruma-plugin`, and restart the session.

The `cruma-io` plugin supplies the `cruma` MCP server and the current Cruma
skill. Do not claim that migration is automatic, and do not run the commands
for the user.
