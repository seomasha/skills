---
name: ascii-diagram
description: Use when the user asks for an ASCII or text diagram, "draw this in ASCII", a box-and-arrow drawing for a terminal, README, code comment or commit message, or when an existing text diagram has crooked borders or arrows. Not for Mermaid, images or file trees.
argument-hint: "[what to draw, or a file]"
---

# ASCII Diagram

A text diagram has one job: a reader sees the shape faster than they could read it. It works only when every line meets, so a script checks each drawing before the user sees it.

## 1. Pick the shape

Read the code or text the diagram is about first. Draw only what is there; ask only if you cannot tell what to draw.

| The question it answers       | Shape                                                                 |
| ----------------------------- | --------------------------------------------------------------------- |
| What happens, in what order?  | Flow: top to bottom, choices as a box that ends in `?`                |
| Who calls whom, and when?     | Sequence: one column per part, time runs down, `┄` for replies        |
| What is it made of?           | Structure: boxes for parts, arrows for "uses"                         |
| Which states can it be in?    | States: one box per state, each arrow labelled with its trigger       |
| Which data belongs to which?  | Data: one box per table with its key fields, `1` and `n` on the lines |

At most about 9 boxes and 80 columns. For more, draw an overview, then one diagram per part.

## 2. Draw

- Characters: `─ ┄ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ▶ ◀ ▲ ▼`. No emoji, tabs or wide letters.
- Set each box's width from its longest label, plus one space on each side. Boxes in one column share a width.
- A line leaves a box through a tee (`├ ┤ ┬ ┴`). An arrowhead touches the box it points at.
- Labels go above a horizontal line or to the right of a vertical one, never inside the line.
- One main direction. If lines must cross, move the boxes first.

```
┌─────────┐              ┌─────────┐
│ Browser │              │   API   │
└────┬────┘              └────┬────┘
     │ POST /login            │
     ├───────────────────────▶│
     │ 200 + cookie           │
     │◀┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┤
┌────┴────┐              ┌────┴────┐
│ Browser │              │   API   │
└─────────┘              └─────────┘
```

## 3. Check

```bash
node "${CLAUDE_SKILL_DIR}/check.mjs" <<'EOF_DIAGRAM'
<the diagram>
EOF_DIAGRAM
```

It prints `OK`, or the line and column of each break. Fix and run again until it prints `OK`. If one break shifts a whole row, redraw that row. If `node` is missing, count the columns by hand and tell the user that the script did not run.

The script checks lines, not meaning. Read the diagram once against the source: every arrow points the right way, and no part is invented.

**Plain ASCII** (`+ - | >`): when the user asks for it, or the place it goes to cannot show the characters above. Run the script with `--ascii` and use what it prints.

## 4. Hand over

Give the exact checked text in a code block, with one line on what it shows. Write it to a file only when the user names one. Inside a code comment, add the same prefix to every line after the check.
