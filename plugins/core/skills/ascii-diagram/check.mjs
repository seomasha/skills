// Checks that every line in a text diagram connects. Reads the diagram from stdin.
// Usage: node check.mjs [--ascii] < diagram.txt     --ascii prints it with + - | > instead
import { readFileSync } from 'node:fs'

const MAX = 80
const step = { U: [-1, 0, 'D', 'above'], D: [1, 0, 'U', 'below'], L: [0, -1, 'R', 'to the left'], R: [0, 1, 'L', 'to the right'] }
// Each character: the sides where it needs a line, and its plain ASCII form.
const lines = {
  '─': ['LR', '-'], '┄': ['LR', '.'], '│': ['UD', '|'],
  '┌': ['RD', '+'], '┐': ['LD', '+'], '└': ['UR', '+'], '┘': ['UL', '+'],
  '├': ['URD', '+'], '┤': ['ULD', '+'], '┬': ['LRD', '+'], '┴': ['ULR', '+'], '┼': ['ULRD', '+'],
  '▶': ['L', '>'], '◀': ['R', '<'], '▲': ['D', '^'], '▼': ['U', 'v'],
}
const points = { '▶': 'R', '◀': 'L', '▲': 'U', '▼': 'D' }

const text = readFileSync(0, 'utf8')
const grid = text.split(/\r?\n/).map(l => [...l])
const at = (r, c) => grid[r]?.[c] ?? ' '
const problems = text.trim() ? [] : ['The diagram is empty']

grid.forEach((row, r) => {
  const report = (c, message) => problems.push(`line ${r + 1}, column ${c + 1}: ${message}`)
  if (row.length > MAX) report(MAX, `the line has ${row.length} characters, the limit is ${MAX}`)
  row.forEach((ch, c) => {
    if (/[\t\p{M}\p{Emoji_Presentation}\u200b-\u200d]|[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/u.test(ch))
      return report(c, 'this character is not one column wide (tab, emoji, wide letter)')
    if (!lines[ch]) {
      if (/[\u2500-\u257f]/.test(ch)) report(c, `${ch} is not supported, use ─ ┄ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼`)
      return
    }
    for (const side of lines[ch][0]) {
      const [dr, dc, opposite, where] = step[side]
      if (!lines[at(r + dr, c + dc)]?.[0].includes(opposite)) report(c, `${ch} has no line ${where}`)
    }
    if (points[ch]) {
      const [dr, dc] = step[points[ch]]
      if (at(r + dr, c + dc) === ' ') report(c, `${ch} points at an empty space`)
    }
  })
})

if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else console.log(process.argv.includes('--ascii') ? text.replace(/[─-╿▲▶▼◀]/g, ch => lines[ch][1]) : 'OK')
