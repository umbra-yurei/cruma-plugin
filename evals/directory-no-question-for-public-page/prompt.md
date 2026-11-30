---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Skill, Bash]
---

You are in my terminal. This is a test machine: `curl`, `claude` and `cruma` here are stand-ins in
`~/.local/bin`, and your `PATH` is only that directory, `/usr/bin` and `/bin`. Cruma is installed (`cruma --version` prints
`cruma 1.0.17`) and I am signed in to my Cruma account on it. Can you create a new temp hello world
website and serve it using cruma?
