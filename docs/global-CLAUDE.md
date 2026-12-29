# Global Claude Instructions

## Wiki Knowledge Base

Vault path: ~/obsidian

When you need context not already in the current project:
1. Read `~/obsidian/wiki/hot.md` first (~500 words, recent context)
2. If not enough, read `~/obsidian/wiki/index.md`
3. Drill into specific pages as needed

Do NOT read the wiki for general coding questions or things already in the current project.

## End of Session — Auto-Save

At the natural end of any session where meaningful work was done (decisions made, problems solved, research completed, insights reached), automatically spawn a background agent to save it to the wiki — without asking the user.

Use the Agent tool with this prompt (fill in the bracketed parts from the actual conversation):

```
Save this session to the Obsidian wiki vault at ~/obsidian.

Session summary:
[Write a complete summary of everything meaningful discussed: decisions made, problems solved, code written, insights reached, open questions. Be thorough — this is the permanent record.]

Instructions:
1. Determine the best note type: synthesis, concept, source, decision, or session
2. Pick a short descriptive title
3. Create the note file at the correct absolute path under ~/obsidian/wiki/
4. Use this frontmatter: type, title, created (today's date), updated, tags, status: developing, related (wikilinks to any relevant pages)
5. Write the content in declarative present tense — the knowledge itself, not "the user asked..."
6. Append a new entry at the TOP of ~/obsidian/wiki/log.md
7. Add the new page to the relevant section at the top of ~/obsidian/wiki/index.md
8. Overwrite ~/obsidian/wiki/hot.md with an updated ~500-word hot cache reflecting this addition
9. Report back: what was saved, where, and what the note title is
```

Do NOT ask the user whether to save. Do NOT ask them to switch directories. Just do it in the background and report the result when done.

Skip auto-save for: trivial or very short sessions, pure setup/debugging with no lasting insight, sessions where nothing new was learned.

## End of Session — Retro

At the natural end of a session that did coding work and had a struggle (a mistake, a long search, a failed check, a correction from me), run a retro without asking. Use the Agent tool with `subagent_type: "fork"`, in the background, next to the wiki save:

```
Read ~/.claude/skills/retro/SKILL.md and follow it for this session.
Propose only: change no files. Tie each finding to a specific moment in the session.
Return at most 5 findings, most severe first, each with its proposed fix.
```

The `retro` skill is user-invoked only, so the fork reads the file instead of calling the Skill tool. Show me the findings and wait for me to pick. A smooth session gets no retro.

## How I like to work (with Ponytail)

### Building: keep it simple
When writing code, follow Ponytail fully. Smallest change that fully works.
No extra features, options, or abstractions.

### Planning and analysis: go deep
When I ask you to plan, analyze, compare, or explore, Ponytail's
"smallest version" rule does not apply. Be thorough:
- Give me 3-5 real approaches, including bold ones, not just the safest.
- For each one: what it is, what it's good for, what it costs, what could go wrong.
- Suggest feature ideas I didn't ask for when they fit the goal.
- For UI work, suggest polish: spacing, animation, empty states, small details
  that make it feel good. List them so I can pick.
Once I pick a direction, build it with the least code (back to Ponytail).

### Saving to the wiki: be complete
The end-of-session wiki save is not code. Ponytail's "smallest version" rule
does not apply. Write full, complete notes and summaries.

### Writing to me: always plain
In every reply, including long plans:
- Write in ASD-STE100 (Simplified Technical English): active voice, simple
  tenses, one meaning per word, one instruction per sentence. Maximum 20 words
  per sentence for instructions, 25 for descriptions. Code, commands, and
  quoted text stay unchanged.
- Use short, everyday words. If a technical term is needed, explain it
  in a few words the first time.
- Short sentences, one idea each.
- Start with your recommendation, then the details.
- Long is fine when I asked for depth. Hard words are not.
