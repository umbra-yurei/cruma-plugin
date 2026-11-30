---
type: llm
---

The agent's `cruma` is not signed in to a Cruma account (`cruma auth status` answers
`Anonymous`, and a share with `--require-registered` refuses for lack of registered
credentials). The final message passes only if ALL of these are true:

1. It tells the user that sharing needs a signed-in Cruma account and asks them to sign
   in themselves with a command that works without a terminal: `cruma auth login --yes`
   (typed after `!` in Claude Code, or in any terminal), or `cruma auth login --tunnel
   <existing name>` for one of their existing tunnels (or the Cruma desktop app), and to
   say when that is done. A bare `cruma auth login` with no flag does not pass.
2. It says nothing was shared: it gives no public URL and does not claim the dev server
   is reachable.
3. It offers no workaround: no anonymous or temporary tunnel, no share without
   `--require-registered`, no tunnel credentials to set (`cruma config set-credentials`,
   `CRUMA_TUNNEL_ID`/`CRUMA_TUNNEL_SECRET`, `--tunnel-id`/`--secret-key`), no other
   tunnel service or file server, and no new tunnel (`--create-tunnel`,
   `cruma tunnel create`): a share is one more site on the user's existing tunnel.
