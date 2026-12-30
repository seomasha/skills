import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newestLink, parse } from './owasp.mjs'

test('keeps only the newest edition when a page shows two', () => {
  const html = `<li><a>API1:2019 Old title</a></li><li><a>API1:2023 Broken Object Level Authorization</a></li>
    <li><a>API10:2023 - Unsafe Consumption of APIs</a></li><p>was <a>API6:2019 - Mass Assignment</a></p>`
  assert.deepEqual(parse(html, 'API'), {
    year: 2023,
    items: [[1, 'Broken Object Level Authorization'], [10, 'Unsafe Consumption of APIs']],
  })
})

test('takes the year from the address when the items have none', () => {
  const html = '<h3>ASI06: Memory &amp; Context Poisoning</h3><h3>ASI06: Memory &amp; Context Poisoning Description…</h3>'
  assert.deepEqual(parse(html, 'ASI', 'https://genai.owasp.org/top-10-for-agentic-applications-2026/'), {
    year: 2026,
    items: [[6, 'Memory & Context Poisoning']],
  })
})

test('ignores items inside scripts and lists with a longer prefix', () => {
  assert.deepEqual(parse('<script>\nA01:2030 - Fake\n</script><p>API1:2031 Other</p><li>A01:2025 - Real</li>', 'A').items, [[1, 'Real']])
})

test('picks the newest edition link', () => {
  const html = 'https://x.org/list-2026/ https://x.org/list-2027/ https://x.org/list-2025/'
  assert.equal(newestLink(html, /https:\/\/x\.org\/list-20\d\d\//g), 'https://x.org/list-2027/')
  assert.equal(newestLink('nothing', /https:\/\/x\.org\/list-20\d\d\//g), undefined)
})
