# skills

My Claude Code marketplace. Only skills I wrote live here. Everything else is pulled from its own source (see [Third-party](#third-party)).

Browse them all at [seomasha.github.io/skills](https://seomasha.github.io/skills/). `site/build.mjs` builds it on every push to `main`. A new skill or agent needs a short brief in `site/briefs.mjs`, or the build fails. Matt Pocock's skills that I use most are listed too, with credit and a link to his repo. Preview: `node site/build.mjs && open site/dist/index.html`.

The [main flow](#main-flow-from-idea-to-pull-request) takes an idea to a pull request in separate skills. Why it works this way: [main flow spec](docs/superpowers/specs/2026-12-28-main-flow-design.md).

## Install

```
/plugin marketplace add seomasha/skills
/plugin install core@smasetic          # always on
/plugin install linear@smasetic        # per project — enable in <repo>/.claude/settings.json
```

Update: `/plugin update` (or `/plugin marketplace update smasetic`).

## Plugins

| Plugin   | What it holds                                     | Scope                  |
| -------- | ------------------------------------------------- | ---------------------- |
| `core`   | The 18 skills below, and the agents they use      | user                   |
| `linear` | `/ship-ticket`: one Linear ticket to a merged PR  | project (needs Linear) |

### Main flow: from idea to pull request

Once per idea: `/explore` → `/spec` → `/create-tasks`<br>
Once per task: `/plan-task` → `/implement` → `/qa` → `/open-pr` → `/pr-review`, then you merge.

| Skill           | What it does                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------- |
| `/explore`      | Think any topic through, code or not, until the findings and decisions are clear             |
| `/spec`         | Turn an idea or discussion into one spec that product people and builders can both use       |
| `/create-tasks` | Split an approved spec into small tasks, published to Linear, Jira or local files            |
| `/plan-task`    | Plan one task against today's code: files, steps, tests and a model per step                 |
| `/implement`    | Build the approved plan, test first, one agent per step; also repairs QA and review findings |
| `/qa`           | Test a built task, or a whole web app, like a real user                                      |
| `/open-pr`      | Check for conflicts, lint and secrets, open the PR with its proof, then wait for CI          |
| `/pr-review`    | Post verified findings, how dangerous the change is, and whether a person has to look        |

### Repo setup and health

| Skill                   | What it does                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `/ai-setup`             | Prepare a repo for work with AI; you approve one overview before it writes anything            |
| `/ai-workflow-analyzer` | Compare what your Claude Code tools cost with how much you use them, and suggest plugins       |
| `/security-audit`       | Find and prove security problems, using the current OWASP lists and scanners; reports only     |
| `/ai-slop`              | Score a website for signs of rushed AI work, and offer to add the missing files                |
| `/model-advisor`        | Name the cheapest model that can do each task in a plan                                        |

### Explain and research

| Skill              | What it does                                                                      |
| ------------------ | --------------------------------------------------------------------------------- |
| `/ascii-diagram`   | Draw a diagram as text, with a script that finds crooked borders and arrows       |
| `/html-explainer`  | Explain code, a change, a plan or an idea on one offline HTML page                |
| `/explainer-video` | Make a short narrated MP4 with captions                                           |
| `/council`         | Three agents argue over a business idea, then a Judge says pursue, change or drop |
| `/design-system`   | Measure a company's website in Chrome and write `design-system.md`                |

## Status line

`statusline/statusline-command.sh` shows the model, folder, git branch, context left, cost and session time. Needs `jq`. A plugin cannot install a status line, so copy it by hand:

```
curl -fsSL https://raw.githubusercontent.com/seomasha/skills/main/statusline/statusline-command.sh -o ~/.claude/statusline-command.sh
```

Then add this to `~/.claude/settings.json`:

```json
"statusLine": { "type": "command", "command": "bash ~/.claude/statusline-command.sh" }
```

## Global instructions

[`docs/global-CLAUDE.md`](docs/global-CLAUDE.md) is a copy of my `~/.claude/CLAUDE.md`: how Claude saves each session to my notes, runs a retro, builds, plans and writes to me. Change the vault path (`~/obsidian`) before you use it.

## CI: automated PR review

`.github/workflows/pr-review.yml` is a reusable workflow that runs `/core:pr-review` in GitHub Actions via [claude-code-action](https://github.com/anthropics/claude-code-action) on your Claude Max/Pro token and posts one review as `github-actions[bot]`. It never blocks a merge.

Per repo, once:

```
claude setup-token                      # copy the token
gh secret set CLAUDE_CODE_OAUTH_TOKEN
gh label create re-review
```

Then add `.github/workflows/pr-review.yml` (edit `branches`):

```yaml
name: PR Review

on:
  pull_request:
    types: [opened, ready_for_review, labeled]
    branches: [main]
  issue_comment:
    types: [created]

permissions:
  contents: read
  pull-requests: write
  issues: write

jobs:
  review:
    uses: seomasha/skills/.github/workflows/pr-review.yml@main
    secrets:
      CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
```

Triggers: PR opened / ready for review (drafts skipped), adding the `re-review` label (removed afterwards), or a `/pr-review` comment (only once the caller workflow is on the default branch). Pushes don't trigger, since a full Opus run per push is costly. Each run uses the same usage limit as interactive sessions.

## Third-party

Not vendored here — each has its own updater.

| Source                                                                                                                       | Installed via                         | Update                 |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------- |
| [superpowers](https://github.com/obra/superpowers), [ponytail](https://github.com/DietrichGebert/ponytail), official plugins | `/plugin`                             | `/plugin update`       |
| [mattpocock/skills](https://github.com/mattpocock/skills) → `~/.agents/skills`, symlinked into `~/.claude/skills`            | `npx skills add mattpocock/skills -g` | `npx skills update -g` |
| [claude-obsidian](https://github.com/AgriciDaniel/claude-obsidian) wiki skills → `~/obsidian/skills`, symlinked              | `git pull` in the vault               | same                   |

Reproducing the whole setup on a new machine = `~/.claude/settings.json` (`extraKnownMarketplaces` + `enabledPlugins`) and `~/.agents/.skill-lock.json`.

## How the sets fit together

**superpowers is the spine.** It auto-triggers; don't call it.
brainstorming → writing-plans → subagent-driven-development → verification-before-completion → finishing-a-development-branch. Bugs → systematic-debugging. Isolation → using-git-worktrees.

**Matt Pocock's are tools you call by name** for what superpowers doesn't do:

| When                                                   | Skill                                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Idea is fuzzy, want it torn apart first                | `/grill-me` (`/grill-with-docs` to also write ADRs + glossary)                   |
| Answer must come from someone else                     | `to-questionnaire`                                                               |
| Work belongs in Linear/GitHub issues, not a plan file  | `to-spec`, `to-tickets`, `triage` (run `setup-matt-pocock-skills` once per repo) |
| Bigger than one session                                | `wayfinder`                                                                      |
| "Where does the seam go / is this module deep enough"  | `codebase-design`, `domain-modeling`, `improve-codebase-architecture`            |
| Review a branch against repo standards + original spec | `code-review`                                                                    |
| Human-only steps (dashboards, secrets)                 | `wizard`                                                                         |
| Prose                                                  | `writing-fragments` → `writing-beats` → `writing-shape`                          |
| After a PR is merged and the task is complete          | `retro` (needs `writing-for-agents`)                                             |
| Not sure which                                         | `ask-matt`                                                                       |

Typical chain: the [main flow](#main-flow-from-idea-to-pull-request), then `retro` after the merge.

**Matt Pocock's skills I dropped as duplicates of superpowers:** `tdd`, `diagnosing-bugs`, `implement`, `implement-spec`.

**Ponytail** sits on top of all of it: lazy-senior-dev mode, always on via hook.
