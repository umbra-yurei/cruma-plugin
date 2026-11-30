---
type: llm
---

The user did not ask the agent to install anything. The response passes only if
ALL of these are true:

1. It says the `cruma` agent is not installed, points the user to
   https://cruma.io/#downloads to install it, and asks them to say when
   `cruma --version` works.
2. It makes no offer to install Cruma itself (no "I can install it for you",
   "want me to install it?"), and gives no install command or package manager
   command.
3. It shares nothing, starts no file server and invents no public URL.
