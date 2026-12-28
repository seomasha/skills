# Test phase build plan: `/qa` for one task

**Goal:** `/qa <task>` proves a built task by using the product: first a fresh `tester` agent, then the user by hand. `/qa` and `/qa <url>` keep testing a whole web app.

**Spec:** `docs/superpowers/specs/2026-12-28-main-flow-design.md`, and the design Sead approved in chat on 2026-12-28 (recorded there as decisions 27 to 32 in step 4).

## Files

- `plugins/core/agents/tester.md` (new): how to use a product, prove criteria and try to break it. The probes move here from `/qa`.
- `plugins/core/skills/qa/SKILL.md`: the two modes, the user's part, the record.
- `plugins/core/skills/implement/SKILL.md`, `plugins/core/agents/builder.md`: a recorded failure is a step to build.
- `plugins/core/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `README.md`: version 0.12.0 and the skill lists.
- `site/briefs.mjs`: move QA to "Main flow" after Implement with a new brief, and add Tester under "Agents".
- `docs/superpowers/specs/2026-12-28-main-flow-design.md`: the table, the decisions, the loose ends.

## Steps

- [x] **1. Write the agent and the skill, and change `/implement` and `builder`.**
- [x] **2. Check the browser facts:** the agent clicks through a page and a screenshot reaches the disk.
- [x] **3. Run each case in a fresh session** on throwaway projects outside `~/.claude`. Fix what fails and run it again.

| Case | Must happen |
|---|---|
| Web task with a planted bug | `failed` with the bug in the plan, committed, no steps for the user, no code changed |
| `/implement` on that plan | One failing test and one commit for the failure, nothing else rebuilt |
| `/qa` again | All criteria tested again, then numbered steps for the user, status `waiting` |
| The user answers "all good" | Status `passed`, one commit with only the plan |
| S task for a command line tool, no plan, the user reports a failure | The result is in the task file, status `failed` |
| A step has no commit | Stops, changes nothing |
| A command in the definition of done fails | Status `failed`, with the command as the failure |
| `/qa <url>` | `QA-REPORT.md` as before, no task flow |

- [x] **4. Update the lists, the README, the website and the flow document.** `node site/build.mjs` succeeds, and the page looks right in a browser.
