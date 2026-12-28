# Main flow: from idea to merged PR

Status on 2026-12-28: phases 1 and 2 are built. Phases 3 to 8 are not designed yet.

This is the handoff document for any person or agent who continues this work. It separates what Sead has decided from what is only proposed. Do not treat a proposal as a decision.

## Goal

A set of small, separate skills in this repo that take work from an idea to a merged pull request. They replace the single large `/ship-ticket` skill, which does everything at once and contains rules from one project (HRA).

## The flow

Once per idea: **explore → spec → tasks**
Once per task: **implement → test → pull request → review → merge**

| # | Phase | Does | Leaves behind | State |
|---|---|---|---|---|
| 1 | Explore | Research and discuss the idea | Optional notes file | Built: `/explore` |
| 2 | Spec | Turn the discussion and research into a specification | One spec file, `draft` or `approved` | Built: `/spec` |
| 3 | Tasks | Split the spec into tasks | Tasks in the tracker, with blockers | Next |
| 4 | Implement | Build one task | Commits on a branch | Not started |
| 5 | Test | Check that the task works | Test result | `/qa` exists for web apps |
| 6 | Pull request | Open one PR for the task | PR linked to the task | Not started |
| 7 | Review | Review the PR | Findings, then fixes | `/pr-review` exists |
| 8 | Merge | Merge the PR, which ends the flow | Merged PR, closed task | Not started |

## Decided

1. **One PR per task.** A small spec becomes one task and one PR.
2. **Test comes before the PR.** Sead's first draft had it after the review. If the review leads to a code change, the test runs again before the merge.
3. **Each project names its own tracker** (Linear, Jira and so on). Local files are the fallback. Skills in this repo contain no rules that belong to one project.
4. **Each skill is discussed with Sead on its own,** with real options, before anyone designs or writes it. Do not batch them.
5. **`/explore` is independent.** It works for any topic, code or not, and starts no other skill. It may feed `/spec`, but `/spec` must also work without it.
6. **Every skill change updates the website** in the same PR.
7. **Sead owns the skills.** `/explore` borrows ideas from superpowers brainstorming and Matt Pocock's grilling, but is written fresh and names neither. Decide for each later skill whether to own a step or call an existing skill.
8. **`/spec` asks only about gaps,** then writes `docs/spec/YYYY-MM-DD-<topic>.md`. A project can name another place in its instructions. It works with or without `/explore`.
9. **A spec has two parts.** A product person can read the first part alone. The second part holds the technical decisions and a "What changes" section: each file, what changes in it, and before and after diagrams when a flow, a data model or a structure changes. It has no steps and no full code. The section names the commit it is based on. The checks and decisions are fixed, but `/implement` can change the file list with a reason. `/tasks` can use the list to see which tasks touch the same file.
10. **A spec has numbered checks** (AC1, AC2) and a status, `draft` or `approved`. Sead approves it. Later phases refer to the checks by number.
11. **A `cold-reader` agent checks each spec** with no background, and reports where it must guess. It is separate from `researcher`, because it finds gaps and does not answer questions.

## Proposed, not confirmed

- Names: `/tasks`, `/implement`, `/open-pr`, `/merge`.
- A thin `/ship` skill that chains phases 4 to 8 for one task, built last.
- Sead approves the tasks and the merge. The other phases run without a stop.
- Every phase reads and writes a file, a task or a PR, so a session can be cleared between phases or started at any phase.
- A failed test or review sends the task back to Implement.
- The project settings file: `docs/agents/flow.md` with tracker, base branch, check commands and project rules. A section in the project's `CLAUDE.md` is the alternative. Settle this with the first skill that needs it, probably `/tasks`.
- An implementer agent for phase 4, and a reviewer that did not write the code for phase 7. The `researcher` and `cold-reader` agents already exist. `/tasks` could use `cold-reader` to check that each task is clear on its own.

## How to build each skill

Repeat this for one phase at a time, in flow order. `/tasks` is next.

1. Read this file, `plugins/core/skills/explore/SKILL.md` and `plugins/core/skills/spec/SKILL.md` as the style reference, and the existing material listed below.
2. Discuss it with Sead: three to five real options, with a recommendation, then small rounds of at most three questions.
3. Show a short design in the chat and wait for a yes.
4. If the skill needs more than a couple of files, write its plan with `superpowers:writing-plans` in `docs/superpowers/plans/`. Each skill gets its own plan, because each is designed separately.
5. Write the skill, then run it in fresh sessions on real cases. Fix what fails and run it again.
6. Update the version in `plugins/core/.claude-plugin/plugin.json`, both skill lists (that file and `.claude-plugin/marketplace.json`), and the README.
7. Update the website, in the same PR as the skill. See "Update the website" below.
8. Update the table and the decisions in this file.

### Update the website

The site is live at https://seomasha.github.io/skills/. A skill is not finished until the site shows it correctly.

1. Add or edit the entry in `site/briefs.mjs`. A main flow skill goes under "Main flow", in flow order. An agent goes under "Agents".
2. Write the text for people: a one-line `tagline`, a `brief` of two sentences, and four or five short `steps`. Do not copy text from `SKILL.md`.
3. Pick a `scene`, a `palette` and a new `seed` for its picture. The choices are in `site/art.mjs`.
4. When a skill changes what it does, change its brief too. When a skill is removed, remove its entry.
5. Run `node site/build.mjs && open site/dist/index.html`, and look at the page. The build fails if a skill or agent has no entry, but it cannot tell when a brief is out of date.

The merge to `main` publishes the site. Check the live page after the deploy.

### Existing material to read first

| Phase | Read |
|---|---|
| Spec | Matt Pocock's `to-spec`, `superpowers:brainstorming` (its spec part) |
| Tasks | Matt Pocock's `to-tickets`, `superpowers:writing-plans`, `/model-advisor` |
| Implement | `/ship-ticket` phases 2 and 5, `superpowers:subagent-driven-development`, `superpowers:test-driven-development` |
| Test | `/qa`, `superpowers:verification-before-completion` |
| Pull request | `/ship-ticket` phase 7 |
| Review | `/pr-review`, Matt Pocock's `code-review` |
| Merge | `superpowers:finishing-a-development-branch` |

## Sead's preferences for skills

- Short and in plain words. No name of the skill inside its own description.
- A skill that only the user starts sets `disable-model-invocation: true` and has a description written for people.
- A skill does not mention the skills it was inspired by.
- Research agents use `model: opus` and `effort: high`. Several run in parallel when the questions are independent.
- When agents run in parallel, wait for every report, then give one message.

## Test a skill in a fresh session

```
claude --plugin-dir /path/to/skills/plugins/core
```

Then type `/core:<skill>`. For an automatic run, add `-p "<prompt>" --output-format stream-json --verbose` and check which tools and agents it used.

## Known loose ends

- `~/.claude/skills/ship-ticket` differs from `plugins/linear/skills/ship-ticket`. Compare them before `/ship-ticket` is retired.
- `/ship-ticket` writes plans to `docs/superpowers/specs/`, but `/model-advisor` looks in `docs/superpowers/plans/`.
- `/explore` has not been tested on saving its notes.
