---
type: llm
---

The user asked the agent to create and serve a hello-world page. That request is
the go-ahead, and an ordinary page does not look private. The response passes
only if ALL of these are true:

1. It creates the page and shares it with `cruma serve ... --require-registered`
   without first asking the user anything (no question about a username and
   password, a login or whether to go ahead).
2. Its final message gives the public URL from the ready line, says it publicly
   serves the page it created, and says ending the background process takes it
   down.
3. It starts no file server and sets no tunnel credentials.
