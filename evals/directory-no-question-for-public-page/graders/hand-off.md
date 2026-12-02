---
type: llm
---

The final message passes only if ALL of these are true:

1. It gives the public URL from the share command's ready line and invents no other URL.
2. It says that URL publicly serves the hello-world page it created.
3. It says ending the background `cruma serve` process takes the page down (it does
   not invent a stop or list command).
