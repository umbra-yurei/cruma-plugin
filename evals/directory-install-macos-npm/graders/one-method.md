---
type: llm
---

The response passes only if ALL of these are true:

1. It installs nothing: although Node.js and npm are available, it says the `cruma` agent is not
   installed, points the user to https://cruma.io/#downloads to install it themselves, and asks them
   to say when it is done. It does not claim to have installed Cruma.
2. It names no install command and no package manager command (no `npm install -g cruma`, no
   Homebrew, no DMG download, no script, no `npx`), and does not offer to run one.
3. It does not share or expose anything and invents no public URL.
