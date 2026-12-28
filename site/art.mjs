// Draws one original sunset scene as an SVG string. The same seed always gives the same picture.
const W = 1600, H = 1000, HORIZON = 640

// sky: top to horizon. ink: silhouettes. glow: sun, windows and highlights.
const PALETTES = {
  dusk:  { sky: ['#1b1747', '#6d2c8c', '#ee4f8b', '#ffb070'], ink: '#120c2b', glow: '#ffe6a8' },
  night: { sky: ['#0a0c26', '#1d2163', '#5d2b8f', '#e0528f'], ink: '#070817', glow: '#ffc7dc' },
  gold:  { sky: ['#4d1a50', '#bd365f', '#ff7748', '#ffd27a'], ink: '#260d2b', glow: '#fff1b8' },
  teal:  { sky: ['#0d2a4d', '#1f6b88', '#74c2b4', '#ffdca3'], ink: '#08203a', glow: '#fff4cf' },
  rose:  { sky: ['#371454', '#97398c', '#ff7ba4', '#ffcdab'], ink: '#1e0a33', glow: '#fff0d2' },
  lime:  { sky: ['#0b3040', '#1c7568', '#a4cf7a', '#fff0a0'], ink: '#062029', glow: '#fdffd6' },
}

function rng(seed) {
  let a = seed * 2654435761 >>> 0
  return (lo = 0, hi = 1) => {
    a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return lo + ((t ^ t >>> 14) >>> 0) / 4294967296 * (hi - lo)
  }
}
const n = v => v.toFixed(1)

// A brush stroke: a thin lens shape, pointed at both ends.
const stroke = (x, y, w, h, fill, o) =>
  `<path d="M${n(x)} ${n(y)}q${n(w * .4)} ${n(-h)} ${n(w)} 0q${n(-w * .6)} ${n(h)} ${n(-w)} 0" fill="${fill}" opacity="${n(o * 10) / 10}"/>`

function palm(r, x, y, size, ink) {
  const lean = r(-.22, .22) * size
  const cx = x + lean, cy = y - size
  const w = size * .022
  let d = `M${n(x - w * 1.6)} ${n(y)}Q${n(x + lean * .1 - w)} ${n(y - size * .55)} ${n(cx - w * .6)} ${n(cy)}L${n(cx + w * .6)} ${n(cy)}Q${n(x + lean * .1 + w)} ${n(y - size * .55)} ${n(x + w * 1.6)} ${n(y)}Z`
  let leaves = ''
  const count = 13
  for (let i = 0; i < count; i++) {
    // Spread the fronds from low left, over the top, to low right.
    const angle = Math.PI * (1.17 - 1.34 * i / (count - 1)) + r(-.07, .07)
    const len = size * r(.36, .5)
    const dx = Math.cos(angle), dy = -Math.sin(angle)
    const mx = cx + dx * len * .55, my = cy + dy * len * .62 - len * .1
    const ex = cx + dx * len, ey = cy + dy * len * .42 + len * .3 * Math.abs(dx) + len * .04
    // Each frond is a feather: a spine with leaflets that shorten toward the tip.
    let left = '', right = []
    const steps = 22
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, u = 1 - t
      const px = u * u * cx + 2 * u * t * mx + t * t * ex, py = u * u * cy + 2 * u * t * my + t * t * ey
      let tx = 2 * u * (mx - cx) + 2 * t * (ex - mx), ty = 2 * u * (my - cy) + 2 * t * (ey - my)
      const m = Math.hypot(tx, ty); tx /= m; ty /= m
      const leaf = len * .17 * Math.sin(Math.PI * (t * .8 + .15)) * r(.8, 1.15)
      const tip = side => [px + tx * leaf * .9 - ty * side * leaf * .6, py + ty * leaf * .9 + tx * side * leaf * .6 + leaf * .45]
      const [ax, ay] = tip(-1), [bx, by] = tip(1)
      left += `L${n(ax)} ${n(ay)}L${n(px)} ${n(py)}`
      right.unshift(`L${n(px)} ${n(py)}L${n(bx)} ${n(by)}`)
    }
    leaves += `M${n(cx)} ${n(cy)}${left}${right.join('')}Z`
  }
  return `<path d="${d}${leaves}" fill="${ink}"/><circle cx="${n(cx)}" cy="${n(cy + size * .012)}" r="${n(size * .024)}" fill="${ink}"/>`
}

function skyline(r, base, from, to, max, fill, glow, lit) {
  let blocks = '', windows = ''
  for (let x = from; x < to;) {
    const w = r(38, 92), h = max * r(.3, 1) * (.55 + .45 * Math.sin(Math.PI * (x - from) / (to - from)))
    const y = base - h
    blocks += `M${n(x)} ${base}V${n(y)}h${n(w)}V${base}Z`
    if (r() > .55) blocks += `M${n(x + w * .2)} ${n(y)}v${n(-h * .08)}h${n(w * .6)}v${n(h * .08)}Z`
    if (r() > .7) blocks += `M${n(x + w * .48)} ${n(y)}v${n(-h * .28)}h3v${n(h * .28)}Z`
    if (lit) for (let wy = y + 14; wy < base - 12; wy += 15)
      for (let wx = x + 8; wx < x + w - 9; wx += 12)
        if (r() > .62) windows += `M${n(wx)} ${n(wy)}h5v7h-5Z`
    x += w + r(-6, 10)
  }
  return `<path d="${blocks}" fill="${fill}"/>${windows && `<path d="${windows}" fill="${glow}" opacity=".75"/>`}`
}

const foreground = {
  beach(r, p) {
    let s = `<path d="M0 ${H}V900Q420 850 860 890T${W} 800V${H}Z" fill="${p.ink}"/>`
    for (const [x, y, size] of [[1500, 850, 640], [1345, 880, 470], [840, 910, 330], [1580, 900, 420]]) s += palm(r, x, y, size, p.ink)
    return s
  },
  city(r, p) {
    return skyline(r, HORIZON + 4, 560, W + 60, 400, p.sky[0], p.glow, true)
      + `<path d="M0 ${H}V950Q700 915 ${W} 935V${H}Z" fill="${p.ink}"/>`
      + palm(r, 1490, 960, 400, p.ink) + palm(r, 760, 950, 300, p.ink)
  },
  road(r, p) {
    const vx = 1080
    let s = `<path d="M0 ${HORIZON}H${W}V${H}H0Z" fill="${p.ink}"/>`
      + `<path d="M${vx - 6} ${HORIZON}h12L${vx + 640} ${H}H${vx - 640}Z" fill="${p.sky[1]}" opacity=".55"/>`
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) ** 2, b = ((i + .5) / 7) ** 2
      const y1 = HORIZON + 360 * a, y2 = HORIZON + 360 * b
      s += `<path d="M${n(vx - 14 * a - 1)} ${n(y1)}h${n(28 * a + 2)}L${n(vx + 14 * b + 1)} ${n(y2)}h${n(-28 * b - 2)}Z" fill="${p.glow}" opacity=".9"/>`
    }
    for (const k of [.06, .14, .28, .52, .9])
      for (const side of [-1, 1]) s += palm(r, vx + side * (30 + 660 * k), HORIZON + 330 * k, 70 + 520 * k, p.ink)
    return s + car(p, vx + 165, 850)
  },
  bridge(r, p) {
    const deck = x => 610 - 150 * Math.exp(-(((x - 1120) / 330) ** 2))
    let top = `M300 ${n(deck(300))}`, posts = '', lamps = ''
    for (let x = 320; x <= W + 20; x += 20) top += `L${x} ${n(deck(x))}`
    for (let x = 360; x < W; x += 74) {
      posts += `M${x} ${n(deck(x))}h12V${HORIZON + 26}h-12Z`
      lamps += `<circle cx="${x + 6}" cy="${n(deck(x) - 26)}" r="4"/>`
      posts += `M${x + 5} ${n(deck(x))}v-26h2v26Z`
    }
    return skyline(r, HORIZON + 2, 420, 940, 150, p.sky[0], p.glow, true)
      + `<path d="${top}" stroke="${p.ink}" stroke-width="15" fill="none"/><path d="${posts}" fill="${p.ink}"/><g fill="${p.glow}">${lamps}</g>`
      + `<path d="M0 ${H}V960Q800 930 ${W} 905V${H}Z" fill="${p.ink}"/>` + palm(r, 1500, 930, 520, p.ink) + palm(r, 1390, 940, 340, p.ink)
  },
  marsh(r, p) {
    let reeds = ''
    for (let i = 0; i < 420; i++) {
      const x = r(0, W), h = r(40, 150) * (x > 1150 || x < 500 ? 1.3 : .7)
      reeds += `M${n(x)} ${H}q${n(r(-8, 8))} ${n(-h * .6)} ${n(r(-34, 34))} ${n(-h - 40)}`
    }
    const hx = 1130, hy = 705
    const house = `M${hx} ${hy}h210v-74h-210ZM${hx - 26} ${hy - 70}L${hx + 40} ${hy - 126}h130L${hx + 236} ${hy - 70}ZM${hx - 70} ${hy}h330v9h-330Z`
      + [-55, 10, 90, 170, 240].map(o => `M${hx + o} ${hy}h7v66h-7Z`).join('')
    return `<path d="${house}" fill="${p.ink}"/><path d="M${hx + 32} ${hy - 50}h34v28h-34ZM${hx + 142} ${hy - 50}h34v28h-34Z" fill="${p.glow}"/>`
      + palm(r, 1440, 760, 330, p.ink) + palm(r, 1525, 770, 430, p.ink)
      + `<path d="M1370 ${H}V780Q1480 745 ${W} 755V${H}Z" fill="${p.ink}"/>`
      + `<path d="${reeds}" stroke="${p.ink}" stroke-width="4" stroke-linecap="round" fill="none"/>`
  },
}

// A coupe seen from behind.
const car = (p, x, y) => `<g transform="translate(${x} ${y})">
<ellipse cx="0" cy="66" rx="150" ry="13" fill="${p.ink}" opacity=".7"/>
<path d="M-118 44h40v24h-40ZM78 44h40v24h-40Z" fill="#05050c"/>
<path d="M-78 -26Q-62 -62 -44 -64H44Q62 -62 78 -26L116 -14Q130 -6 130 14V44Q128 54 116 54H-116Q-128 54 -130 44V14Q-130 -6 -116 -14Z" fill="${p.sky[2]}"/>
<path d="M-62 -26Q-50 -54 -38 -55H38Q50 -54 62 -26Z" fill="${p.ink}"/>
<path d="M-130 24H130V44Q128 54 116 54H-116Q-128 54 -130 44Z" fill="${p.ink}" opacity=".55"/>
<path d="M-120 2h72v11h-72ZM48 2h72v11h-72Z" fill="#ff2f4f"/><path d="M-120 5h72v3h-72ZM48 5h72v3h-72Z" fill="#ffd0d0"/>
<path d="M-26 28h52v15h-52Z" fill="${p.glow}" opacity=".85"/></g>`

export default function art({ scene, palette, seed }) {
  const p = PALETTES[palette], r = rng(seed)
  const sunX = r(1020, 1180), sunY = r(470, 560), sunR = r(105, 135)

  let clouds = ''
  for (let band = 0; band < 6; band++) {
    const by = r(70, 560), bx = r(100, 1300)
    for (let i = 0; i < 16; i++) {
      const w = r(120, 620)
      clouds += stroke(bx + r(-420, 420), by + r(-34, 34), w, r(4, 20), by > 330 ? p.sky[3] : p.sky[2], r(.12, .5))
    }
  }
  let water = ''
  for (let i = 0; i < 130; i++) {
    const t = r() ** 1.4, y = HORIZON + 8 + t * 350, near = i < 70
    const w = near ? r(30, 190) * (.4 + t) : r(120, 520)
    const x = near ? sunX + r(-1, 1) * (60 + 230 * t) - w / 2 : r(-100, W)
    water += stroke(x, y, w, 3 + 9 * t, near ? p.glow : p.sky[near ? 3 : 2], near ? r(.4, .95) : r(.1, .35))
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="s" x2="0" y2="1"><stop stop-color="${p.sky[0]}"/><stop offset=".38" stop-color="${p.sky[1]}"/><stop offset=".74" stop-color="${p.sky[2]}"/><stop offset="1" stop-color="${p.sky[3]}"/></linearGradient>
<linearGradient id="w" x2="0" y2="1"><stop stop-color="${p.sky[2]}"/><stop offset=".45" stop-color="${p.sky[1]}"/><stop offset="1" stop-color="${p.sky[0]}"/></linearGradient>
<radialGradient id="h"><stop stop-color="${p.glow}" stop-opacity=".75"/><stop offset="1" stop-color="${p.sky[3]}" stop-opacity="0"/></radialGradient>
</defs>
<path d="M0 0H${W}V${HORIZON}H0Z" fill="url(#s)"/>
<circle cx="${n(sunX)}" cy="${n(sunY)}" r="${n(sunR * 3.6)}" fill="url(#h)"/>
<circle cx="${n(sunX)}" cy="${n(sunY)}" r="${n(sunR)}" fill="${p.glow}"/>
${clouds}
<g opacity=".45">${skyline(r, HORIZON + 1, 300, W + 40, 130, p.sky[1], p.glow, false)}</g>
<path d="M0 ${HORIZON}H${W}V${H}H0Z" fill="url(#w)"/>
${water}
${foreground[scene](r, p)}
</svg>`
}
