---
name: open-pr
description: Open the pull request for one tested task, with its proof and screenshots, and wait until the automatic checks pass.
argument-hint: "[ticket, task file or plan file]"
disable-model-invocation: true
---

# Open PR

Open one GitHub pull request for the task in `$ARGUMENTS`, so that a reviewer who knows nothing about it can judge it from the text alone. If no task was named, use the one from this conversation or from the current branch. If that leaves a choice, ask.

Follow this flow only, and start no other skill along the way. The user started this, so do not ask before you push or open the pull request: stop only where this flow says so. Fix no code, not even a lint error, and never rewrite a commit, skip a hook or force a push. Never merge, and never close the task.

## The flow

### 1. Read

Read the task with its comments, the spec, the plan in `docs/plans/` or where the project keeps plans, its `## Test result`, and `docs/agents/flow.md`, which names the tracker and the definition of done. The plan may exist only on the task's branch, so look there too. Without a plan, the test result is in the task file or in a comment on the ticket. Read a ticket with the tracker's own tools. If they are not available, work from the plan, which has the criteria.

- **The remote is not on GitHub, or `gh auth status` fails**: say so, and stop.
- **The task has no branch, or its pull request is already merged or closed**: say so, and stop.
- **Tracked files have uncommitted changes**: show them, ask what to do, and wait. Never stash, commit or discard them on your own. Then switch to the task's branch.

The test result decides what happens next:

| Test result | Do |
|---|---|
| None, or `waiting` | Suggest `/qa` with the same task, and stop |
| `failed` | Suggest `/implement` with the same task, and stop |
| Out of date: `git diff --name-only <tested commit> HEAD` shows more than the plan, the spec and the task | Name the files, suggest `/qa`, and stop |
| `incomplete` | Go on, and open a draft |
| `passed` | Go on. If a person skipped their part, the pull request says "not tested by a person" |

### 2. Check

A push publishes, and it cannot be taken back. Fetch, and find the base branch in the project's instructions or from its recent pull requests; otherwise it is the default branch. Then do all of these before you push:

1. **Conflicts**: `git merge-tree --write-tree origin/<base> HEAD` fails when there are any. Show the files, and stop. Solving them changes tested code, so `/qa` has to run again after it.
2. **The project's checks**: the commands in the definition of done, and every lint, format and type check that CI or a hook will run and that works here. Use the form that only checks and writes nothing.
3. **Commit messages**: compare them with the rule in the project's instructions, hooks or CI. If one breaks the rule, show it with a better one, and ask.
4. **Secrets and private data**: search every commit, because a secret that a later commit removed is still published: `git log -p origin/<base>..HEAD`. Use the project's own scanner too, if it has one. Look for keys, tokens, passwords, connection strings, data of real people, and files that do not belong in git, such as `.env`, a database or a dump. Fake values in tests are fine.
5. **Screenshots**: open each one you will attach, and look for the same things. In a public repository, everyone can see them.

**A secret or private data**: stop, and name the file, the commit and the kind, never the value. Recommend how to take it out of the history, and do it only after a yes. If it was pushed before, it must also be replaced, because someone may have it.

**A check that fails** because of this task is a failure: record it as in step 4, and stop. One that fails on the base branch too is not: mention it in the pull request.

### 3. Open

Push the branch. If a hook refuses the push, treat it as a check that fails.

- **The task has no open pull request**: `gh pr create`, with the base branch, and `--draft` for an incomplete test.
- **It has one**: update its text with `gh pr edit`, and keep what other people added. Mark a draft as ready when the test has passed since.

**Title**: in the style of the project's recent pull requests, with the ticket ID if they have it.

**Text**: write it to a file outside the project, and pass it with `--body-file`. If the project has a pull request template, fill in every part of it, and add the parts below that it does not cover. Tick a box only if you saw that it is true. Otherwise use this:

```markdown
## What and why
What works now that did not work before, and why it matters. Two or three sentences.

Task: <link, or the words that make the tracker close it on merge, such as `Closes #12` or `Fixes HRA-15`>
Spec: <link>
Plan: <link>

## Acceptance criteria
| Criterion | Proof |
|---|---|
| **AC1:** word for word from the task | What was done and seen, by an agent, a person or both |

## Screenshots
![AC1: what it shows](qa-screens/<task>/AC1-total.png)

## Changes from the plan
- What is different, and why.

## Look closely at
- `path/to/file`: the risk or the choice that needs a second opinion.

## Not tested
- What, and why.
```

- Leave out a part that has nothing to say, but never the criteria: the review measures the code against them. An S task needs no "Look closely at". For an M or L task, name one to three places, chosen from what is costly to get wrong.
- Take the proof from the test result. Never claim more than it says.
- Link to files with a full URL that holds the commit hash. A relative link does not work there, and a link to the branch dies with it.
- Take only screenshots that prove a criterion, about six at most. Reference each one in the text by its path from the project root, and pass the same path with `--attach`, from the project root. The files stay out of git. If this `gh` has no `--attach`, say in chat where the screenshots are, and leave that part out.

Then read the pull request back. Check that the text is whole, that every image points to an uploaded file, and that the commits are only this task's.

### 4. Watch

Wait for the checks with `gh pr checks <number> --watch`, in the background. They can take a minute to appear. If none does, find out whether the project has any, and say what you found. After 30 minutes, or when a check waits for a person, say which one, and stop waiting.

For each check that fails, read its log (`gh run view <run> --log-failed`) and find the cause:

- **This task**: record it, and stop.
- **Something outside**, such as the network or a service that is down: run it again once with `gh run rerun <run> --failed`. If it fails again, tell the user.
- **It fails on the base branch too**: tell the user. It is not this task's failure.

**To record a failure**, set the `Status` in the test result to `failed` and add it under `### Failures`, in the form that is there or this one:

```markdown
**F1 (major), CI:** what is wrong, in one line.
1. The command that repeats it here.

Must happen: ...
Happens: ...
Evidence: the lines of the output that matter, and the link to the run.
```

Commit only the file that holds the result, in the project's commit style, and do not push it. A task file that is not tracked stays that way. Then suggest `/implement` with the same task, `/qa` after it, and this again: it updates the same pull request.

### 5. Finish

When the checks pass, or the project has none, and the pull request is not a draft:

- **A ticket**: add the link to the pull request, unless the tracker already shows it, and move the ticket to the status for work in review. If there is no such status, leave it.
- **A task file**: if it is not tracked, set its `Status` to `in review`. If it is tracked, leave it, because a new commit would start the checks again.

**Ask for the next review** if the pull request already has a review that contains `<!-- pr-review:v1 -->` on an older commit, and the project has both a `re-review` label (`gh label list`) and a workflow in `.github/workflows/` that runs `pr-review` when a label is added: `gh pr edit <number> --add-label re-review`. CI then reviews again and removes the label. Without that workflow, do not add the label: nothing would react to it.

In chat, give:

- **Pull request**: the link, and whether it is ready or a draft.
- **Checks**: passed, failed or none, with each failure in one line.
- **For you to know**: what was not tested, and what was already broken before this task.

If it is ready and the checks pass, suggest `/pr-review` with its number, or say that CI reviews it if you added the label or a review workflow already runs. If it is a draft, say what it still needs.
