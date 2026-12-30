#!/usr/bin/env node
// Prints the current edition of the OWASP Top 10 lists, read live from the official pages.
// Usage: node owasp.mjs [web] [api] [llm] [agentic]   (no argument: all)
import { pathToFileURL } from 'node:url'

const GENAI = 'https://genai.owasp.org/llm-top-10/'
const LISTS = {
  web: { name: 'Web Top 10', prefix: 'A', start: 'https://owasp.org/Top10/' },
  api: { name: 'API Security Top 10', prefix: 'API', start: 'https://owasp.org/API-Security/' },
  llm: { name: 'LLM Top 10', prefix: 'LLM', start: GENAI, next: /https:\/\/genai\.owasp\.org\/top-10-for-llm-applications-20\d\d\//g },
  agentic: { name: 'Agentic Applications Top 10', prefix: 'ASI', start: GENAI, next: /https:\/\/genai\.owasp\.org\/top-10-for-agentic-applications-20\d\d\//g },
}

const ENTITIES = { amp: '&', '#038': '&', nbsp: ' ', '#8217': '’', '#8211': '–' }

/** Finds "A01:2025 - Title" items in a page and keeps only the newest edition. */
export function parse(html, prefix, url = '') {
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '\n')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&(#?\w+);/g, (all, name) => ENTITIES[name] ?? all)
  const found = [...text.matchAll(new RegExp(`^\\s*${prefix}(\\d{1,2}):(20\\d\\d)?[ \\t]*[-–]?[ \\t]*(\\S.*?)\\s*$`, 'gm'))]
  const pageYear = Number(url.match(/20\d\d/)?.[0] ?? 0)
  const year = Math.max(pageYear, ...found.map((m) => Number(m[2] ?? 0)))
  const items = new Map()
  for (const [, number, itemYear, title] of found) {
    if (Number(itemYear ?? pageYear) !== year) continue
    const n = Number(number)
    // The first title wins: later matches are often the same title with a description after it.
    if (n >= 1 && n <= 10 && !items.has(n)) items.set(n, title)
  }
  return { year, items: [...items].sort((a, b) => a[0] - b[0]) }
}

/** The link with the newest year. */
export function newestLink(html, pattern) {
  return (html.match(pattern) ?? []).sort().at(-1)
}

/** Reads a page. The web list sits behind "redirecting" pages, so it follows those too. */
async function get(url, hops = 3) {
  const res = await fetch(url, { signal: AbortSignal.timeout(25_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`)
  const html = await res.text()
  const refresh = html.match(/http-equiv="refresh" content="[^"]*url=([^"]+)"/i)?.[1]
  return refresh && hops ? get(new URL(refresh, res.url).href, hops - 1) : { html, url: res.url }
}

async function read({ name, prefix, start, next }) {
  let page = await get(start)
  if (next) {
    const link = newestLink(page.html, next)
    if (link) page = await get(link)
  }
  const { year, items } = parse(page.html, prefix, page.url)
  if (items.length !== 10) throw new Error(`found ${items.length} of 10 items on ${page.url}`)
  const pad = prefix === 'API' ? 1 : 2
  return [`## ${name}: ${year} edition`, page.url, ...items.map(([n, t]) => `- ${prefix}${String(n).padStart(pad, '0')}:${year} ${t}`)].join('\n')
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const wanted = process.argv.slice(2)
  const unknown = wanted.filter((w) => !Object.hasOwn(LISTS, w))
  if (unknown.length) {
    console.error(`Unknown list: ${unknown.join(', ')}. Use: ${Object.keys(LISTS).join(', ')}`)
    process.exit(2)
  }
  const keys = wanted.length ? wanted : Object.keys(LISTS)
  const results = await Promise.allSettled(keys.map((k) => read(LISTS[k])))
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') return console.log(r.value + '\n')
    console.log(`## ${LISTS[keys[i]].name}: WARNING, not read live (${r.reason.message}). Start page: ${LISTS[keys[i]].start}\n`)
    process.exitCode = 1
  })
}
