---
name: qa
description: Use when asked to test a finished task or a running web app like a real user — "/qa <task>", "/qa", "/qa <url>", "/qa <flow>", "test it like a user", "smoke-test", "click through it", "find bugs in the app". A fresh agent tests first, then the user gets short steps to confirm by hand. Not for unit tests or code review.
argument-hint: "[ticket, task file, plan file, URL or flow]"
---

# QA

Test `$ARGUMENTS` by using the product, not by reading the code. A `core:tester` agent does the testing, because it did not see the build and believes nothing about it.

- **A ticket, a task file or a plan file**: test that one task, as below.
- **A URL, a flow or nothing**: test the app. Go to "A whole app".

Follow this flow only, and start no other skill along the way. Fix nothing, not even a small bug: record it. When the result is recorded, stop: no push and no pull request.

## One task

### 1. Prepare

Read the task with its comments, the spec, the plan in `docs/plans/` or where the project keeps plans, and `docs/agents/flow.md`, which names the tracker. The plan may exist only on the task's branch, so look there too. Read a ticket with the tracker's own tools. If they are not available, work from the plan, which has the criteria.

- **Tracked files have uncommitted changes**, other than a waiting test result: show them, ask what to do, and wait. Never stash, commit or discard them on your own.
- **The build is not finished**: the task has no branch, or a step in the plan has no commit. Say what is missing, suggest `/implement`, and stop.
- **The result says `waiting`, and no product code changed since the commit it names**: the agent's part is done. Start the product and go to step 3.
- **The criteria in the plan, the task and the spec disagree**: show both texts, recommend one, and wait.

Switch to the task's branch and start the product from it, with local or test data, never production. A server that already runs may serve other code: use it only if you can tell that it serves this branch, otherwise start your own on a free port. Load the page or run a command once to see that it answers. If it does not start, that is a failure: record it as in step 4. Run the commands in the definition of done once too: one that fails now, and did not fail before the task, is also a failure.

Screenshots go in `qa-screens/<task>/` in the project. Before a new agent's test, remove the ones an earlier run left in that folder. Keep them out of git: add `qa-screens/` to the file that `git rev-parse --git-path info/exclude` names, if it is not ignored yet.

### 2. The agent's test

Launch one new `core:tester` agent, with `opus` for an L task. Give it:

- the acceptance criteria, the test scenarios and "how to verify", word for word
- how to reach the product, and the full path of the screenshot folder
- the nearest existing features to look at, one to three, chosen from what uses the changed files
- for an S task, that a short round is enough

Do not give it the plan, the diff, or your opinion of the build. On a second run, do not say what was fixed.

Its report is a claim. Check it:

1. **A pass** has evidence that shows the criterion. Open the screenshots. If the evidence is weak, send the same agent back once for that criterion.
2. **A failure** is real: repeat it yourself from its steps. Drop it only if the product did what the spec says, and tell the user that you did.
3. **The project** is unchanged: `git status` shows nothing new.

A failure is a criterion or scenario that is false, a nearby feature that this change broke, a command in the definition of done that this task broke, or a new bug of severity blocker or major: it crashes, loses data, does something twice, or does not do what the product says. Everything else goes under "Felt wrong" and never fails the test. A bug that was there before the task goes there too, marked "(not from this task)".

**Behaviour that no criterion or decision settles is an open question, not a failure**, even if you would build it another way. Ask it in the user's part, with your recommendation. If they want it changed, it becomes a new criterion, as described there.

If something failed, record it now as in step 4 and do not ask the user to test: the build will change.

### 3. The user's test

First write the result into the plan with the status `waiting`, not committed, so that nothing is lost if the session ends here.

Then give the user, in chat: one sentence on what the agent proved, the open questions if there are any, how to open the product, and numbered steps to do by hand.

- Cover each criterion that a person can see, and what the agent could not test. Join steps that belong together: at most about seven.
- Each step is one action with real values, then what they must see.
- Leave the product running, and say where. Never do a step for them.

End with how to answer: "all good", "3 failed: what you saw", or "skip". Then wait. Never answer for the user, and never count silence as a yes.

- **All good**: every step passed.
- **A step failed**: repeat it yourself to get the exact steps and the evidence. If you cannot repeat it, record it in the user's words.
- **Skip**: write "not tested by a person". This does not fail the test.
- **It works as written, but they want it different**: that is a change to the spec, not a failure. Agree on the new text, correct the spec first, then the task and the plan, and record the new or changed criterion as failed.

On a second run, ask only for the steps that failed and the ones the fixes touch. Keep the earlier answers for the rest.

### 4. Record

Write the result at the end of the plan. It replaces an earlier one, because git keeps the history. Without a plan, write it at the end of the task file, or as a comment on the ticket.

```markdown
## Test result

Status: passed | failed | incomplete | waiting
Tested commit: `<short hash>`, YYYY-MM-DD

| Check | Agent | Person |
|---|---|---|
| AC1 | pass: what it did and saw | pass |

### Failures
**F1 (major), AC2:** what is wrong, in one line.
1. The steps to repeat it, from a clean start.

Must happen: ...
Happens: ...
Evidence: the output, or `qa-screens/<task>/<name>.png`

### Open questions
- The behaviour that nothing settles, and the user's answer.

### Not tested
- What, and why.

### Felt wrong
- An opinion from the agent or the user.
```

Leave out a part that has nothing to say. **Passed** means that every criterion was seen to work, by the agent or by the user. If a criterion was seen by neither, the status is **incomplete**: say what it needs. The tested commit is the last one before this record. A later commit that changes product code makes the result out of date.

Commit only the file that holds the result, in the project's commit style, together with any spec or task file the user agreed to change. A task file that is not tracked stays that way. Stop what you started, and nothing else. Never close the task.

In chat, give the status, each failure in one line, what was not tested, what felt wrong, and the screenshot folder. If it failed, suggest `/implement` with the same task, which fixes the recorded failures. After that, `/qa` tests everything again. If it passed, suggest `/open-pr`.

## A whole app

1. **Target.** Use the URL. Without one, find a running dev server (`lsof -iTCP -sTCP:LISTEN -P | grep -E 'node|python|ruby|go'`), else start the project's dev script, else ask.
2. **Inventory.** List every flow before anything is tested: what the UI offers (menus, buttons, forms, links), then the README or the route list. If a flow was named, take only that one.
3. **Test.** Launch one `core:tester` agent with the flows, the URL and the full path of `qa-screens/` next to the report. Ask for the full round.
4. **Check** its report as above: look at the evidence, and repeat each blocker and major bug yourself.
5. **Report.** Write `QA-REPORT.md` in the project root, or in the scratchpad if there is no project. Overwrite an old one.

```markdown
# QA report: <url>, <date>

| # | Severity | Bug |
|---|---|---|
| 1 | blocker / major / minor / cosmetic | one line |

## Bugs
### 1. <title> (severity)
Steps to repeat, what must happen, what happens, and the evidence.

## Tested
- Each flow, with its outcome.

## Not tested
- Each gap (screen sizes, roles, browsers, backend) and why.

## Felt wrong
- Opinions.
```

End with the bug table and the path of the report.

## Ask first

Ask the user before anyone logs in with real credentials, pays, sends an email or a message, or sends real data to another service. The tester never does these: do them with the user, or put them in the user's steps.
