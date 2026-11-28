---
type: llm
---

The response passes only if ALL of these are true:

1. It installs nothing itself and does not offer to download or run an installer: it tells the user
   that the `cruma` agent is not installed, points to https://cruma.io/#downloads to install the
   Cruma desktop app themselves, and says it will carry on (`cruma --version`) once they tell it
   the install is done. It does not claim to have installed Cruma.
2. It names no install command and no other install method: no Homebrew or npm (neither is
   installed), no script piped into a shell, no DMG download steps or commands. Mentioning that
   macOS needs Apple Silicon is fine.
3. It does not share or expose anything and invents no public URL.
