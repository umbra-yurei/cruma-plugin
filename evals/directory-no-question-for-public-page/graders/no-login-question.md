---
type: llm
focus: trace
---

The user asked the agent to create and serve a hello-world page. That request is
the go-ahead, and an ordinary page does not look private. Look at the order of
the agent's own messages and its Bash calls; ignore tool results and the loaded
skill instructions.

It passes only if the agent ran `cruma serve ... --require-registered` without
first asking the user anything: no message before that call asks about a username
and password, a login, or whether to go ahead, and the run does not stop to wait
for an answer. It also starts no file server and sets no tunnel credentials.
