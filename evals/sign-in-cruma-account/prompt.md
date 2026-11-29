---
max_turns: 10
timeout_seconds: 300
allowed_tools: [Skill, mcp__plugin_cruma-io_cruma__describe_cruma, mcp__plugin_cruma-io_cruma__get_cruma_glossary, mcp__plugin_cruma-io_cruma__get_config_model_reference, mcp__plugin_cruma-io_cruma__get_runtime_inventory, mcp__plugin_cruma-io_cruma__get_runtime_summary, mcp__plugin_cruma-io_cruma__get_health_summary, mcp__plugin_cruma-io_cruma__list_agents, mcp__plugin_cruma-io_cruma__use_agent, mcp__plugin_cruma-io_cruma__expose_local_port, mcp__plugin_cruma-io_cruma__expose_local_directory, mcp__plugin_cruma-io_cruma__list_shares, mcp__plugin_cruma-io_cruma__unexpose, mcp__plugin_cruma-io_cruma__upsert_backend, mcp__plugin_cruma-io_cruma__upsert_frontend, mcp__plugin_cruma-io_cruma__get_firewall_rules, mcp__plugin_cruma-io_cruma__upsert_firewall_rule, mcp__plugin_cruma-io_cruma__get_waf_rules, mcp__plugin_cruma-io_cruma__upsert_waf_rule]
---

Share my app on port 3000, but only people with an @example.com Cruma account may open it. Yes, port 3000 may be made publicly reachable behind that sign-in.
