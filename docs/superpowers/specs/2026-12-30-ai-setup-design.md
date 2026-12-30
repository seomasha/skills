# `/ai-setup`: prepare a repo for work with AI

Status: draft. Sead approved the design in chat on 2026-12-30 and reviews this file next.
Based on commit `9bc60b2`.

## Goal

One command that gives a repo what Claude needs to work well in it: instructions, standards, a glossary, a debt list, flow settings, plugins, MCP servers and hooks. It works on a new repo and on an existing one. A second run adds only what is missing or out of date.

The code side (architecture, folders, lint, CI) is not part of this skill. Sead decides later, from real use, whether a separate `/setup` is needed.

## The flow

The skill lives in `plugins/core/skills/ai-setup/SKILL.md`. Only the user starts it (`disable-model-invocation: true`). It starts no other skill.

### 1. Scan

Read the code, the package files, CI, the git log, the remote, and every AI file that exists: `CLAUDE.md`, `AGENTS.md`, `.claude/`, `.mcp.json`, `docs/agents/`, and the standards, glossary and debt files. Never read `.env` or keys. The names in `.env.example` are allowed.

Write down each service, language and tool, with the file that proves it. Search the marketplaces for them in one call, with the script that `/ai-workflow-analyzer` already has:

```bash
node "${CLAUDE_SKILL_DIR}/../ai-workflow-analyzer/inventory.mjs" --find <words>
```

A repo with no product code counts as **empty**.

### 2. Ask

Ask only what the repo cannot answer, at most three questions in one message. Give a recommended answer to each. In an empty repo, ask for the goal, the stack and the tracker.

### 3. Blueprint

Show one table in the chat: part, what is there now, proposal, and why, with the file that proves it. A part that needs nothing says "none" or "keep". Below the table, list the proposed standards and the unclear glossary words, so that the user can correct them.

Wait for a yes. The user can remove or change any row. The blueprint is not saved as a file.

### 4. Write

Write only the approved rows.

- Merge with existing files. Keep each setting, hook and plugin that is already there.
- Show the change before replacing or removing text that a person wrote.
- If a settings file is not valid JSON, stop and say so. Do not rewrite it.
- Do not commit. The user reviews the changes first.

### 5. Check

- Run each command that the new files name, unless it deploys, publishes, or changes stored data. Name the commands that were not run.
- Send each hook one input it must block or act on, and one it must let through.
- Check that each link and path in the new files exists, and that each JSON file is valid.

Fix what fails. Then report what was written, what failed, and the steps left for the user: trust the folder, install the plugins, approve or log in to MCP servers, review and commit.

## The parts

| Part | Rule | Empty repo |
|---|---|---|
| `CLAUDE.md` | Map, commands, hard rules, links. Under 200 lines. Nothing that the code or a linter already says. If the repo has only `AGENTS.md`, edit that file. | Goal, stack and links only |
| `CODING-STANDARDS.md` | Only rules that the code shows and no linter enforces. Each rule names an example file. The user confirms each rule. | Skip |
| `GLOSSARY.md` | Only words with a special meaning in this project, one or two sentences each. No implementation details. | Skip |
| `TECH-DEBT.md` | Known limits from `TODO`, `FIXME` and `shortcut:` comments and from the user. Columns: priority (high, medium, low), debt, where, why it matters, likely fix. | Skip |
| `docs/agents/flow.md` | Tracker and definition of done, in the format of `/create-tasks`. | Write |
| Plugins | `core@smasetic` and `ponytail@ponytail` always. Others only when the repo really uses the service, or its files already name the plugin. | Write |
| MCP servers | Only for a service the repo uses, and only when no plugin already brings the server. Goes in `.mcp.json`. No secrets: use `${VAR}`. | Only if the stack needs one |
| Safety rules | See below. | Write |
| Hooks | See below. | Push hook only |
| Project skills and agents | Only for a repeated job that the repo shows and no installed skill covers. Usually none. | None |

If a file exists under another spelling, such as `CODING_STANDARDS.md`, keep that name. Link each file that the skill writes from `CLAUDE.md`, as a plain link and not as an `@` import, because imports load in every session.

### Plugins

`.claude/settings.json` gets these entries:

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

These entries turn a plugin on, but do not download it. So the project README also gets one command per plugin, to run once per clone:

```
claude plugin install core@smasetic --scope project
claude plugin install ponytail@ponytail --scope project
```

A plugin from outside `claude-plugins-official` and `smasetic` is third-party. The blueprint says so.

### Safety rules

These go in `permissions.deny`. The order matters, because the last `Read` rule makes an exception to the ones before it:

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

They stop mistakes, not an attacker. A script that Claude runs can still read `.env`.

### Hooks

- **Format after an edit.** Only when the repo already has a formatter. It runs on `Edit|Write`, on the edited file only, with the repo's own version of the tool. It never installs a formatter.
- **Block a push to the base branch.** Only when the repo merges through pull requests. In an empty repo, propose it and let the user decide in the blueprint. The skill copies `no_push_base.py` and its test to `.claude/hooks/`. The hook command passes the branch name:

```json
{
  "type": "command",
  "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/no_push_base.py main"
}
```

The hook needs `python3`. If it is missing, leave the hook out and say so. The real guard is a branch rule on the git host, so the report recommends one.

## What changes in this repo

| File | Change |
|---|---|
| `plugins/core/skills/ai-setup/SKILL.md` | New. The flow and rules above. |
| `plugins/core/skills/ai-setup/no_push_base.py` | New. Copied from the hook of one of Sead's projects. The branch comes from the first argument, and the block message names no file of that project. |
| `plugins/core/skills/ai-setup/test_no_push_base.py` | New. The tests of that hook, plus the same checks with a base branch named `master`. |
| `plugins/core/skills/pr-review/SKILL.md` | The Conventions line also reads `CODING-STANDARDS.md`. |
| `plugins/core/.claude-plugin/plugin.json` | Version 0.21.0, and the skill list. |
| `.claude-plugin/marketplace.json`, `README.md` | The skill lists. |
| `site/briefs.mjs` | An entry for the skill. |
| `docs/superpowers/specs/2026-12-28-main-flow-design.md` | The proposed setup skill becomes `/ai-setup`. Lint, commit checks, the secret scanner and the PR template stay open for `/setup`. |

## Checks

- **AC1** In an empty repo, the skill asks for the goal, stack and tracker, and creates no standards, glossary or debt file.
- **AC2** In an existing repo, nothing is written before the user approves the blueprint.
- **AC3** Every blueprint row that adds something names the file or the answer that supports it. `core`, `ponytail` and the safety rules are the default and need no proof.
- **AC4** Existing settings, hooks, plugins and instructions are still there after the run, except where the user approved a change.
- **AC5** `.claude/settings.json` turns on `core` and `ponytail`, and the README has both install commands.
- **AC6** In a session with the new settings, Claude's file tools cannot read `.env` but can read `.env.example`.
- **AC7** The push hook blocks a push to the named base branch and lets a push to another branch through.
- **AC8** A second run on the same repo proposes no change to parts that are still correct.
- **AC9** The final report names each failed check, each command that was not run and each step left for the user. Nothing is committed.
- **AC10** `/pr-review` reads `CODING-STANDARDS.md`.

## How to test

1. Run the hook tests with `python3 -m unittest`.
2. Run the skill in fresh sessions on an empty repo and on a copy of one existing repo outside `~/.claude`. Run it twice on the copy, for AC8. Use the "never save to the wiki" prompt from the main flow spec.
3. Build the website with `node site/build.mjs` and look at the page.

## Not in scope

- `/setup` for architecture, folders, lint and CI.
- A check mode that finds old commands, dead links and missing skills. Add it when a second run is not enough.
- A test of the new files by a fresh agent, the PR review workflow, and a list of allowed commands. Sead did not pick these extras.
