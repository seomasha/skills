---
name: ai-setup
description: "Prepare a repo for work with AI: instructions, standards, glossary, debt list, plugins, MCP servers and hooks. You approve one overview before anything is written."
disable-model-invocation: true
---

# AI setup

Give this repo what Claude needs to work well in it, and nothing it does not need. It works on a new repo and on an existing one. A second run adds only what is missing or out of date.

Follow this flow only, and start no other skill along the way. Write nothing before the user approves the blueprint. Do not change product code, folders, lint rules or CI. Never commit.

## The flow

### 1. Scan

Read the code, the package files, CI, the README, the git log, the remote and its recent pull requests, and every AI file that exists: `CLAUDE.md`, `AGENTS.md`, `.claude/`, `.mcp.json`, `docs/agents/`, and the standards, glossary and debt files. Never read `.env` or keys. The names in `.env.example` are fine.

Write down each service, language and tool the repo uses, with the file that proves it. Then search the marketplaces for them, all in one call:

```bash
node "${CLAUDE_SKILL_DIR}/../ai-workflow-analyzer/inventory.mjs" --find <word> <word>
```

A result that only mentions the word is not a match. If the search does not run, propose no plugin beyond the default ones and those the repo already names, and never name one from memory.

Compare what the AI files say with the code. A command that is gone, a dead link or a wrong path is out of date and belongs in the blueprint. A part that is still correct stays as it is, even if you would write it another way.

A repo without product code is **empty**: see the last column under "The parts".

### 2. Ask

Ask only what the repo cannot answer, at most three questions in one message, each with the answer you recommend. In an empty repo, ask for the goal, the stack and the tracker. If nothing is open, go on.

### 3. Blueprint

Show this in the chat, with one row for every part in "The parts":

```markdown
| Part | Now | Proposal | Why |
|---|---|---|---|
| CLAUDE.md | 340 lines | Cut to about 120 | It loads in every session |
| Plugins | none | core, ponytail (third-party), supabase | `supabase/config.toml` |
| Project skills and agents | none | none | No repeated job found |
```

"Why" names the file or the user's answer that supports the row. Something you could not check is not a proposal: keep that part as it is, and say below the table what you could not check. `core`, `ponytail` and the safety rules are the default and need no proof. A part that needs nothing says "keep" or "none".

Below the table, list:

- each hard rule for `CLAUDE.md`, with the file or answer that supports it
- each proposed coding standard, with its example file
- each glossary word whose meaning you are not sure of
- what you will remove or replace in text that is already there, before and after

Ask for approval or changes, and wait. Do not save the blueprint as a file. If every part says "keep" or "none", say that the setup is up to date, and stop.

### 4. Write

Write only the approved rows, and no rule that the blueprint did not show.

- Merge into files that exist. Keep every setting, hook, plugin and rule that is already there.
- Change text that a person wrote only as the blueprint showed it.
- If a settings file is not valid JSON, name the error and leave the file alone.

### 5. Check

1. Run each command that the new files name. Do not run one that deploys, publishes, costs money or changes stored data.
2. Send each new hook two inputs: one it must block or act on, and one it must let through. For the push hook, run its test file.
3. Check that every path and link in the new files exists, and that every JSON file is valid.

Fix what fails in the files you wrote. A command that fails because of the product code is not yours to fix: report it.

Then report, in this order:

- what you wrote or changed, one line per file
- each check that failed, and each command you did not run, with the reason
- what is left for the user: trust the folder, install the plugins, approve or log in to MCP servers, protect the base branch on the git host, review and commit

## The parts

| Part | Rule | Empty repo |
|---|---|---|
| `CLAUDE.md` | A map of the repo, the commands, the hard rules and links. Under 200 lines. Leave out what the code or a linter already says. If the repo has only `AGENTS.md`, edit that file instead. | Goal, stack and links |
| `CODING-STANDARDS.md` | Only rules that the code follows and no linter enforces. Each names an example file. A habit in the code is not always a rule: the user confirms each one. | Skip |
| `GLOSSARY.md` | Only words with a special meaning in this project, in one or two sentences each. No implementation details. | Skip |
| `TECH-DEBT.md` | Known limits, from `TODO`, `FIXME` and `shortcut:` comments and from the user. | Skip |
| `docs/agents/flow.md` | The tracker and the definition of done. | Write |
| Plugins | `core` and `ponytail` always. Another one only if it is made for a service the repo really uses, or the repo's files already name it. | Write |
| MCP servers | Only for a service the repo uses, and only if no plugin brings the server. They go in `.mcp.json`, with `${VAR}` in place of a secret. | Only if the stack needs one |
| Safety rules | The deny list below. | Write |
| Hooks | The two below, each only when its condition holds. | Offer the push hook |
| Project skills and agents | Only for a repeated job that the repo shows and no installed skill covers. Usually none. | None |

Skip a file that would have nothing in it. If one exists under another name, such as `CODING_STANDARDS.md`, keep that name. Link each file from `CLAUDE.md` with a plain link and a few words on when to read it. Do not use an `@` import, because imports load in every session.

### Tech debt

```markdown
# Tech debt

Known limits we live with for now. Add a row when you take a shortcut. Remove it in the change that fixes it.

| Priority | Debt | Where | Why it matters | Likely fix |
|---|---|---|---|---|
```

Priority is high (fix before real users depend on it), medium or low (fix when it starts to hurt).

### Flow settings

```markdown
# Flow settings

## Tracker
Linear, team HRA. (Or: Jira, project ABC on example.atlassian.net. Or: local files in docs/tasks/.)

## Definition of done
What must be true for every task, with the command that proves it where there is one.
- `npm run lint` reports no errors.
```

### Plugins

In `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "smasetic": { "source": { "source": "github", "repo": "seomasha/skills" } },
    "ponytail": { "source": { "source": "github", "repo": "DietrichGebert/ponytail" } }
  },
  "enabledPlugins": {
    "core@smasetic": true,
    "ponytail@ponytail": true
  }
}
```

This turns a plugin on but does not download it. So the project's README also gets one command per plugin, to run once per clone:

```
claude plugin install core@smasetic --scope project
claude plugin install ponytail@ponytail --scope project
```

A plugin from outside `claude-plugins-official` and `smasetic` is third-party: mark it in the blueprint. An outside marketplace needs its own entry in `extraKnownMarketplaces`.

### Safety rules

In `permissions.deny`, in this order, because the third rule makes an exception to the two before it:

```json
[
  "Read(.env)",
  "Read(.env.*)",
  "Read(!.env.example)",
  "Edit(.env)",
  "Bash(git push *--force*)",
  "Bash(git push -f*)",
  "Bash(git push * -f)",
  "Bash(git push * -f *)"
]
```

They stop mistakes, not an attacker: a script that Claude runs can still read `.env`.

### Hooks

**Format after an edit**, only if the repo already has a formatter. A `PostToolUse` hook on `Edit|Write` formats the edited file only, with the repo's own version of the tool. The path is `tool_input.file_path` in the JSON on stdin. It skips file types the formatter does not handle. Never install a formatter.

**Block a push to the base branch**, only if the repo merges through pull requests and `python3` is there. In an empty repo, offer it in the blueprint. Copy `no_push_base.py` and `test_no_push_base.py` from `${CLAUDE_SKILL_DIR}` to `.claude/hooks/`, keep the first one executable, and pass the name of the base branch:

```json
{
  "matcher": "Bash",
  "hooks": [
    {
      "type": "command",
      "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/no_push_base.py main"
    }
  ]
}
```

It goes under `hooks.PreToolUse`. If the repo already has a hook that does this, keep that one.
