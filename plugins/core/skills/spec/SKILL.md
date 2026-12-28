---
name: spec
description: Turn an idea, a discussion or saved notes into one clear file that says what to build and why.
argument-hint: "[topic or notes file]"
disable-model-invocation: true
---

# Spec

Turn `$ARGUMENTS` and this conversation into one spec file that someone could build from without asking anything. If there is no topic and nothing to work from, ask what to specify.

Follow this flow only, and start no other skill along the way. Write the spec file and nothing else: no code, no task list. When the spec is approved, stop.

## The flow

### 1. Gather

Read what already exists: this conversation, the file the user named, notes on the topic in `docs/explorations/`, and the code the work will touch. Use the project's own words for things.

- **Too big** (parts that could each ship alone and be useful): list the parts, recommend which to specify first, and wait for the choice. One spec covers one part.
- **Too vague** (you cannot say who it is for or what changes for them): say what is missing, suggest `/explore`, and offer to continue here if the user prefers.

### 2. Fill the gaps

In a few lines, say what is already settled. Then ask only about decisions that are still open and would change what gets built. Do not reopen a settled one unless the code contradicts it.

Ask in rounds of one to three numbered questions that do not depend on each other, each with your recommended answer, so that "yes to all" or "1 yes, 2 B" is a full reply. Then wait. If nothing is open, ask nothing and go on.

Facts are your job: look them up instead of asking. Decisions are the user's. A small choice with an obvious default needs no question: make it, and list it under Decisions marked "(assumed)".

### 3. Write

Save to `docs/spec/YYYY-MM-DD-<topic>.md`, unless the project's instructions name another place for specs. A folder that another tool made is not a reason to move. If a spec for this topic exists, update it instead of adding a second one, and set it back to `draft`.

### 4. Cold read

Once the file is saved, and not in the same message, launch one `core:cold-reader` agent. Give it the path of the spec and nothing else: no summary, no background, no hints. What it cannot understand, the next reader will not understand either.

Sort what it reports:

- **A fact or unclear wording**: fix it in the spec yourself.
- **A real decision**: ask the user, in the same style as step 2, then update the spec.
- **Would not change what gets built**: drop it.

Run it once. Run it again only if the answers changed a large part of the spec. Skip it when the work is one small change, and say that you skipped it.

### 5. Approve

In chat, give the path, a summary of two or three sentences, the "Done when" checks, the files that change, every assumed decision, and what the cold read changed. Ask for approval or changes.

After a clear yes, set the status to `approved`. Commit only if the user asks.

## The file

```markdown
# <Title>

Status: draft
Date: YYYY-MM-DD

## Summary
What we build and why, in three or four sentences.

## Problem and value
Who has the problem, what it costs them today, and what gets better for them and for the product.

## How it works
What the user sees and does, step by step, including what happens when something is empty, fails or is not allowed.

## Done when
- **AC1:** a result that is either true or false.
- **AC2:** ...

## Not included
What we leave out, and why.

---

## Technical decisions
- **The decision in one plain sentence.** The reason, then the detail.
- **A choice you made without asking (assumed).** The reason, then the detail.

## What changes
Based on commit `<short hash>`. This is the expected route: the checks and decisions are fixed, but the files can change with a reason.

| File | Today | After |
|---|---|---|
| `path/to/file` | What it does now | What changes in it |
| `path/to/new-file` (new) | | What it is for |

**Also affected, no change expected:** what depends on these files, and why it keeps working.

### Before and after
The diagrams, and any data shape or interface that changes.

## Testing
What to test and at which level, naming the checks it covers.

## Open questions
Only questions that do not block the work.
```

Leave out a section that has nothing to say. Match the length to the work: a small change fits on one page.

**Above the line is for everyone.** Someone in product, with no technical background, reads that part alone and knows what they get and why it matters. Write short sentences in everyday words, with no code names, no libraries and no database terms. If the work has no visible interface, describe what it changes for the people who depend on it.

**Below the line is for the builder.** Cover the data, the interfaces, and the choices that are expensive to change later. Leave out the order of work.

**What changes shows the real size of the work.** Open every file before you list it, and search for what uses it. List each file that is added, changed, renamed or deleted, tests and docs included, and mark it (new), (renamed) or (deleted). Give each one or two sentences that name the functions, fields or endpoints involved. Use no line numbers. When a data shape or an interface changes, show it before and after in a short snippet. Leave out all other code: this is a map, not the implementation. If the project has no code yet, list the main files to create and leave out the commit.

**Draw only what changes shape.** When a flow, a data model or the links between parts change, draw one Mermaid diagram of it before and one after, at the same level of detail, with the new parts marked. A new action by the user, or data that takes a new path, is a changed flow; a snippet or a sketch does not replace its diagram. For something entirely new, draw only the after. For a screen whose layout changes, make a plain text sketch before and after. If none of these change, draw nothing.

**Checks are the contract.** Tasks, tests and reviews refer to them by number. Each one describes a result someone can observe, not how it is built. Cover the failures that matter as well as the normal path, and leave out checks that any sensible build would pass anyway. Once the spec is approved, never renumber them: add new ones at the end.

Never invent a number, a user or a benefit. If the value is not known, say so.
