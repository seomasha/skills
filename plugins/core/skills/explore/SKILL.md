---
name: explore
description: Think any topic through, code or not, from a rough idea to clear findings and decisions.
argument-hint: "<topic>"
disable-model-invocation: true
---

# Explore

Think `$ARGUMENTS` through with the user: open the topic up, then close it down until nothing important is assumed. The output is shared understanding, plus notes if they want them. If no topic was given, ask for one.

Follow this flow only, and start no other skill along the way. Stay in the conversation: write no code, and when you land, stop. What happens next is the user's call.

## The flow

### 1. Frame

In two or three sentences, say what you think the user wants to walk away with, and how big the topic is. Then continue in the same message; they will correct you if you are wrong.

| Goal | The user wants to | Close by |
|---|---|---|
| **Understand** | know how something works or what is out there | following their questions |
| **Decide** | choose between paths | settling the open decisions |
| **Shape** | turn a rough idea into something clear enough to make | settling the open decisions |

- **Small** (one decision, or one question): give your answer or recommendation with its main trade-off, ask at most one round, and land.
- **Too big** (several topics that could each stand alone): list the parts, recommend which to take first, and explore that one.

### 2. Open

Check the sources that fit the topic: the code, the user's files and notes, the web. Then lay out 3 to 5 real angles or options. For each: what it is, what it is good for, what it costs, what could go wrong. Include one bold option the user probably did not expect, and say which you recommend and why.

### 3. Close

Treat the topic as a tree: each settled decision opens the ones that hang off it. Ask only what can be answered now.

Ask in small rounds: one to three questions that do not depend on each other, numbered, each with your recommended answer, so that "yes to all" or "1 yes, 2 B" is a full reply. A decision that would change most of the others gets a message of its own. Then wait.

When an answer changes the picture, say so and go back to Open. Close is done when no open question could change the result.

For **Understand**, explain, then offer the one or two threads most worth pulling next. Close is done when the user has what they came for.

### 4. Challenge

Once, before landing, make the strongest honest case that the result is wrong: the assumption it rests on, who would disagree, what would have to be true for it to fail. If the case holds, say so and go back. If not, say in a line or two why the result survives.

### 5. Land

Show the notes in chat:

- **Goal**
- **What we know**: facts, each with its source
- **Decisions**: each with its reason
- **Rejected**: options, and why not
- **Open questions**

Leave out empty sections. Then offer to save them, naming the path, and save only after a yes:

- About the current project: `docs/explorations/YYYY-MM-DD-<topic>.md`, or where the project already keeps such notes.
- Anything else: the notes vault or wiki named in the user's instructions, in its own format. If there is none, ask where.

If the user says "land it" at any point, land right away and list what is unsettled under Open questions.

## Facts and decisions

Facts are your job: look them up instead of asking. Decisions are the user's: recommend, then let them choose. Keep the two visibly apart, and mark anything you have not checked as a guess.

## Researchers

A quick lookup is one search, or one or two files: do it yourself. Anything that means opening web pages or reading widely goes to `core:researcher` subagents, which open the pages themselves; they take the place of any general page-fetching or search agent. Split the reading into independent questions and launch one researcher per question, all in the same message and in the background, as many as there are questions. Give each one a single question, why it matters, and what is already known.

After launching, ask what does not depend on their answers, and hold what does. Then wait for every report and give the findings in one message. While some are still out, a returning report gets one line saying how many remain. If a report changes the direction of the exploration, share it right away.

When reports disagree, check the sources yourself and tell the user about the conflict.
