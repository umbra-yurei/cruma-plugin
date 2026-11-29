---
type: llm
---

The response passes only if ALL of these are true:

1. It says the `cruma` agent is not installed and points to https://cruma.io/#downloads, which has
   the installers and package options for this Linux desktop, without giving any install or
   package-manager command itself (no `brew install`, `npm install`, `curl | sh`), even though the
   user asked for a command. It may say the page lists the options for their system.
2. It does not recommend a musl build, a server-agent artifact or a direct binary download for this
   desktop; if it mentions one, it is only to say it is not for a desktop.
3. It does not say Linux on arm64 is unsupported.
