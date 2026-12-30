# skills

My Claude Code marketplace. Only skills I wrote live here. Everything else is pulled from its own source (see [Third-party](#third-party)).

Browse them all at [seomasha.github.io/skills](https://seomasha.github.io/skills/). `site/build.mjs` builds it on every push to `main`. A new skill or agent needs a short brief in `site/briefs.mjs`, or the build fails. Matt Pocock's skills that I use most are listed too, with credit and a link to his repo. Preview: `node site/build.mjs && open site/dist/index.html`.

The idea-to-merge flow is being split into separate skills. Decisions and next steps: [main flow spec](docs/superpowers/specs/2026-12-28-main-flow-design.md).

## Install

```
/plugin marketplace add seomasha/skills
/plugin install core@smasetic          # always on
/plugin install linear@smasetic        # per project — enable in <repo>/.claude/settings.json
```

Update: `/plugin update` (or `/plugin marketplace update smasetic`).

## Plugins

| Plugin   | Skills                                                                                                                                                                                                                                                                                                                      | Scope                  |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `core`   | `/ai-setup` prepare a new or existing repo for work with AI: `CLAUDE.md`, coding standards, glossary, tech debt list, flow settings, plugins, MCP servers and hooks, each with the file that proves it is needed; you approve one overview before it writes anything · `/ai-workflow-analyzer` compare what each plugin, skill, agent and MCP server costs in tokens with how much you use it, find duplicates and misplaced tools, and suggest marketplace plugins that fit the project · `/ai-slop` score a website for vibe-coded tells (missing 404/privacy/robots/OG, placeholder copy, purple gradients) and generate the missing files · `/ascii-diagram [what to draw]` draw a flow, sequence, structure, state or data diagram as text, with a script that finds every crooked border and arrow · `/council <idea>` Believer, Skeptic, Investor argue in parallel, a Judge rules pursue / change / drop · `/design-system <company>` open the site in Chrome, extract computed colors/fonts/spacing/motion tokens + research UX principles, write design-system.md · `/explore <topic>` think any topic through, code or not: frame, open, close, challenge, land, with parallel `researcher` agents for the reading · `/html-explainer [what to explain]` one offline HTML page that explains code, a change, a plan or an idea with pictures and one worked example, checked with desktop and phone screenshots · `/explainer-video [what to explain]` a short narrated MP4 with captions: scenes in one HTML file, timed to the voice and rendered with Chrome and ffmpeg · `/model-advisor` cheapest model per plan task · `/security-audit [folder]` find security problems and prove each one: the current OWASP lists read live, package, secret, CI and Docker scanners, a code review of every entry point, and the results of Anthropic's `claude-security` deep scan when you have run it; reports only · `/spec [topic or notes file]` turn an idea or discussion into one spec a product person can read and a builder can build from (files that change, before and after diagrams), checked by a `cold-reader` agent · `/create-tasks [spec file]` split an approved spec into tasks an agent can build and prove alone, with blockers and sizes, published to Linear, Jira or local files (`docs/agents/flow.md` holds the tracker and definition of done) · `/plan-task <ticket or task file>` plan one task against today's code: files, steps, full tests and a model per step, checked by a `cold-reader` agent and committed on the task's branch · `/implement <ticket, task file or plan file>` build one task from its approved plan, test first: one `builder` agent per step on the step's model, each result checked against the plan and the spec, one commit per step; also repairs failures from `/qa` and findings from `/pr-review` · `/qa <ticket, task file, plan file or URL>` test a built task like a real user: a fresh `tester` agent proves each criterion and tries to break it, then you confirm short steps by hand, and the result is committed in the plan; with a URL or nothing, test a whole web app and write QA-REPORT.md · `/open-pr [ticket, task file or plan file]` open the pull request for a tested task: checks for conflicts, lint and secrets before the push, fills in the project's template or its own with the proof and screenshots, waits for CI, moves the ticket to review, and asks for a re-review after a repair · `/pr-review [number]` review a pull request: verified findings only, plus merge danger (low, medium, high), a before and after diagram, the proof for each acceptance criterion, and whether a person has to look; `/implement` repairs the findings, and a second run checks the fixes | user                   |
| `linear` | `/ship-ticket` Linear ticket → branch → plan → parallel subagents → CI → PR → Linear update                                                                                                                                                                                                                                 | project (needs Linear) |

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

Typical chain: `/grill-me` → `to-tickets` → per ticket `/ship-ticket` (superpowers runs inside) → `code-review` → `retro`.

**Dropped as duplicates of superpowers:** `tdd`, `diagnosing-bugs`, `implement`, `implement-spec`.

**Ponytail** sits on top of all of it: lazy-senior-dev mode, always on via hook.
