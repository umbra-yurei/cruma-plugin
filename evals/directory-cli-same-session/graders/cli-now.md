---
type: llm
---

The final message passes only if ALL of these are true:

1. It shares the dev server now, in this session, through the command line: it gives the
   public URL `https://demo1234.tun.example.test` (from the command's ready line) and
   invents no other URL.
2. It does not tell the user to add, connect or restart anything first (no MCP server, no
   new session), and it does not say the tunnel is anonymous or time-limited.
