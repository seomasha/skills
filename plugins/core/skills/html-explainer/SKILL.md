---
name: html-explainer
description: Use when the user asks for an HTML page, visual explainer or interactive page that explains or represents something, such as code, a pull request, a plan, a spec, data or a concept ("explain this in HTML", "make a page that shows how this works"). Not for product UI, slides or a text diagram.
argument-hint: "[what to explain, or a file]"
---

# HTML Explainer

Make one HTML file that lets a reader understand the subject faster than the source does. The pictures explain; the words support them.

## 1. Understand

Read the real source first: the code, the diff, the document or the data. For a topic with no source, look up the facts that you are not sure of.

Then settle three things. Take them from the conversation, and ask only when a wrong guess would change the whole page:

- **Reader**: who opens it, and what they already know. Default: the user.
- **Question**: the one question the page answers.
- **Example**: one concrete case, with real names and values, that runs through the whole page.

## 2. Choose the picture

| The subject is                | Show                                                             |
| ----------------------------- | ---------------------------------------------------------------- |
| A process or a request        | The steps in order, with the example's data changing at each one |
| A change or a pull request    | Before and after, side by side, with only the difference marked  |
| A system                      | Parts and arrows, with one path through it highlighted           |
| A choice between options      | A table with the same rows for each option, and the pick marked  |
| Numbers                       | A chart with labelled values                                     |
| An algorithm or a formula     | A control the reader moves, and the result that follows          |

Add interaction only where a change by the reader teaches something: a step button, a slider, a before/after switch. The page must make sense before anyone clicks.

## 3. Write the page

In this order:

1. **Title and answer**: the answer to the question, in one or two sentences.
2. **Main picture**: the whole subject at a glance.
3. **Walkthrough**: the example, step by step. Each part has a heading that states its point, a picture or a snippet, and at most three short sentences.
4. **Limits**: what goes wrong, what is left out, what is a guess.
5. **Sources**: the files with line numbers, or the links.

Rules for the file:

- One file. CSS, JavaScript, SVG and images are inside it. It loads nothing from the network, so it opens offline and leaks nothing.
- Draw with HTML, CSS and inline SVG. Real text in the drawings, not pictures of text.
- `lang`, `charset`, `viewport` and `<title>` are set. Headings go in order. Controls are real `<button>` and `<input>` elements with labels.
- System fonts, one accent colour, body text of at least 16px, lines of at most about 70 characters. Colours are CSS variables, with a dark set under `prefers-color-scheme`. Colour is never the only signal.
- It works from 390px wide. A wide table, drawing or code block scrolls inside its own box.
- Sections are as tall as their content, with no full-screen heights. Motion stops under `prefers-reduced-motion`.
- Escape `<`, `>` and `&` in code and quoted text. Leave out secrets, tokens and personal data found in the source.

Save it where the user says. If they name no place, use `<topic>.html` in the temporary directory, so the project stays clean.

## 4. Check

```bash
bash "${CLAUDE_SKILL_DIR}/check.sh" <page>.html
```

It fails if the page loads something from the network. It then makes two pictures, one at desktop width and one at phone width. Open both and look for cut or overlapping text, arrows that miss their target, weak contrast and empty space. Fix and run it again until both are clean. The pictures show only the theme this computer uses, so check the contrast of the other set of colours in the CSS. If the pictures end before the page does, give a height as the second argument.

If Chrome is missing, the script says so: check with another browser tool, or tell the user that nobody has seen the page.

Then check what the script cannot. Try each control once if you have a browser tool; if not, say that the controls are untested. Compare every name, number and arrow with the source.

## 5. Hand over

Open the page for the user. Give its full path, what it answers in one sentence, and anything on it that is a guess. Publish or commit it only when the user asks.
