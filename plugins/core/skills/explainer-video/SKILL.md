---
name: explainer-video
description: Use when the user asks for an explainer video, a narrated video, an animated walkthrough or an MP4 that explains something, such as code, a feature, a pull request, a plan or a concept. Not for screen recordings, editing existing footage, or a page to read.
argument-hint: "[what to explain, or a file]"
---

# Explainer Video

Make a short narrated MP4. You write the scenes in one HTML file. `render.mjs` speaks the narration, times the pictures to it, and makes the video with captions. It needs Chrome, `ffmpeg` and Node 22 or newer.

## 1. Understand

Read the real source first. Look up the facts that you are not sure of. Then settle, from the conversation where you can:

- **Viewer**: who watches, and what they already know. Default: the user.
- **Point**: the one thing they know at the end. One video, one point.
- **Example**: one concrete case, with real names and values, from start to end.
- **Length**: 60 to 90 seconds unless the user says otherwise. That is about 130 to 200 spoken words, in 4 to 7 scenes.

## 2. Write the script, and agree on it

Order: the problem the viewer has, the answer in one sentence, the example step by step, the limit or the catch, the point again.

Write for the ear: short sentences, one idea each, everyday words. Spell a name the way it sounds if the voice would read it wrong.

Show the user a table with one row per scene: the narration, and what is on the screen while it is spoken. Wait for a yes. If the user asked you not to stop, continue and show the table at the end.

## 3. Build the scenes

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Topic</title>
<style>
  :root { --bg: #14151a; --ink: #f4f1ea; --accent: #ffb454; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 44px/1.35 system-ui, sans-serif; }
  .scene { position: relative; box-sizing: border-box; width: 1920px; height: 1080px; padding: 110px 140px; display: grid; align-content: center; gap: 48px; }
  h1, p { margin: 0; } h1 { font-size: 104px; line-height: 1.1; }
  [data-beat] { animation: enter .6s var(--at) cubic-bezier(.2, .7, .2, 1) both; }
  @keyframes enter { from { opacity: 0; translate: 0 30px; } }
</style></head><body>
<section class="scene">
  <h1 data-beat="1">Every line needs a partner</h1>
  <p data-beat="2">No partner, and the drawing is broken.</p>
  <ol class="say">
    <li>Every line in a text diagram needs a partner.</li>
    <li>If one side has no partner, the drawing is broken.</li>
  </ol>
</section>
</body></html>
```

- Each `li` in `.say` is one spoken line and one caption. It is never on the screen.
- `data-beat="2"` puts an element on line 2: `--at` holds the second that line starts. Use `var(--at)`, or `calc(var(--at) + .4s)`, as the delay of any CSS animation. SVG works too: animate `stroke-dashoffset` to draw an arrow.
- Move things with CSS animations only. Script timers, canvas and `transition` do not reach the video.
- One idea on the screen at a time. Show the thing itself: the code, the box that moves, the number that changes. The screen holds a few key words, not the narration.
- Something changes at each line. A scene that holds still for more than about 6 seconds needs another beat, or a cut.
- Text is at least 36px. Keep the lowest 120px free for the captions. Colour is never the only signal.
- Everything is inside the file or next to it. The renderer stops at a network load. Leave out secrets and personal data found in the source.

## 4. Check, then render

```bash
node "${CLAUDE_SKILL_DIR}/render.mjs" <topic>.html <topic>.mp4 --check
```

This names each mistake it finds, then makes one picture with the end of every beat. Open the picture. Look for overlapping or tiny text, an element that comes too early or too late, and a beat where nothing changes. Compare every name, number and arrow with the source. Fix and run it again until it is clean.

Then run the same command without `--check`. It writes the MP4 and an `.srt` caption file. A 40-second video takes about 20 seconds; run a long or busy one in the background.

**Voice.** The default is the built-in macOS voice. `--voice <name>` picks another one (`say -v '?'` lists them); use one that speaks the language of the script. It sounds a little robotic, and Apple allows its voices for personal, non-commercial use only. For a public or commercial video, use the user's own recording or another voice service that they choose: give each `li` a `data-audio="file.mp3"`. With no voice at all, add `--silent`: the captions carry the words.

## 5. Hand over

Save where the user says, or in the temporary directory as `<topic>.mp4`. Open the video for the user. Give the full paths, the length, which voice it uses, and anything in it that is a guess. Say that you checked still pictures and not the sound: you cannot hear it. Upload it only when the user asks.
