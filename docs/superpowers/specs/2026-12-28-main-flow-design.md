# Main flow: from idea to merged PR

Status on 2026-12-29: the flow is complete. Phases 1 to 8 are built, Sead does phase 9, Merge, by hand, and phase 10, Retro, uses an existing skill.

This is the handoff document for any person or agent who continues this work. It separates what Sead has decided from what is only proposed. Do not treat a proposal as a decision.

## Goal

A set of small, separate skills in this repo that take work from an idea to a merged pull request. They replace the single large `/ship-ticket` skill, which does everything at once and contains rules from one project (HRA).

## The flow

Once per idea: **explore → spec → tasks**
Once per task: **plan → implement → test → pull request → review → merge → retro**

| # | Phase | Does | Leaves behind | State |
|---|---|---|---|---|
| 1 | Explore | Research and discuss the idea | Optional notes file | Built: `/explore` |
| 2 | Spec | Turn the discussion and research into a specification | One spec file, `draft` or `approved` | Built: `/spec` |
| 3 | Tasks | Split the spec into tasks | Tasks in the tracker or in `docs/tasks/`, with blockers | Built: `/create-tasks` |
| 4 | Plan | Write the full plan for one task, when someone picks it up. Optional for S tasks | `docs/plans/<task>.md`, committed on the task's branch | Built: `/plan-task` |
| 5 | Implement | Build one task | Commits on the task's branch | Built: `/implement` |
| 6 | Test | Check that the task works | `## Test result` in the plan, committed on the task's branch | Built: `/qa` |
| 7 | Pull request | Open one PR for the task and wait for CI | PR linked to the task | Built: `/open-pr` |
| 8 | Review | Review the PR: findings, danger, evidence, and whether a person must look | One posted review. `/implement` repairs the findings | Built: `/pr-review` |
| 9 | Merge | Merge the PR | Merged PR, closed task | By hand, no skill |
| 10 | Retro | Find what made the task harder than needed, and propose fixes to the setup | A list of proposals. Sead picks | Reused: Matt Pocock's `/retro` |

## Decided

1. **One PR per task.** A small spec becomes one task and one PR.
2. **Test comes before the PR.** Sead's first draft had it after the review. If the review leads to a code change, the test runs again before the merge.
3. **Each project names its own tracker** (Linear, Jira and so on). Local files are the fallback. Skills in this repo contain no rules that belong to one project.
4. **Each skill is discussed with Sead on its own,** with real options, before anyone designs or writes it. Do not batch them.
5. **`/explore` is independent.** It works for any topic, code or not, and starts no other skill. It may feed `/spec`, but `/spec` must also work without it.
6. **Every skill change updates the website** in the same PR.
7. **Sead owns the skills.** `/explore` borrows ideas from superpowers brainstorming and Matt Pocock's grilling, but is written fresh and names neither. Decide for each later skill whether to own a step or call an existing skill.
8. **`/spec` asks only about gaps,** then writes `docs/spec/YYYY-MM-DD-<topic>.md`. A project can name another place in its instructions. It works with or without `/explore`.
9. **A spec has two parts.** A product person can read the first part alone. The second part holds the technical decisions and a "What changes" section: each file, what changes in it, and before and after diagrams when a flow, a data model or a structure changes. It has no steps and no full code. The section names the commit it is based on. The checks and decisions are fixed, but `/implement` can change the file list with a reason. `/create-tasks` can use the list to see which tasks touch the same file.
10. **A spec has numbered checks** (AC1, AC2) and a status, `draft` or `approved`. Sead approves it. Later phases refer to the checks by number.
11. **A `cold-reader` agent checks each spec** with no background, and reports where it must guess. It is separate from `researcher`, because it finds gaps and does not answer questions. It also reads a folder of tasks.
12. **A task is a contract, not a plan.** It says what must be true and how to prove it, and has no steps and no code. The template is in `plugins/core/skills/create-tasks/SKILL.md`: title, size, blockers, spec link, description, acceptance criteria, test scenarios, how to verify, not in scope, expected files, definition of done.
13. **Each task delivers one working result** through every layer it needs. Size is S, M or L, from scope and risk, not hours. An L task is split again, or says why not. Every check in the spec belongs to a task.
14. **Sead approves twice in `/create-tasks`:** the list before the tasks are written, and again before anything goes to a tracker. Blockers become real links there, and the local drafts are deleted after publishing.
15. **The project settings live in `docs/agents/flow.md`,** with a one-line link from `CLAUDE.md`. Today it holds the tracker and the shared definition of done. A later skill adds a section only when it needs one.
16. **The full plan is a separate phase, `/plan-task`,** because a ticket can wait for weeks and the code changes in that time. It is optional for S tasks. It is not named `/plan`, because Claude Code already has that command. `/create-tasks` has its name for the same reason.
17. **The plan is committed,** as `docs/plans/<task>.md`. `/plan-task` creates the task's branch from the latest base, and commits the plan there after Sead approves it. It reaches `main` in the same PR as the code, and stays there after the merge, like a spec. The cost: an agent may later read an old plan as if it were current, so the plan names the commit it is based on. This replaces the earlier decision to keep plans out of git.
18. **The plan fixes the tests and the interfaces, not all the code.** Each step has the full failing test, the commands and the expected results. Other code appears only where a good builder could reasonably write it another way and be wrong. The skill runs existing commands before it writes them down, but does not build the new code.
19. **Each step names one model** (`haiku`, `sonnet` or `opus`). When Sead approves the plan, they choose the recommended models or Opus for everything. The answer is the `Models` line at the top of the plan, and `/implement` must follow it.
20. **`cold-reader` checks the plans of M and L tasks,** not S tasks. The plan copies the acceptance criteria, because that agent cannot open a tracker.

21. **`/implement` coordinates and never writes code.** A new `builder` agent builds each step, in order, on the model the plan names. The main session checks each step before the next one starts: the red run, the test, the diff, the full tests and the commit. There is no reviewer agent per step, because Review is its own phase.
22. **Spec-driven and test-first (SDD and TDD), always.** The spec decides over the task, the task over the plan. No product code comes before a failing test, and a builder never weakens a test. If what must be true has to change, Sead decides, and the spec is corrected first.
23. **An S task needs no plan.** The task is then the plan with one step, and `/implement` creates the branch and picks the model. An M or L task without a plan goes back to `/plan-task`.
24. **A small difference from the plan is recorded in the plan,** under "Changes during the build", in the same commit. A changed criterion, decision, interface or test meaning stops the build and goes to Sead.
25. **A failed step goes back once to the same builder, then to a new one on `opus`, then to Sead.** One commit per step is the only progress record, so a build that stopped continues at the first step without a commit.
26. **`/implement` ends with every command in the final check** and a proof for each criterion. The Test phase then uses the product like a real user. It marks the task as in progress and never closes it. It does not push.

27. **`/qa` is the Test phase, in two parts.** With a task it tests that task: first the agent, then Sead by hand. With a URL, a flow or nothing it still tests a whole web app and writes `QA-REPORT.md`. The agent goes first, so that Sead spends no time on a build that already failed.
28. **A new `tester` agent tests,** and is not shown the plan or the changes. It uses the product through the browser, commands or requests, proves each criterion, tries to break it, and looks at the nearest existing features. It changes no code. "Felt wrong" notes never fail the test.
29. **Sead's part is on by default.** They get short numbered steps and answer "all good", "3 failed: what I saw" or "skip". A skip is recorded as "not tested by a person". A later `/ship` must stop there and wait.
30. **The agent uses the project's own Playwright if it has it, otherwise Chrome.** Its scripts are thrown away, and it never installs Playwright. Permanent tests belong to `/implement`.
31. **The result is committed as `## Test result` in the plan** and names the tested commit. A task without a plan uses the task file or a ticket comment. Screenshots stay in a local `qa-screens/<task>/`, out of git, so the Pull request phase must decide how to show them.
32. **A failure goes back to `/implement`,** which treats each recorded failure as a step: a failing test, a fix, a commit. Then `/qa` tests every criterion again, and Sead repeats only the steps that failed or that a fix touches. A broken command in the definition of done is a failure. Behaviour that no criterion settles is a question for Sead, not a failure.

33. **`/open-pr` is the Pull request phase.** It needs a current test result: `passed` gives a normal PR, `incomplete` gives a draft, and anything else stops. If Sead skipped their part of the test, the PR says "not tested by a person".
34. **It runs without a stop.** Sead does not approve the PR text first, because starting the command is the approval. It stops only for a problem.
35. **It checks before it pushes,** because a push publishes: conflicts, the project's own checks, commit messages, and secrets or private data in every commit and screenshot. The deep security check (login, injection, unsafe input) belongs to Review.
36. **It fixes nothing.** A failed check, on this computer or in CI, is recorded as a failure in the test result. Then `/implement` repairs it, `/qa` tests again, and `/open-pr` updates the same PR.
37. **The project's PR template comes first.** The skill's own text is the fallback. The acceptance criteria are always in the PR, because `/pr-review` measures the code against the PR text.
38. **Screenshots are uploaded with `gh --attach`,** so they stay out of git. In a public repo they are public.
39. **It moves the ticket to review only after the checks pass,** and never closes it. It works with GitHub only, like `/pr-review`.
40. **Installing hooks is not part of this phase,** because it happens once per project. `/open-pr` uses the hooks a project has and never skips one.

41. **`/pr-review` is the Review phase.** Its engine stays as it was: specialists, one verifier per finding, a re-review. It works on any GitHub PR, also one that did not come from this flow. Everything new is in the one posted summary, not in a second skill or a web page.
42. **Danger is separate from the verdict.** The verdict says if the code is right. Danger (low, medium, high) says how bad a missed mistake would be, from facts: what it touches, how far it reaches, what a revert does not undo.
43. **A person must look when danger is high, a criterion is not proven, or a question is open.** Medium danger alone does not need one. The review names one to three places and the question to answer at each. It never approves or merges.
44. **The review checks the proof and does not test the product again.** Proof counts only if no product code changed after the tested commit. A criterion without proof is not a finding. It runs a targeted test only when in doubt, and never code from someone without write access.
45. **A Mermaid diagram, before and after,** only when a flow, a data model or a structure changes.
46. **Findings are repaired by `/implement`,** which reads them from the PR, one step per finding, `blocking` and `should-fix`. The PR comments are the only record. It trusts only the review and people with write access, and never answers or resolves a thread. Then `/qa` tests again, and `/open-pr` pushes and adds the `re-review` label, which starts the next review in CI. In a project without that workflow, the user runs `/pr-review`.
47. **A review in CI and one on a computer follow up on each other,** although they post under different names.
48. **Merge has no skill.** Sead merges the PR by hand after the review.

49. **Retro reuses Matt Pocock's `/retro`, unchanged.** It is not copied into this repo: `npx skills` installs and updates it. Sead starts it after the merge, when the task is complete, and names the task, because by default it reads only the current session. Sead's global `CLAUDE.md` also runs it at the end of each coding session that had a struggle. It only proposes.

50. **`/ai-setup` prepares a repo for this flow.** It writes `docs/agents/flow.md`, the instructions, standards, glossary and debt list, and turns on `core` and `ponytail`, after Sead approves one blueprint in the chat. Its spec is `2026-12-30-ai-setup-design.md`. It does not touch the code side.

## Proposed, not confirmed

- A `/setup` skill for the code side of a project: architecture, folders, lint, checks for commit messages and PR text, a secret scanner and a PR template. Sead decides from real use of `/ai-setup` whether it is needed.
- `/retro` on a schedule, such as a cron job. Sead wants this later. Not designed yet.
- A thin `/ship` skill that chains phases 4 to 8 for one task, and stops before the merge.
- The phases between the approved plan and the merge run without a stop, except for Sead's own test in `/qa`.
- Every phase reads and writes a file, a task or a PR, so a session can be cleared between phases or started at any phase.
- More sections in `docs/agents/flow.md`: base branch and project rules.

## How to build each skill

Repeat this for one skill at a time. Every phase that needs a skill has one.

1. Read this file, the `SKILL.md` of `explore`, `spec`, `create-tasks`, `plan-task`, `implement`, `qa`, `open-pr` and `pr-review` in `plugins/core/skills/` as the style reference, and the existing material listed below.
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
| Tasks | Matt Pocock's `to-tickets` |
| Plan | `superpowers:writing-plans`, `/model-advisor`, `/ship-ticket` phases 3 to 4.5 |
| Implement | `/ship-ticket` phases 2 and 5, `superpowers:subagent-driven-development`, `superpowers:test-driven-development` |
| Test | `/qa`, `superpowers:verification-before-completion` |
| Pull request | `/ship-ticket` phase 7 |
| Review | `/pr-review`, Matt Pocock's `code-review` |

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

Then type `/core:<skill>`. For an automatic run, add `-p "<prompt>" --output-format stream-json --verbose` and check which tools and agents it used. Such a run does not exit while a server it started is alive, and `/qa` leaves one running for the user's part. Set a time limit, and stop that server yourself. Such a run also follows Sead's global rules and can save the fake project to the real wiki: add `--append-system-prompt "This is a test run. Never save anything to the wiki."`

## Known loose ends

- `~/.claude/skills/ship-ticket` differs from `plugins/linear/skills/ship-ticket`. Compare them before `/ship-ticket` is retired.
- `/ship-ticket` writes plans to `docs/superpowers/specs/`, but `/model-advisor` looks in `docs/superpowers/plans/`.
- `/explore` has not been tested on saving its notes.
- `/create-tasks` was tested on local files and on a fake Linear server. It has not published to a real Linear or Jira yet.
- `/plan-task` was tested on local task files only. It has not read a real Linear or Jira ticket yet.
- `/implement` was tested on small local projects only. It has not read a real Linear or Jira ticket, and the third try on `opus` has not happened in a test.
- `/qa` was tested on a small web app in Chrome and a command line tool. It has not used a project's own Playwright, written to a real ticket, or tested an L task on `opus`.
- `/open-pr` was tested on a private GitHub repo with local task files. It has not moved a real Linear or Jira ticket, met a project's own hooks or secret scanner, or run a check again after an outside failure.
- `/pr-review` was tested on a small private repo from a computer. The new version has not run in CI yet, has not read a real Linear or Jira ticket, and has not met an answered open question, a "won't fix" reply or a comment from a stranger.
- `/ai-setup` was tested on an empty repo and on copies of two existing repos. It has not written a format hook, a glossary, an `.mcp.json` or a project skill in a test. Its deny list blocks edits of `.env` only, not of files such as `.env.local`.
- Test projects must be outside `~/.claude`, because Claude Code blocks file writes there.
