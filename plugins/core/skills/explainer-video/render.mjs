// Turns an HTML page of scenes into a narrated MP4 with captions. Needs Chrome, ffmpeg and Node 22 or newer.
// Usage: node render.mjs page.html out.mp4 [--check] [--silent] [--voice Name]
//   --check   no video: finds mistakes and makes one picture that shows every beat
//   --silent  no voice: the timing comes from the word count
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, linkSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const W = 1920, H = 1080, FPS = 30, RATE = 48000
const LEAD = 0.5, GAP = 0.35, TAIL = 0.9 // seconds of quiet before, between and after the lines of a scene

const { values: opt, positionals: [pageArg, outArg] } = parseArgs({ allowPositionals: true, options: {
  check: { type: 'boolean' }, silent: { type: 'boolean' }, voice: { type: 'string' } } })
const stop = message => { throw new Error(message) }
const run = (cmd, args) => execFileSync(cmd, args, { maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'pipe'] })
const has = cmd => { try { run('which', [cmd]); return true } catch { return false } }

// Functions that run inside the page.
const readScenes = () => {
  document.head.insertAdjacentHTML('beforeend', '<style>.scene:not(.on),.say{display:none!important}</style>')
  return document.fonts.ready.then(() => [...document.querySelectorAll('.scene')].map(s => ({
    lines: [...s.querySelectorAll('.say li')].map(li => ({ text: li.textContent.trim().replace(/\s+/g, ' '), audio: li.dataset.audio })),
    beats: [...s.querySelectorAll('[data-beat]')].map(e => +e.dataset.beat),
  })))
}
const showScene = (index, starts) => {
  document.querySelectorAll('.scene').forEach((s, i) => s.classList.toggle('on', i === index))
  const scene = document.querySelectorAll('.scene')[index]
  scene.querySelectorAll('[data-beat]').forEach(e => e.style.setProperty('--at', `${starts[e.dataset.beat - 1]}s`))
}
// shortcut: moves CSS and Web Animations only; a canvas or a script timer needs its own seek function.
const seek = t => document.getAnimations().map(a => {
  a.pause()
  a.currentTime = t * 1000
  return a.effect.getComputedTiming().progress
}).join()
const findOutside = (w, h) => [...document.querySelectorAll('.scene.on *')].filter(e => {
  const r = e.getBoundingClientRect()
  return r.width && r.height && (r.left < -1 || r.top < -1 || r.right > w + 1 || r.bottom > h + 1)
}).map(e => `<${e.localName}> "${e.textContent.trim().slice(0, 40)}"`)

async function openChrome(profile) {
  const path = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
    .find(c => c.startsWith('/') ? existsSync(c) : has(c)) ?? stop('Chrome not found')
  const chrome = spawn(path, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] })
  const address = await new Promise((ok, fail) => {
    let text = ''
    chrome.stderr.on('data', d => { const m = (text += d).match(/listening on (ws:\S+)/); if (m) ok(m[1]) })
    chrome.on('exit', () => fail(new Error(`Chrome did not start: ${text}`)))
  })
  const ws = new WebSocket(address)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error('No connection to Chrome')) })
  const waiting = new Map(), listeners = new Set()
  let id = 0
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (!m.id) return listeners.forEach(f => f(m))
    const { ok, fail } = waiting.get(m.id)
    waiting.delete(m.id)
    m.error ? fail(new Error(m.error.message)) : ok(m.result)
  }
  ws.onclose = () => waiting.forEach(({ fail }) => fail(new Error('Chrome closed')))
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
    waiting.set(++id, { ok, fail })
    ws.send(JSON.stringify({ id, method, params, sessionId }))
  })
  const openPage = async url => {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    const call = (method, params) => send(method, params, sessionId)
    const requests = []
    const loaded = new Promise(ok => listeners.add(m => {
      if (m.sessionId !== sessionId) return
      if (m.method === 'Page.loadEventFired') ok()
      if (m.method === 'Network.requestWillBeSent' && /^(https?|wss?):/.test(m.params.request.url)) requests.push(m.params.request.url)
    }))
    await Promise.all([call('Page.enable'), call('Network.enable'), call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })])
    await call('Page.navigate', { url })
    await loaded
    const evaluate = async (f, ...args) => {
      const r = await call('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true })
      if (r.exceptionDetails) stop(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
      return r.result.value
    }
    const shoot = async file => writeFileSync(file, Buffer.from((await call('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64'))
    return { evaluate, shoot, requests }
  }
  const exited = new Promise(ok => chrome.once('exit', ok))
  return { openPage, close: () => { chrome.kill(); return exited } }
}

// The sound of one line, as raw 16-bit mono.
function speak(line, name) {
  if (opt.silent) return Buffer.alloc(Math.round(Math.max(1, line.text.split(' ').length / 2.6) * RATE) * 2)
  let file = line.audio && resolve(dirname(pageArg), line.audio)
  if (!file) {
    if (!has('say')) stop('This computer has no "say" voice. Give each line a data-audio file, or use --silent')
    // say uses the default voice when it does not know the name.
    if (opt.voice && !String(run('say', ['-v', '?'])).split('\n').some(l => l.startsWith(`${opt.voice} `))) stop(`No voice named ${opt.voice}. List them with: say -v '?'`)
    writeFileSync(`${name}.txt`, line.text)
    file = `${name}.aiff`
    run('say', [...opt.voice ? ['-v', opt.voice] : [], '-f', `${name}.txt`, '-o', file])
  }
  return run('ffmpeg', ['-v', 'error', '-i', file, '-f', 's16le', '-ac', '1', '-ar', String(RATE), '-'])
}
const stamp = s => new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',')

async function main(work) {
  if (!pageArg || !outArg?.endsWith('.mp4')) stop('Usage: node render.mjs page.html out.mp4 [--check] [--silent] [--voice Name]')
  if (!existsSync(pageArg)) stop(`No such file: ${pageArg}`)
  if (!has('ffmpeg')) stop('ffmpeg not found')
  const url = pathToFileURL(resolve(pageArg)).href
  const chrome = await openChrome(join(work, 'profile'))
  try {
    const first = await chrome.openPage(url)
    const scenes = await first.evaluate(readScenes)
    if (!scenes.length) stop('The page has no scenes (class="scene")')

    // Mistakes that need no sound to find.
    const problems = first.requests.map(u => `The page loads from the network: ${u}`)
    scenes.forEach((s, i) => {
      if (!s.lines.length || s.lines.some(l => !l.text)) problems.push(`scene ${i + 1}: narration is missing or has an empty line`)
      for (const b of s.beats) if (!s.lines[b - 1]) problems.push(`scene ${i + 1}: beat ${b} has no line`)
    })
    if (problems.length) stop(problems.join('\n'))

    // The sound sets the time of everything else.
    let at = 0
    const sound = [], captions = []
    scenes.forEach((s, i) => {
      s.begin = at
      let t = LEAD
      s.starts = s.lines.map((line, j) => {
        const pcm = speak(line, join(work, `${i}-${j}`)), from = t
        sound.push([at + from, pcm])
        t += pcm.length / 2 / RATE
        captions.push(`${captions.length + 1}\n${stamp(at + from)} --> ${stamp(at + t)}\n${line.text}\n`)
        t += GAP
        return from
      })
      s.frames = Math.ceil((t - GAP + TAIL) * FPS)
      s.firstFrame = Math.round(at * FPS)
      at += s.frames / FPS
    })

    // Look at each scene at the end of every beat.
    let shots = 0
    for (const [i, s] of scenes.entries()) {
      await first.evaluate(showScene, i, s.starts)
      for (const j of s.lines.keys()) {
        await first.evaluate(seek, (s.starts[j + 1] ?? s.frames / FPS) - 1 / FPS)
        for (const e of await first.evaluate(findOutside, W, H)) problems.push(`scene ${i + 1}, beat ${j + 1}: ${e} is outside the picture`)
        if (opt.check) await first.shoot(join(work, `shot${String(shots++).padStart(4, '0')}.jpg`))
      }
    }
    if (problems.length) stop([...new Set(problems)].join('\n'))
    console.log(`${scenes.length} scenes, ${captions.length} lines, ${at.toFixed(1)} seconds`)
    mkdirSync(dirname(resolve(outArg)), { recursive: true })
    if (opt.check) {
      const sheet = resolve(outArg).replace(/\.mp4$/, '.check.jpg')
      run('ffmpeg', ['-y', '-v', 'error', '-i', join(work, 'shot%04d.jpg'), '-vf', `scale=640:-1,tile=3x${Math.ceil(shots / 3)}:padding=8`, '-frames:v', '1', '-update', '1', sheet])
      return console.log(sheet)
    }

    // Four tabs share the scenes. A frame where nothing moved is a link to the one before it.
    const queue = [...scenes.entries()]
    const frame = n => join(work, `f${String(n).padStart(6, '0')}.jpg`)
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
      const tab = await chrome.openPage(url)
      await tab.evaluate(readScenes)
      for (let next; (next = queue.shift());) {
        const [i, s] = next
        await tab.evaluate(showScene, i, s.starts)
        let before
        for (let f = 0; f < s.frames; f++) {
          const state = await tab.evaluate(seek, f / FPS)
          if (f && state === before) linkSync(frame(s.firstFrame + f - 1), frame(s.firstFrame + f))
          else await tab.shoot(frame(s.firstFrame + f))
          before = state
        }
      }
    }))

    const track = Buffer.alloc(Math.ceil(at * RATE) * 2)
    for (const [t, pcm] of sound) pcm.copy(track, Math.round(t * RATE) * 2)
    writeFileSync(join(work, 'track.pcm'), track)
    const srt = resolve(outArg).replace(/\.mp4$/, '.srt')
    writeFileSync(srt, captions.join('\n'))
    run('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', join(work, 'f%06d.jpg'),
      '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', join(work, 'track.pcm'), '-i', srt,
      '-map', '0:v', '-map', '1:a', '-map', '2:s', '-c:v', 'libx264', '-crf', '18', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709',
      ...opt.silent ? [] : ['-af', 'loudnorm=I=-16:TP=-1.5'], '-c:a', 'aac', '-ar', String(RATE), '-c:s', 'mov_text', '-movflags', '+faststart', resolve(outArg)])
    console.log(`${resolve(outArg)}\n${srt}`)
  } finally { await chrome.close() }
}

const work = mkdtempSync(join(tmpdir(), 'explainer-video-'))
try { await main(work) } catch (e) {
  console.error(e.stderr?.length ? String(e.stderr) : e.message)
  process.exitCode = 1
} finally { rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) }
// The closed connection to Chrome can keep Node alive for half a minute more.
process.exit()
