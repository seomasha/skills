---
name: create-tasks
description: Split an approved spec into tasks an agent can build and prove one by one, in your tracker or in local files.
argument-hint: "[spec file]"
disable-model-invocation: true
---

# Create tasks

Split the spec in `$ARGUMENTS` into tasks. Each task becomes one pull request, and an agent with no background can build it and prove that it works from the task and the spec alone. If no spec was named, use the one from this conversation, or the only approved one that has no tasks yet. If that leaves a choice, ask.

Follow this flow only, and start no other skill along the way. Write no code, and no steps for how to build a task: a plan made now is out of date by the time someone picks the task up. When the tasks are published, stop.

## The flow

### 1. Read

Read the whole spec, the code it touches, and `docs/agents/flow.md`, which holds the project's settings.

- **The spec is a `draft`**: say so, and ask whether the user approves it as it is. Do not go on without a yes. After a yes, set it to `approved`.
- **There is no spec**: suggest `/spec`. If the work is small, offer to continue from the conversation instead; the tasks then number their own checks from AC1.
- **The spec no longer fits the code**: show where, and settle it with the user before you split anything.
- **Tasks for this spec already exist**, in `docs/tasks/` or in the tracker: update them instead of adding a second set. Leave a task that is started or closed as it is, and put what is missing in a new one.
- **The settings file or one of its parts is missing**: look for the answer in the project first (instructions, scripts, CI, ticket numbers in the git log). Then propose the tracker and a definition of done in one message, and wait. After a yes, write the file and add a one-line link to it in the project's `CLAUDE.md`.

```markdown
# Flow settings

## Tracker
Linear, team HRA. (Or: Jira, project ABC on example.atlassian.net. Or: local files in docs/tasks/.)

## Definition of done
What must be true for every task, with the command that proves it where there is one.
- `npm run lint` reports no errors.
```

### 2. Split

- **One working result per task.** A task cuts through every layer it needs, so that someone can see or run the result when it merges. "Database first, screen later" is the wrong cut. The project must work after each merge.
- **As few as possible.** Split only where the parts can be reviewed and merged alone. A small spec is one task. Setup, tests and docs belong to the task that needs them.
- **Preparation comes first.** If a change to the existing code makes the rest easy, it can be a task of its own.
- **A wide mechanical change is the exception**, such as a rename across the whole project. Add the new form beside the old, move the callers over in groups, then remove the old form: one task each, in that order.
- **A blocker is a real need.** Task B is blocked by task A only if B cannot be built or proved without A. Two tasks that change the same file are not blockers of each other, but say so, because they should not run at the same time.

Size comes from scope and risk, never from hours:

| Size | Means |
|---|---|
| **S** | One or two files, and the way to do it is clear |
| **M** | Several files or layers, following patterns the project has |
| **L** | A new pattern, or a mistake is costly: money, security, private data, stored data |

Split an L task again. If it cannot be split, say why in its description.

### 3. Agree

Show the list in chat before you write any file: for each task its code, title, size, blockers and what works after it. Then show which task covers each check of the spec, and which tasks change the same file. Every check needs a task.

Say where you were unsure about a cut and what you recommend. Ask for approval or changes, and wait.

### 4. Write

Write one file per task in `docs/tasks/<topic>/`, named `T1-<slug>.md`, in an order where blockers come first. With a tracker these are drafts; without one they are the tasks.

Once all are saved, and not in the same message, launch one `core:cold-reader` agent. Give it the path of the folder and nothing else: no summary, no background, no hints. Sort what it reports:

- **A fact or unclear wording**: fix it in the task yourself.
- **A real decision, or a fault in the spec**: ask the user, then update the spec and the task together.
- **Would not change what gets built**: drop it.

Run it once. Skip it when there is a single S task, and say that you skipped it.

### 5. Publish

**Local files:** the tasks are ready. Give the folder, what the cold read changed, and which tasks can start now.

**A tracker:** say where the tasks will go, how many there are, and what the cold read changed. Then ask for a yes, because other people will see them. The ticket links to the spec, so the spec must be pushed first. If it is not, say so and offer to commit and push it.

After the yes:

1. Create the tickets with the tracker's own tools, blockers first. If those tools are not available, say so, keep the drafts and stop.
2. Write each new ticket's ID into its draft as soon as it exists, so that a run that breaks off can continue without making duplicates.
3. Replace T1, T2 with the real IDs everywhere in the text, and set the blockers as real links in the tracker. Set the tracker's own size field only if its scale fits.
4. Read the tickets back and check the text and the links. Then delete the drafts you made: the tracker is now the only copy.

Give the list of tickets with links, and say which can start now.

## The task

```markdown
# T2: <what works after this task>

Status: todo
Size: M
Blocked by: T1
Spec: docs/spec/YYYY-MM-DD-<topic>.md

## Description
What works after this task that did not work before, and why it matters. Name the technical decisions in the spec that apply.

## Acceptance criteria
- **AC3:** the check, word for word from the spec.
- **Extra:** a result this task needs that is not a check in the spec.

## Test scenarios
- A situation with real values → what must happen.

## How to verify
- A command or an action → what you see when it works.

## Not in scope
- What a builder might add by mistake, and the task that has it, if any.

## Expected files
- `path/to/file`: what changes in it.

## Definition of done
- The list in `docs/agents/flow.md`.
- Anything special to this task.
```

In a tracker, the title, status and blockers go in their own fields instead of the text. Leave out a section that has nothing to say, but never the acceptance criteria or how to verify.

**Each section has one job.** Acceptance criteria say what must be true. Test scenarios are the cases that show it, with the failures that matter. How to verify is what the agent does to see it with its own eyes. The definition of done is the same for every task, so do not repeat it.

**A check sits on the task that makes it true.** If a check needs several tasks, put it on the last one, and give the earlier ones an "Extra" of their own.

**The agent must be able to verify alone.** Use commands that exist in the project, and run the ones that are safe to run before you write them down. If a command or test only exists after the task, say so. If a step needs a person, an account or a secret, say which.

**Expected files are a guide.** They come from the spec's "What changes" and show which tasks touch the same file. The builder can change them with a reason. Use no line numbers and no code.

## Facts and decisions

Facts are your job: look them up instead of asking. Decisions are the user's: recommend, then let them choose. Ask in rounds of one to three numbered questions, each with your recommended answer, so that "yes to all" is a full reply.
