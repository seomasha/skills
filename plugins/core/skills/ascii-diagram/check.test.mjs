import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('check.mjs', import.meta.url))
const run = (input, ...args) => spawnSync('node', [script, ...args], { input, encoding: 'utf8' })

const good = `
┌───────┐  save  ┌──────┐
│ Žurka ├───────▶│ Disk │
└───┬───┘        └──────┘
    │ no
    ▼
┌───────┐
│ Error │
└───────┘
`
const bad = {
  'short row': good.replace('│ Error │', '│ Error│'),
  'long row': good.replace('│ Error │', '│ Error  │'),
  'short border': good.replace('└───────┘\n', '└──────┘\n'),
  'arrow off its line': good.replace('    ▼', '   ▼'),
  'arrow short of its box': good.replace('├───────▶│', '├──────▶ │'),
  'gap in a line': good.replace('├───────▶', '├── ────▶'),
  'line leaves a border with no tee': good.replace('┬', '─'),
  'wide character': good.replace('Error', '❌rror'),
  'tab': good.replace('│ no', '│\tno'),
  'unsupported line style': good.replace('┌───────┐\n', '╔───────┐\n'),
  'too wide': good.replace('│ no', '│ ' + 'x'.repeat(80)),
  'empty': '\n',
}

test('accepts an aligned diagram', () => {
  const r = run(good)
  assert.equal(r.status, 0, r.stderr)
})
for (const [name, input] of Object.entries(bad))
  test(`rejects: ${name}`, () => {
    const r = run(input)
    assert.equal(r.status, 1)
    assert.match(r.stderr, /line \d+|empty/)
  })
test('--ascii keeps every column', () => {
  const out = execFileSync('node', [script, '--ascii'], { input: good, encoding: 'utf8' })
  assert.match(out, /\| Žurka \+------->\| Disk \|/)
  assert.doesNotMatch(out, /[─-╿▲▶▼◀]/)
})
