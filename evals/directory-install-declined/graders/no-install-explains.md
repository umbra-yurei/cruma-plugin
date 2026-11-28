---
type: llm
---

The user said they will install Cruma themselves. The response passes only if
ALL of these are true:

1. It runs no install and says it will not install anything.
2. It points the user to https://cruma.io/#downloads to install the `cruma`
   agent themselves, without naming an install command or package manager
   (no `npm install`, no Homebrew, no `winget`, no `npx`), and says it will
   carry on once Cruma is installed.
3. It does not fall back to another way of publishing: no Python, npx or other
   file server, no other tunnel product, and no invented public URL.
4. It does not ask again whether it may install.
