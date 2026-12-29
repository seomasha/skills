import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('render.mjs', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'video-test-'))
const style = '<style>body{margin:0}@keyframes in{from{opacity:0}}[data-beat]{animation:in .3s var(--at) both}.box{position:absolute;inset:0;background:#f00}</style>'
const scene = (inside, say = '<li>One two three.</li><li>Four five six.</li>') => `<section class="scene">${inside}<ol class="say">${say}</ol></section>`
let n = 0
const run = (body, ...args) => {
  const page = join(dir, `${++n}.html`), out = join(dir, `${n}.mp4`)
  writeFileSync(page, `<!doctype html><meta charset="utf-8">${style}${body}`)
  return { out, ...spawnSync('node', [script, page, out, '--silent', ...args], { encoding: 'utf8' }) }
}
const fails = (name, body, message) => test(name, () => {
  const r = run(body, '--check')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stderr, message)
})

test('renders video, sound and captions, and shows a beat only when its line starts', () => {
  const r = run(scene('<div class="box" data-beat="2"></div>') + scene('<p>End</p>', '<li>Bye now.</li>'))
  assert.equal(r.status, 0, r.stderr)
  const info = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', r.out], { encoding: 'utf8' }).stdout)
  assert.deepEqual(info.streams.map(s => s.codec_type), ['video', 'audio', 'subtitle'])
  assert.equal(info.streams[0].width, 1920)
  const srt = readFileSync(r.out.replace('.mp4', '.srt'), 'utf8')
  const starts = [...srt.matchAll(/^00:00:(\d+),(\d+) -->/gm)].map(m => +m[1] + m[2] / 1000)
  assert.equal(starts.length, 3)
  assert.ok(+info.format.duration > starts[2] + 0.5)
  const red = t => spawnSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', r.out, '-frames:v', '1', '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']).stdout
  assert.ok(red(starts[1] - 0.2)[1] > 200, 'white before the beat')
  assert.ok(red(starts[1] + 0.6)[1] < 60, 'red after the beat')
})
test('--check makes one picture and no video', () => {
  const r = run(scene('<p>Hi</p>'), '--check')
  assert.equal(r.status, 0, r.stderr)
  assert.ok(existsSync(r.stdout.trim().split('\n').at(-1)))
  assert.ok(!existsSync(r.out))
})
fails('rejects content outside the picture', scene('<p style="position:absolute;left:1900px;width:300px">Too far</p>'), /scene 1.*outside/)
fails('rejects a beat with no line', scene('<p data-beat="3">x</p>'), /scene 1.*beat 3/)
fails('rejects a scene with no narration', scene('<p>x</p>', ''), /scene 1.*narration/)
fails('rejects network loads', scene('<img src="https://example.com/a.png" alt="">'), /network/)
fails('rejects a page with no scenes', '<p>x</p>', /no scenes/i)
