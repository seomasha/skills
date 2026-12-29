import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('inventory.mjs', import.meta.url))
const home = realpathSync(mkdtempSync(join(tmpdir(), 'inventory-')))
const put = (path, text) => {
  mkdirSync(dirname(join(home, path)), { recursive: true })
  writeFileSync(join(home, path), text)
}
const call = (id, name, input = {}) => JSON.stringify({
  type: 'assistant', timestamp: '2026-12-01T10:00:00Z', message: { content: [{ type: 'tool_use', id, name, input }] },
}) + '\n'

const list = {
  installed: [
    { id: 'big@m', scope: 'user', enabled: true, version: '1.0.0' },
    { id: 'small@m', scope: 'user', enabled: true, version: '1.0.0' },
    { id: 'stripe@m', scope: 'user', enabled: false, version: '1.0.0' },
    { id: 'elsewhere@m', scope: 'project', enabled: true, projectPath: '/other' },
  ],
  available: [
    { pluginId: 'deploys@claude-plugins-official', name: 'deploys', marketplaceName: 'claude-plugins-official', description: 'Works with Vercel', installCount: 9000 },
    { pluginId: 'vercel@claude-plugins-official', name: 'vercel', marketplaceName: 'claude-plugins-official', description: 'Deploy', installCount: 5 },
    { pluginId: 'other@x', name: 'other', marketplaceName: 'x', description: 'Nothing here' },
  ],
}
put('bin/claude', `#!/usr/bin/env node
const a = process.argv.slice(2).join(' ')
const list = ${JSON.stringify(list)}
if (a === 'plugin list --json') console.log(JSON.stringify(list.installed))
else if (a === 'plugin list --available --json') console.log(JSON.stringify(list))
else if (a === 'plugin details big@m') console.log('Big One (big) 1.0.0\\n  Skills (2)  one, two\\n  Always-on:   ~5,390 tok')
else if (a === 'plugin details small@m') console.log('small 1.0.0\\n  Skills (0)\\n  Agents (0)\\n  Always-on:   ~0 tok')
else if (a === 'mcp list') process.env.MCP_FAILS ? process.exit(1) : console.log('claude.ai Mail: https://x - ✔ Connected\\nplugin:small:db: https://y (HTTP) - ✔ Connected')
`)
chmodSync(join(home, 'bin/claude'), 0o755)
put('.claude.json', JSON.stringify({ skillUsage: { 'big:one': { usageCount: 7, lastUsedAt: Date.parse('2026-12-02') } } }))
put('linked/SKILL.md', `---\nname: linked\ndescription: ${'x'.repeat(394)}\n---\n`)
mkdirSync(join(home, '.claude/skills'), { recursive: true })
symlinkSync(join(home, 'linked'), join(home, '.claude/skills/linked'))
put('.claude/skills/manual/SKILL.md', '---\nname: manual\ndescription: Long text\ndisable-model-invocation: true\n---\n')
put('.claude/projects/-app/a.jsonl', call('1', 'mcp__plugin_small_db__q'))
// A resumed session repeats call 1. The mail call exists only in a subagent's transcript.
put('.claude/projects/-app/b.jsonl', call('1', 'mcp__plugin_small_db__q'))
put('.claude/projects/-app/b/subagents/c.jsonl', call('2', 'mcp__claude_ai_Mail__send'))
put('.claude/projects/-private-tmp-x/d.jsonl', call('3', 'mcp__claude_ai_Mail__send'))
put('project/keep', '')

const run = (args = [], env = {}) => spawnSync('node', [script, ...args], {
  cwd: join(home, 'project'), encoding: 'utf8',
  env: { ...process.env, HOME: home, USERPROFILE: home, PATH: join(home, 'bin') + delimiter + process.env.PATH, ...env },
})
const row = (out, name) => out.split('\n').find(l => l.startsWith(`${name} | `))

test('joins cost with use', () => {
  const { stdout, stderr } = run()
  assert.equal(stderr, '')
  assert.equal(row(stdout, 'big@m'), 'big@m | user | 1.0.0 | 5390 | 1/2 | 7 | 0 | 0 | 0 | 2026-12-02 | 0 | 0')
  assert.equal(row(stdout, 'small@m'), 'small@m | user | 1.0.0 | 0 | 0/0 | 0 | 0 | 1 | 0 | 2026-12-01 | 1 | 0')
  assert.ok(stdout.indexOf('big@m') < stdout.indexOf('small@m'))
  assert.equal(row(stdout, 'stripe@m'), 'stripe@m | user')
  assert.ok(!stdout.includes('elsewhere'))
})
test('counts subagent calls, and ignores temporary folders as projects', () => {
  assert.equal(row(run().stdout, 'claude.ai Mail'), 'claude.ai Mail | ✔ Connected | 2 | 2026-12-01 | 1 | 0')
})
test('finds linked skills, and gives user-only skills no cost', () => {
  const { stdout } = run()
  assert.match(row(stdout, 'linked'), /^linked \| skill \| user \| auto \| 100 \| 0 \| never/)
  assert.match(row(stdout, 'manual'), /user-only \| 0 \|/)
})
test('warns when a claude command fails', () => {
  assert.match(run([], { MCP_FAILS: '1' }).stdout, /WARNING: "claude mcp list" failed/)
})
test('--find puts the exact name first and reports installed plugins', () => {
  const { stdout } = run(['--find', 'vercel', 'stripe', 'nothing-like-it'])
  assert.ok(stdout.indexOf('vercel@claude') < stdout.indexOf('deploys@claude'))
  assert.ok(!stdout.includes('other@x'))
  assert.match(row(stdout, 'stripe@m'), /installed, DISABLED/)
})
