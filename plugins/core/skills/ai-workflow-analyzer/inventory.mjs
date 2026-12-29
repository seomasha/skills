#!/usr/bin/env node
// Lists every Claude Code tool this project loads, with its cost and its real use.
// Usage: node inventory.mjs                     inventory of the current directory's setup
//        node inventory.mjs --find vercel stripe   marketplace plugins for each keyword
import { execFile } from 'node:child_process'
import { createReadStream, existsSync, globSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { createInterface } from 'node:readline'

const home = homedir()
const cwd = process.cwd()
const warnings = []

const claude = (...args) => new Promise(done =>
  execFile('claude', args, { maxBuffer: 1 << 28, timeout: 90_000 }, (err, out) => {
    if (err) warnings.push(`"claude ${args.join(' ')}" failed: ${err.message.split('\n')[0]}`)
    done(err ? '' : out)
  }))
const json = (text, fallback) => { try { return JSON.parse(text) } catch { return fallback } }
const readJson = path => existsSync(path) ? json(readFileSync(path, 'utf8'), {}) : {}
const day = ms => ms ? new Date(ms).toISOString().slice(0, 10) : 'never'
const table = (title, head, rows) =>
  console.log(`\n## ${title}\n${[head, ...rows].map(r => r.join(' | ')).join('\n') || 'none'}`)

const findAt = process.argv.indexOf('--find')
if (findAt > 0) await find(process.argv.slice(findAt + 1))
else await inventory()
for (const w of warnings) console.log(`\nWARNING: ${w}`)

async function find(words) {
  const { installed = [], available = [] } = json(await claude('plugin', 'list', '--available', '--json'), {})
  for (const word of words) {
    const w = word.toLowerCase()
    const whole = new RegExp(`(^|[^a-z0-9])${w.replace(/[^a-z0-9]/g, '\\$&')}($|[^a-z0-9])`, 'i')
    const have = installed.filter(p => whole.test(p.id.split('@')[0]) && (!p.projectPath || p.projectPath === cwd))
    // Exact name first, then Anthropic's own marketplace, then installs.
    const score = p => [p.name.toLowerCase() === w, p.marketplaceName === 'claude-plugins-official', p.installCount ?? 0].map(Number)
    const hits = available.filter(p => whole.test(p.name) || whole.test(p.description ?? ''))
      .map(p => [score(p), p])
      .sort(([a], [b]) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]).slice(0, 4)
    table(word, ['plugin', 'status', 'description'], [
      ...have.map(p => [p.id, `installed, ${p.enabled ? 'enabled' : 'DISABLED'}`, p.summary ?? '']),
      ...hits.map(([, p]) => [p.pluginId, `${p.installCount ?? '?'} installs`, (p.description ?? '').replace(/\s+/g, ' ').slice(0, 160)]),
    ])
  }
}

async function inventory() {
  const [use, list, mcp] = await Promise.all([
    transcripts(),
    claude('plugin', 'list', '--json').then(out => json(out, [])),
    claude('mcp', 'list'),
  ])
  const config = readJson(join(home, '.claude.json'))
  const here = cwd.replace(/[^a-zA-Z0-9]/g, '-')
  // uses, last use, number of projects, uses in this project
  const cells = (kind, match) => {
    const hits = [...use[kind]].filter(([name]) => match(name)).map(([, v]) => v)
    const projects = new Set(hits.flatMap(v => [...v.projects.keys()]))
    return {
      count: hits.reduce((n, v) => n + v.count, 0),
      last: Math.max(0, ...hits.map(v => v.last)),
      projects: projects.size,
      here: hits.reduce((n, v) => n + (v.projects.get(here) ?? 0), 0),
    }
  }
  const skillCells = match => {
    const c = cells('skill', match)
    const tracked = Object.entries(config.skillUsage ?? {}).filter(([name]) => match(name)).map(([, v]) => v)
    return {
      ...c,
      count: Math.max(c.count, tracked.reduce((n, v) => n + v.usageCount, 0)),
      last: Math.max(c.last, ...tracked.map(v => v.lastUsedAt)),
    }
  }

  console.log(`# Setup for ${cwd}\nTranscripts: ${use.files} files since ${day(use.oldest)}. Agent runs, MCP calls and projects cover only this period. Skill uses go back further.`)

  const plugins = [...new Map(list
    .filter(p => !p.id.endsWith('@builtin') && (!p.projectPath || p.projectPath === cwd))
    .map(p => [p.id, p])).values()]
  const enabled = plugins.filter(p => p.enabled)
  const rows = []
  const queue = [...enabled]
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let p; (p = queue.shift());) {
      const text = await claude('plugin', 'details', p.id)
      const first = text.split('\n')[0]
      const name = first.match(/\(([^()\s]+)\)/)?.[1] ?? (first.split(' ')[0] || p.id.split('@')[0])
      const names = kind => (text.match(new RegExp(`^\\s*${kind} \\(\\d+\\)[ \\t]+(.*)$`, 'm'))?.[1] ?? '').split(', ').filter(Boolean)
      const skills = names('Skills')
      const used = skills.filter(s => skillCells(n => n === `${name}:${s}`).count)
      const parts = [
        skillCells(n => n.startsWith(`${name}:`)),
        cells('agent', n => n.startsWith(`${name}:`)),
        cells('mcp', n => n.startsWith(`plugin_${name}_`)),
      ]
      const counter = config.pluginUsage?.[p.id]?.usageCount ?? 0
      rows.push({
        tokens: Number((text.match(/Always-on:\s+~?([\d,.]+k?)/)?.[1] ?? '').replace(',', '').replace(/^([\d.]+)k$/, (_, n) => n * 1000)) || 0,
        row: [p.id, p.scope, p.version, `${used.length}/${skills.length}`, ...parts.map(c => c.count), counter,
          day(Math.max(...parts.map(c => c.last))), Math.max(...parts.map(c => c.projects)), parts.reduce((n, c) => n + c.here, 0)],
      })
    }
  }))
  table('Enabled plugins, most expensive first',
    ['plugin', 'scope', 'version', 'tokens per session', 'skills used', 'skill uses', 'agent runs', 'MCP calls', 'activity counter', 'last use', 'projects', 'uses here'],
    rows.sort((a, b) => b.tokens - a.tokens).map(({ tokens, row }) => [...row.slice(0, 3), tokens, ...row.slice(3)]))
  table('Disabled plugins', ['plugin', 'scope'], plugins.filter(p => !p.enabled).map(p => [p.id, p.scope]))

  const off = { ...readJson(join(home, '.claude/settings.json')).skillOverrides, ...readJson(join(home, '.claude/settings.local.json')).skillOverrides,
    ...readJson('.claude/settings.json').skillOverrides, ...readJson('.claude/settings.local.json').skillOverrides }
  // globSync does not enter linked folders, and many skills are links.
  const skillFiles = dir => (existsSync(dir) ? readdirSync(dir) : []).map(d => join(dir, d, 'SKILL.md')).filter(f => existsSync(f))
  const files = (base, scope) => [
    ...skillFiles(join(base, 'skills')).map(f => ['skill', basename(dirname(f)), scope, f]),
    ...globSync(join(base, 'skills/synced/*/*/SKILL.md')).map(f => ['skill', `anthropic-skills:${basename(dirname(f))}`, 'synced', f]),
    ...globSync(join(base, 'commands/**/*.md')).map(f => ['command', basename(f, '.md'), scope, f]),
    ...globSync(join(base, 'agents/**/*.md')).map(f => ['agent', basename(f, '.md'), scope, f]),
  ]
  const own = [...files(join(home, '.claude'), 'user'), ...(cwd === home ? [] : files(join(cwd, '.claude'), 'project'))]
    .map(([kind, name, scope, path]) => {
      const head = readFileSync(path, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
      const about = (head.match(/^description:\s*([\s\S]*?)(?=\n\S+:|$(?![\s\S]))/m)?.[1] ?? '').replace(/\s+/g, ' ').replace(/^([>|][+-]? |["'])/, '')
      const state = off[name] === 'off' ? 'off' : /^disable-model-invocation:\s*true/m.test(head) ? 'user-only' : 'auto'
      const c = kind === 'agent' ? cells('agent', n => n === name) : skillCells(n => n === name)
      // Only the name and description load at the start; about 4 characters per token.
      return { tokens: state === 'auto' ? Math.round((name.length + about.length) / 4) : 0, kind, name, scope, state, c, about: about.slice(0, 140) }
    })
  table('Own skills, commands and agents, most expensive first',
    ['name', 'kind', 'scope', 'state', 'tokens per session', 'uses', 'last use', 'projects', 'uses here', 'description'],
    own.sort((a, b) => b.tokens - a.tokens).map(o =>
      [o.name, o.kind, o.scope, o.state, o.tokens, o.c.count, day(o.c.last), o.c.projects, o.c.here, o.about]))

  const servers = mcp.split('\n').map(l => l.match(/^(.+?): .* - (.+)$/)).filter(Boolean)
    .map(([, name, status]) => ({ name, key: name.replace(/[^a-zA-Z0-9_-]/g, '_'), status: status.slice(0, 60) }))
  table('MCP servers', ['server', 'status', 'calls', 'last use', 'projects', 'calls here'], servers.map(s => {
    const c = cells('mcp', n => n === s.key)
    return [s.name, s.status, c.count, day(c.last), c.projects, c.here]
  }))
  const known = new Set(servers.map(s => s.key))
  table('Calls to servers not in that list (old, renamed or built in)', ['server', 'calls', 'last use'],
    [...use.mcp].filter(([name]) => !known.has(name)).map(([name, v]) => [name, v.count, day(v.last)]))

  table('Always-loaded instructions', ['file', 'tokens per session'],
    [join(home, '.claude/CLAUDE.md'), 'CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md', ...globSync('.claude/rules/**/*.md')]
      .filter(f => existsSync(f)).map(f => [f, Math.round(readFileSync(f, 'utf8').length / 4)]))
}

async function transcripts() {
  const root = join(home, '.claude/projects')
  const use = { skill: new Map(), agent: new Map(), mcp: new Map(), files: 0, oldest: Infinity }
  const seen = new Set()
  const add = (kind, name, project, time) => {
    if (!name) return
    const v = use[kind].get(name) ?? { count: 0, last: 0, projects: new Map() }
    use[kind].set(name, v)
    v.count++
    v.last = Math.max(v.last, time)
    // Runs in temporary folders are tests, not projects.
    if (!/^-(private-)?(tmp|var-folders)-/.test(project)) v.projects.set(project, (v.projects.get(project) ?? 0) + 1)
  }
  // ** also reads the transcripts of subagents, which sit in subfolders.
  for (const file of globSync('**/*.jsonl', { cwd: root })) {
    use.files++
    const project = file.split(/[\\/]/)[0]
    for await (const line of createInterface({ input: createReadStream(join(root, file)) })) {
      if (!line.includes('"tool_use"') && !line.includes('<command-name>')) continue
      const entry = json(line, null)
      const time = Date.parse(entry?.timestamp) || 0
      if (time) use.oldest = Math.min(use.oldest, time)
      const content = entry?.message?.content
      if (entry?.type === 'user' && typeof content === 'string') {
        // A resumed session copies old lines, so each entry counts once.
        if (seen.has(entry.uuid)) continue
        seen.add(entry.uuid)
        add('skill', content.match(/<command-name>\/?([^<]+)/)?.[1], project, time)
      }
      if (!Array.isArray(content)) continue
      for (const c of content) {
        if (c.type !== 'tool_use' || seen.has(c.id)) continue
        seen.add(c.id)
        if (c.name === 'Skill') add('skill', c.input?.skill, project, time)
        else if (c.name === 'Agent' || c.name === 'Task') add('agent', c.input?.subagent_type ?? 'general-purpose', project, time)
        else if (c.name.startsWith('mcp__')) add('mcp', c.name.split('__')[1], project, time)
      }
    }
  }
  if (!use.files) use.oldest = 0
  return use
}
