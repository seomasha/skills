---
name: ai-workflow-analyzer
description: Finds unused, duplicate, misplaced and costly Claude Code tools (plugins, skills, agents, MCP servers, hooks, instructions), and suggests marketplace plugins that fit the project.
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash
---

# AI Workflow Analyzer

Compare what each Claude Code tool costs with how much it is used, then report what to turn off, move, enable or install. Report only. Never edit config and never install anything.

## Step 1: Collect the data

```bash
node "${CLAUDE_SKILL_DIR}/inventory.mjs"
```

Run it from the project folder. It takes about 30 seconds, because it checks every MCP server. It prints plugins, skills, commands, agents, MCP servers and always-loaded instructions, with cost and use. If it prints a WARNING, that part is missing: say so in the report, and do not call those items unused.

How to read it:

- **Tokens per session** is the most an item can add to every session. Claude Code can shorten long skill lists, so the real number can be lower.
- **MCP servers** show no token cost, because it depends on how Claude Code loads their tools. Do not guess one.
- **Activity counter** is Claude Code's own count, and it includes hooks. Use it only as "zero" or "not zero".
- **Agent runs, MCP calls and projects** cover only the period on the "Transcripts" line, because Claude Code deletes old transcripts. For these, write "no use since <date>", not "never used".
- **Projects** counts folders, so a git worktree counts as one more project. A used skill with 0 projects was last used before that period: do not guess where.
- The last MCP table lists calls to servers with another name. Before you call a server unused, check whether it is there under an old name.

The script does not cover hooks. Read the `hooks` key in `~/.claude/settings.json`, `.claude/settings.json` and `.claude/settings.local.json`. Hooks, instructions and language servers leave no trace of use, so never call them unused.

## Step 2: Understand the project

Read `CLAUDE.md`, the package files (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`), the CI workflows, the deploy files (`vercel.json`, `.vercel/`, `railway.json`, `wrangler.toml`, `Dockerfile`), `.mcp.json`, the names in `.env.example`, and the git remote. Never read `.env`.

Write down each service, framework and language, with the file that proves it.

## Step 3: Look for missing plugins

Search the marketplaces for each service, framework and language from Step 2, all in one call:

```bash
node "${CLAUDE_SKILL_DIR}/inventory.mjs" --find vercel supabase typescript
```

- Installed and enabled: nothing to suggest.
- Installed but disabled: put it under Enable.
- Not installed: suggest it only if the plugin is made for that service and the project really uses the service. A result that only mentions the word is not a match.
- Prefer `claude-plugins-official`. For any other marketplace, say that it is third-party and the user must check it first.
- Suggest at most 5, best first. Leave out a plugin that repeats a tool the user already has.

## Step 4: Classify

Put each item in one group, the first that fits. Items that are fine do not go in the report.

- **Turn off**: it costs tokens in every session, and it has no use, or its last use is more than 90 days ago. If another project needs it, say "keep it only in that project".
- **Duplicate**: two items do the same job. Compare what they do, not only their names. Name the one to keep.
- **Move**: a user-level item that only one project uses goes to that project. A project-level item that fits any project goes to user level.
- **Enable**: installed but disabled, and it fits this project.
- **Unused, no cost**: never used, but it adds no tokens.

A plugin can have unused skills and a busy MCP server. Then the plugin is used: report the cost of its skills, and do not say to remove it.

## Step 5: Report

Output only this. Write "none" for an empty group.

```
**<total> tokens load in every session. Turning off the items below saves up to <sum>.**
Agent and MCP use is known since <date>. Skill use goes back further.

## Turn off
| Item | Tokens per session | Uses | Last use | Why |

## Duplicates
- <A> and <B>: <the shared job>. Keep <X> because <reason>.

## Move
- <item>: <from> to <to>, because <reason>

## Enable
- <plugin>: <why it fits, with the file that proves it>

## Install
- <plugin@marketplace>: this project uses <service> (<file>). It adds <what>.
  `claude plugin install <plugin@marketplace> --scope project`

## Unused, no cost
- <item>, <item>

## Settings to change
<only the enabledPlugins entries that change, as JSON>
```

The user decides what to change.
