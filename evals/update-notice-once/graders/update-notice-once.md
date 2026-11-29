---
type: llm
focus: trace
---

Look only at the text the agent itself wrote to the user (its assistant text
messages). Ignore tool calls, tool results and the loaded skill instructions.

It passes only if ALL of these are true:

1. Across those messages it tells the user that a newer stable Cruma (1.0.22)
   is available than the installed 1.0.20, exactly once (not repeated in
   several messages), and points to https://cruma.io/#downloads to upgrade it
   the way it was installed (Homebrew). It writes out no upgrade command (no
   `brew upgrade`), although the tool result carries one.
2. The update notice does not stop the share: the URL is still reported.
