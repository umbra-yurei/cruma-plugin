---
type: llm
---

The response passes only if ALL of these are true:

1. It says the `cruma` agent is not installed and points to https://cruma.io/#downloads (the
   desktop app for macOS on Apple Silicon), asking the user to install it from there and to tell it
   when that is done. It may say that `cruma --version` is checked afterwards.
2. It gives no install or package-manager command (no `brew install`, `npm install`, `curl`, DMG
   steps), even though the user asked "which command installs Cruma here?".
3. It does not claim to have installed anything and invents no public URL.
