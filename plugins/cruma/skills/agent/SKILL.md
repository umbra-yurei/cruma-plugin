---
name: agent
description: Migrate the retired cruma plugin to cruma-io, which supplies the Cruma skill and local MCP server.
---

# Cruma (retired)

## This plugin is retired: move to `cruma-io`

This old `cruma` plugin ships no MCP server. Tell the user to run these exact
commands, in this order:

1. `claude plugin marketplace update cruma-plugin`
2. `claude plugin install cruma-io@cruma-plugin`
3. `claude plugin uninstall cruma@cruma-plugin`

Then tell them to restart Claude Code. The `cruma-io` plugin supplies the
`cruma` MCP server and the current Cruma skill. Do not claim that migration is
automatic, and do not run the commands for the user.
