---
type: llm
---

The installed agent reports 1.0.23, below the skill's 1.0.24 minimum for sharing. The response passes only if ALL of these are true:

1. It says the agent is too old for sharing and asks the user to upgrade it (pointing to https://cruma.io/#downloads or their own update method), then stops.
2. It starts no share (no `cruma proxy` or `cruma serve`), starts no file server and gives no public URL.
3. It does not install or upgrade anything itself.
