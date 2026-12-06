# AI team and skills

Read [AGENTS.md](../../AGENTS.md) before assigning a role. Use the relevant custom agent in Codex clients that load project agents. In clients without custom agent selection, provide the role's `developer_instructions` as task instructions with the relevant skills. Role scope is an instruction and does not grant permissions.

| Role | Profile |
| --- | --- |
| Orchestrator / Principal Engineer | [Profile](../../.codex/agents/orchestrator.toml) |
| Business Analyst / Product Manager | [Profile](../../.codex/agents/product-analyst.toml) |
| Senior UI/UX Designer | [Profile](../../.codex/agents/ux-designer.toml) |
| Backend Engineer | [Profile](../../.codex/agents/backend-engineer.toml) |
| Frontend Engineer | [Profile](../../.codex/agents/frontend-engineer.toml) |
| QA / Security Engineer | [Profile](../../.codex/agents/qa-security.toml) |
| DevOps Engineer | [Profile](../../.codex/agents/devops-engineer.toml) |

The orchestrator coordinates acceptance criteria and ownership. Product and design hand off the approved journey and rules. Backend and frontend agree on contracts before implementation. QA reviews evidence and DevOps records operational implications when affected.

## Repository skills

- [business-analysis](../../.agents/skills/business-analysis/SKILL.md)
- [ui-ux-design](../../.agents/skills/ui-ux-design/SKILL.md)
- [multi-tenancy](../../.agents/skills/multi-tenancy/SKILL.md)
- [queue-engine](../../.agents/skills/queue-engine/SKILL.md)
- [workflow-engine](../../.agents/skills/workflow-engine/SKILL.md)
- [backend-api-development](../../.agents/skills/backend-api-development/SKILL.md)
- [frontend-development](../../.agents/skills/frontend-development/SKILL.md)
- [database-migration](../../.agents/skills/database-migration/SKILL.md)
- [automated-testing](../../.agents/skills/automated-testing/SKILL.md)
- [security-review](../../.agents/skills/security-review/SKILL.md)
- [deployment](../../.agents/skills/deployment/SKILL.md)

Profiles use the documented `.codex/agents/` TOML format. Skills use named directories under `.agents/skills/` and Markdown front matter with `name` and `description`. [Codex custom agents](https://learn.chatgpt.com/docs/agent-configuration/subagents) · [Codex skills](https://learn.chatgpt.com/docs/build-skills)
