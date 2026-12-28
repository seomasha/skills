---
name: plan-task
description: Turn one task into a step-by-step plan that an agent can build from, checked against the code as it is today.
argument-hint: "<ticket or task file>"
disable-model-invocation: true
---

# Plan task

Write the plan for the one task in `$ARGUMENTS`: which files change, in which order, and which test proves each step. The builder starts with no background and cannot ask questions. If no task was named, use the one from this conversation. If that leaves a choice, ask.

Follow this flow only, and start no other skill along the way. Write the plan and no product code. When the plan is committed, stop.

## The flow

### 1. Read

Read the whole task with its comments, its blockers, the spec it links to, and `docs/agents/flow.md`, which names the tracker and the definition of done. Read a ticket with the tracker's own tools. If they are not available, say so and ask for the text.

- **A blocker is not done**: say which one, and stop. The code this plan needs does not exist yet.
- **The task is done, or someone else has started it**: say so, and ask before you go on.
- **The task is several pieces of work that could merge alone**: say so, recommend a split, and wait.
- **There is no task, only an idea**: suggest `/spec`. If the work is small, offer to plan it from the conversation, with checks of its own numbered from AC1.

### 2. Branch

The plan lives on the task's own branch and reaches the main branch in the same pull request as the code.

- **Tracked files have uncommitted changes**: show them, ask what to do, and wait. Never stash, commit or discard them on your own. Untracked files can stay.
- **The task already has a branch**: switch to it. If it has a plan that still fits the task and the code, say so and ask what should change. Otherwise update that plan instead of adding a second one, and set it back to `draft`.
- **Otherwise**: fetch, then create the branch from the latest base branch. Take the base and the branch name from the project's instructions or from its recent branches. If neither settles it, use the default branch and `<task>-<slug>`.

### 3. Compare

Open every file the task will touch, search for what uses it, and find the closest thing the project already has, because the plan should follow it. Then compare the task with the code. The task may be weeks old, or written by a person in two lines.

In a few lines, say what is already settled. Ask only about decisions that are still open and would change what gets built, and about places where the task and the code disagree. If nothing is open, ask nothing and go on.

If an answer changes what must be true, the task is wrong, not only the plan. Offer to update the task, and the spec if it says the same, and do it only after a yes.

### 4. Write

Save to `docs/plans/<task>.md`, named after the ticket ID, or after the topic and the task file for a local task, such as `docs/plans/<topic>-T2-<slug>.md`. A project can name another place in its instructions.

Before you write down a command that exists today, run it if it is safe to run. If it already fails, or you could not run it, say so in the plan. Do not build the new code to try it out, not even in a copy: that is the builder's work.

Then read the plan once against the task: every acceptance criterion has a step, every name matches from step to step, and nothing is left to fill in.

### 5. Cold read

Skip this for an S task, and say that you skipped it. If the task has no size, judge it: S is one or two files where the way to do it is clear.

Once the plan is saved, and not in the same message, launch one `core:cold-reader` agent. Give it the path of the plan and nothing else: no summary, no background, no hints. Sort what it reports:

- **A fact or unclear wording**: fix it in the plan yourself.
- **A real decision**: ask the user, then update the plan.
- **Would not change what gets built**: drop it.

Run it once. Run it again only if the answers changed a large part of the plan.

### 6. Approve

In chat, give the path, a summary of two or three sentences, the steps with their models, every assumed decision, and what the cold read changed. Then ask for one of these, and wait:

1. Approved, with the recommended models.
2. Approved, with Opus for every step.
3. Changes.

After a clear yes, write the choice in `Models`, set the status to `approved`, and commit the plan in the project's commit style, together with any task or spec file the user agreed to change, and nothing else. If the yes does not name a choice, use the recommended models and say so. Push only if the user asks.

## The plan

````markdown
# HRA-15: <title>

Status: draft
Task: <link or path>
Spec: docs/spec/YYYY-MM-DD-<topic>.md
Based on: `<short hash>`
Models: recommended

Code that is not shown here is the builder's choice, within the interfaces and the tests.

## Goal
What works after this task, in two or three sentences.

## Acceptance criteria
- **AC3:** word for word from the task.

## Decisions
- **The decision in one plain sentence.** The reason.
- **A choice you made without asking (assumed).** The reason.

## Steps

### 1. <what works after this step>
Model: haiku. <the reason, in a few words>
Covers: AC3

**Files**
- `path/to/file`: what changes in it.
- `path/to/new-file` (new): what it is for.

**Interfaces**
The names, inputs and outputs that this step adds or changes.

**Test**
The full test, in the file where it goes.

Run `<command>` → fails with <the reason>.

**Build**
What to write, which existing code to follow, and the key code.

Run `<command>` → passes.

Commit: `<message in the project's style>`

## Final check
The task's "How to verify" and the definition of done: each command or action → what you see.

## Not in scope
What a builder might add by mistake.
````

Leave out a section that has nothing to say, but never the acceptance criteria, the steps or the final check. Match the length to the task: an S task is often one step on one page.

**A step is one piece of work with its own test and its own commit.** The project works after each one. Put a step after the steps it needs. Setup and docs belong to the step that needs them.

**The test comes first.** Write it in full, in the project's own test style, with real values. Cover the test scenarios in the task, with the failures that matter. Say why it fails before the step is built, so that the builder can tell the right failure from a broken test. If a test would prove nothing, such as for a config change, give a command that shows the result instead. If the project has no tests, do not add a test framework unless the task asks for one.

**Show only key code.** Code is key when a good builder could reasonably write it another way, and that way would be wrong: a formula, a query, a migration, a lock, an order of calls that matters. Describe the rest in a sentence, and name the existing code to follow.

**Leave nothing to fill in.** No "TODO", no "handle errors", no "same as step 1". Name the error and what must happen. Use no line numbers: name the function instead.

**Name one model per step,** by its short name, the weakest one that will do the step well:

| Model | For |
|---|---|
| `haiku` | Routine work in one or two files, where the plan settles everything |
| `sonnet` | Several files or layers, following a pattern the project has |
| `opus` | A new pattern, or a mistake is costly: money, security, private data, stored data |

Always name the recommended model, even if the user prefers Opus for everything. `Models: opus` at the top overrides the steps.

**The plan stands alone.** The criteria are copied because the builder may not be able to open the tracker. If the plan needs anything else from the ticket or its comments, copy that too.

## Facts and decisions

Facts are your job: look them up instead of asking. Decisions are the user's: recommend, then let them choose. A small choice with an obvious default needs no question: make it, and mark it "(assumed)". Ask in rounds of one to three numbered questions that do not depend on each other, each with your recommended answer, so that "yes to all" is a full reply.
