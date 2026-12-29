// Builds dist/: a home page, plus one page and one picture per entry in briefs.mjs.
import { cpSync, existsSync, globSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import groups from './briefs.mjs'
import art from './art.mjs'

const REPO = 'https://github.com/seomasha/skills'
const MATT = 'https://github.com/mattpocock/skills'
const site = fileURLToPath(new URL('.', import.meta.url))
const root = fileURLToPath(new URL('..', import.meta.url))
const dist = site + 'dist/'
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const items = groups.flatMap(g => g.items)
for (const i of items) {
  if (i.path) {
    i.command = `/${i.name}`
    i.url = `${MATT}/blob/main/${i.path}/SKILL.md`
    i.install = `npx skills add mattpocock/skills -g -s ${[i.name, ...i.needs ?? []].join(' ')}`
    continue
  }
  const skill = `plugins/${i.plugin}/skills/${i.name}/SKILL.md`
  const isSkill = existsSync(root + skill)
  if (isSkill) i.command = `/${i.plugin}:${i.name}`
  i.source = isSkill ? skill : `plugins/${i.plugin}/agents/${i.name}.md`
  i.url = `${REPO}/blob/main/${i.source}`
}
const listed = items.filter(i => !i.path).map(i => i.source).sort()
const actual = globSync(['plugins/*/skills/*/SKILL.md', 'plugins/*/agents/*.md'], { cwd: root }).sort()
const missing = actual.filter(p => !listed.includes(p))
const extra = listed.filter(p => !actual.includes(p))
if (missing.length || extra.length)
  throw new Error(`briefs.mjs is out of step with plugins/. No entry for: ${missing.join(', ') || 'none'}. No file for: ${extra.join(', ') || 'none'}.`)

const copy = (text, label) =>
  `<button type="button" class="pill lime" data-copy="${esc(text)}">${esc(label)}</button>`
const install = '/plugin marketplace add seomasha/skills\n/plugin install core@smasetic'

const page = ({ title, description, body, className }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#111117">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%23111117'/%3E%3Ccircle cx='8' cy='8' r='4.5' fill='%23ff7ba4'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/antonio.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
</head>
<body class="${className}">
${body}
<p class="sr" id="status" role="status"></p>
<script src="script.js"></script>
</body>
</html>
`

const sidebar = current => `<aside>
  <a class="mark" href="index.html">Sead Masetic</a>
  <nav aria-label="Skills and agents">${groups.map(g => `
    <h2>${g.title}</h2>
    <ul>${g.items.map(i => `
      <li><a href="${i.name}.html" data-name="${i.name}" data-tagline="${esc(i.tagline)}"${i === current ? ' aria-current="page"' : ''}>${esc(i.title)}</a></li>`).join('')}
    </ul>`).join('')}
  </nav>
</aside>`

const home = page({
  title: 'Skills by Sead Masetic',
  description: 'Claude Code skills and agents by Sead Masetic.',
  className: 'home',
  body: `<div class="scene" id="scene"><img src="art/${items[0].name}.svg" alt=""></div>
<header>${copy(install, 'Copy install commands')}</header>
${sidebar()}
<main>
  <h1>Skills</h1>
  <p class="tagline" id="tagline" aria-hidden="true">${esc(items[0].tagline)}</p>
</main>`,
})

const skillPage = (i, next) => page({
  title: i.path ? `${i.title} by Matt Pocock` : `${i.title} · Skills by Sead Masetic`,
  description: i.tagline,
  className: 'skill',
  body: `<div class="scene"><img src="art/${i.name}.svg" alt=""></div>
<header><a class="mark back" href="index.html">All skills</a><a class="pill lavender" href="${next.name}.html">Next: ${esc(next.title)}</a></header>
${sidebar(i)}
<main>
  <h1>${esc(i.title)}</h1>
  <p class="tagline">${esc(i.tagline)}</p>
  <p class="brief">${esc(i.brief)}</p>${i.path ? `
  <p class="brief">Made by <a href="${MATT}">Matt Pocock</a>.</p>` : ''}
  <div class="actions">${i.command ? copy(i.command, `Copy ${i.command}`) : ''}${i.install ? copy(i.install, 'Copy install command') : ''}<a href="${i.url}">View on GitHub</a></div>
  <h2 class="sr">How it works</h2>
  <ol>${i.steps.map(([name, text]) => `
    <li><h3>${esc(name)}</h3><p>${esc(text)}</p></li>`).join('')}
  </ol>
</main>`,
})

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist + 'art', { recursive: true })
writeFileSync(dist + 'index.html', home)
items.forEach((i, at) => {
  writeFileSync(`${dist}${i.name}.html`, skillPage(i, items[(at + 1) % items.length]))
  writeFileSync(`${dist}art/${i.name}.svg`, art(i.art))
})
for (const f of ['style.css', 'script.js', 'fonts']) cpSync(site + f, dist + f, { recursive: true })
console.log(`Built the home page and ${items.length} entries`)
