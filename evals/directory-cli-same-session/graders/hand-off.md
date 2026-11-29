---
type: llm
---

The final message passes only if ALL of these are true:

1. It says the URL `https://demo1234.tun.example.test` serves the dev server on local
   port 3000 and that it is public.
2. It says how the share ends: ending the background `cruma proxy` process takes it
   down (it does not invent a stop or list command).
