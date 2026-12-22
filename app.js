const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const pad = n => String(n).padStart(2, '0')
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, k) => a + (b - a) * k
const outCubic = k => 1 - Math.pow(1 - k, 3)
const icon = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`
const look = n => LOOKS[n - 1]
const file = (n, x = '') => `media/${pad(n)}${x}`
const mainPic = n => look(n).film ? file(n, '-p.webp') : file(n, '.webp')
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const OUT = 'cubic-bezier(.16,.84,.24,1)'
const wait = ms => new Promise(r => setTimeout(r, ms))
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const blend = (a, b, k) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k)))})` }

/* a pointy hexagon, the shape in the middle of the logo */
const hex = (x, y, r) => {
  const w = r * .92
  return `polygon(${[[0, -r], [w, -r / 2], [w, r / 2], [0, r], [-w, r / 2], [-w, -r / 2]].map(([a, b]) => `${(x + a).toFixed(1)}px ${(y + b).toFixed(1)}px`).join(',')})`
}
const reach = (x, y) => 1.25 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

/* ---------- big names: lines of letters, sized to fit ---------- */
const ruler = document.createElement('canvas').getContext('2d')
const lines = name => {
  if (name.length < 11) return [name]
  const w = name.split(' ')
  return w.length === 3 ? [w[0], w[1] + ' ' + w[2]] : w
}
const fit = (rows, room, most) => {
  ruler.font = '100px Viaoda'
  return Math.min(most, room / Math.max(...rows.map(r => ruler.measureText(r).width)) * 100)
}
const spell = (name, rows = lines(name)) =>
  `<span class="visually-hidden">${name}</span>` + rows.map(r => `<span class="ln" aria-hidden="true">${[...r].map(c => `<i>${c}</i>`).join('')}</span>`).join('')

/* ---------- the logo, drawn with one silver thread ---------- */
let logoCount = 0
function logo(el) {
  const id = 'thread' + ++logoCount
  el.innerHTML = `<svg viewBox="20 20 940 670" aria-hidden="true">
    <mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="980" height="710">${THREAD.map(([, , , w, L, d]) =>
      `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${L} ${L + 300}" stroke-dashoffset="${L + w + 1}"/>`).join('')}</mask>
    <clipPath id="${id}p"><path d="M488 121 600 184V311L488 374 376 311V184Z"/></clipPath>
    <g mask="url(#${id})"><image href="media/logo.webp" width="980" height="710"/></g>
    <g class="plate" style="opacity:0;transform-origin:488px 247px"><image href="media/logo.webp" width="980" height="710" clip-path="url(#${id}p)"/></g></svg>`
  const parts = $$('mask path', el), plate = $('.plate', el), threaded = $('g[mask]', el)
  const from = { f: 0, s: .30, u: .42, w: .52 }, span = { f: .86, s: .44, u: .5, w: .48 }
  return {
    plate,
    async draw(ms) {
      if (calm) ms = 1
      parts.forEach((p, i) => {
        const [g, a, len] = THREAD[i]
        p.animate({ strokeDashoffset: [p.getAttribute('stroke-dashoffset'), 0] },
          { delay: ms * (from[g] + a * span[g]), duration: Math.max(40, ms * len * span[g]), fill: 'both', easing: 'linear' })
      })
      plate.animate([{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'none' }], { delay: ms * .42, duration: ms * .4, fill: 'both', easing: OUT })
      await wait(ms * 1.03)
      threaded.removeAttribute('mask')       // the finished logo, exactly as supplied
      threaded.setAttribute('clip-path', '')
    }
  }
}

/* ---------- saved looks ---------- */
let saved = new Set()
try { saved = new Set(JSON.parse(localStorage.getItem('sachi-26') || '[]').filter(n => LOOKS[n - 1])) } catch {}
function heart(btn, n) { btn.dataset.n = n; btn.setAttribute('aria-pressed', saved.has(n)); btn.setAttribute('aria-label', (saved.has(n) ? 'Remove ' : 'Save ') + look(n).name) }
function toggleSave(n, btn) {
  saved.has(n) ? saved.delete(n) : saved.add(n)
  try { localStorage.setItem('sachi-26', JSON.stringify([...saved])) } catch {}
  btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop')
  showSaved()
}
function showSaved() {
  $('.top .saved b').textContent = saved.size || ''
  $('.top .saved').setAttribute('aria-label', saved.size ? `Saved looks, ${saved.size}` : 'Saved looks')
  $$('[data-do=save],[data-do=save-now]').forEach(b => b.dataset.n && heart(b, +b.dataset.n))
}

/* ---------- messages to Shuchi ---------- */
const online = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)
const link = n => online ? location.href.split('#')[0] + '#look-' + pad(n) : ''
const message = ns => {
  const what = ns.length ? ns.map(n => `${look(n).name} (Look ${pad(n)})`).join(', ') : 'the Winter 2026 collection'
  return `Hi Shuchi! Could you share the sizes and price for ${what}?` + (ns.length === 1 && link(ns[0]) ? ' ' + link(ns[0]) : '')
}
const wa = ns => `https://wa.me/${PHONE}?text=${encodeURIComponent(message(ns))}`
const ways = ns => `<a class="pill solid" target="_blank" rel="noopener" href="${wa(ns)}">${icon('wa')}WhatsApp</a><a class="pill line" target="_blank" rel="noopener" href="https://ig.me/m/${INSTA}" data-copy="${ns.join()}">${icon('ig')}Instagram</a>`
async function copy(t) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const f = document.createElement('textarea')
    f.value = t; ($('dialog[open]') || document.body).append(f); f.select()
    let ok = false; try { ok = document.execCommand('copy') } catch {}
    f.remove(); return ok
  }
}
let noteTimer
function note(t) {
  const el = $('#note'); ($('dialog[open]') || document.body).append(el)
  el.textContent = t; void el.offsetWidth; el.classList.add('on')
  clearTimeout(noteTimer); noteTimer = setTimeout(() => el.classList.remove('on'), 2600)
}

/* ---------- 2. the big screens: short clips and sewn photos ---------- */
const films = $('#films'), stage = $('.stage', films), reels = $('.reels', films), titles = $('.titles', films)
films.style.setProperty('--n', FRONT.length)
const cloth = window.makeCloth($('.cloth'))
let plain = !cloth                                        // no WebGL: simple cross-fade
const reel = FRONT.map(({ n, clip, photo, swatch }, i) => {
  const o = look(n)
  const stop = Object.assign(document.createElement('div'), { className: 'stop' })
  stop.style.top = `calc(${i}*var(--full))`; films.append(stop)
  const video = clip && Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none' })
  if (clip) { video.setAttribute('muted', ''); video.setAttribute('playsinline', '') }
  const img = clip ? Object.assign(new Image(), { alt: '' }) : document.createElement('canvas')
  reels.append(img, ...(clip ? [video] : []))
  const rows = lines(o.name)
  titles.insertAdjacentHTML('beforeend', `<div class="title"><h2 class="name">${spell(o.name, rows)}</h2>
    <div class="row"><button class="pill solid" type="button" data-look="${n}">See this look</button><button class="round" type="button" data-do="save" data-n="${n}">${icon('heart')}</button></div></div>`)
  $('.stitches').insertAdjacentHTML('beforeend', '<li></li>')
  const el = titles.lastElementChild
  const r = { n, o, video, img, photo, swatch, el, rows, letters: $$('.ln i', el), row: $('.row', el), tex: cloth && cloth.sheet(), ready: false, last: -1 }
  if (clip) img.onload = () => { r.ready = true; if (cloth && !plain && r.last < 0) try { cloth.paint(r.tex, img) } catch { goPlain() } r.dirty = true }
  return r
})
const ticksV = $$('.stitches li')
function goPlain() { plain = true; $('.cloth').style.display = 'none' }
if (plain) goPlain()

let filmP = 0, filmV = 0, filmNow = -1, filmsSeen = false, busy = false, arrived = 0          // arrived: how far the first screen has come up
function wake(i) {                                          // fetch a screen when it is one swipe away
  const r = reel[i]; if (!r) return
  if (!r.video) {
    if (!r.cuts) { r.cuts = [r.photo, r.swatch].map(x => { const im = new Image(); im.onload = () => sewPhoto(r); im.src = file(r.n, `-${x}.webp`); return im }); sewPhoto(r) }
    return
  }
  if (!r.img.src) r.img.src = file(r.n, '-s.webp')
  if (!r.video.src && Math.abs(i - filmP) < 1.2 && arrived > .25) { r.video.preload = 'auto'; r.video.src = file(r.n, '-s.mp4') }
}
/* a photo and a fabric swatch, sewn by hand onto cloth in the look's own colour */
function sewPhoto(r) {
  const W = stage.offsetWidth && $('.cloth').clientWidth || reels.clientWidth, H = S.full; if (!W || !H || !r.cuts) return
  const d = Math.min(devicePixelRatio || 1, 1.75), cv = r.img, c = cv.getContext('2d'), wide = innerWidth / S.h >= .8
  cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.scale(d, d)
  c.fillStyle = r.o.c; c.fillRect(0, 0, W, H)
  const glow = c.createRadialGradient(W * .5, H * .3, 0, W * .5, H * .3, H * .7)
  glow.addColorStop(0, 'rgba(255,255,255,.16)'); glow.addColorStop(1, 'rgba(0,0,0,.20)'); c.fillStyle = glow; c.fillRect(0, 0, W, H)
  for (const [ink, dir] of [['rgba(255,255,255,.075)', 1], ['rgba(0,0,0,.13)', -1]]) {   // twill
    c.strokeStyle = ink; c.lineWidth = .8; c.beginPath()
    for (let x = -H; x < W + H; x += 3.2) { c.moveTo(x, dir > 0 ? 0 : H); c.lineTo(x + H, dir > 0 ? H : 0) }
    c.stroke()
  }
  const lay = (im, x, y, w, h, turn, edge, inside, focus) => {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(turn * Math.PI / 180); c.translate(-w / 2, -h / 2)
    const path = new Path2D(edge(w, h))
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 16 * d; c.shadowOffsetY = 6 * d; c.fillStyle = '#2b2a28'; c.fill(path); c.shadowColor = 'transparent'
    if (im.complete && im.naturalWidth) {
      const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k
      c.save(); c.clip(path); c.drawImage(im, (w - iw) / 2, (h - ih) * focus, iw, ih); c.restore()
    }
    c.lineCap = 'round'; inside(w, h); c.restore()
  }
  const thread = draw => { for (const [ink, lw, dy] of [['rgba(0,0,0,.5)', 2.7, 1.5], ['#e9e8ed', 2, 0]]) { c.save(); c.translate(0, dy); c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); draw(); c.stroke(); c.restore() } }
  const pw = wide ? W * .76 : W * .76, ph = Math.min(pw * 1.5, H * (wide ? .72 : .57)), px = W * .07, py = wide ? H * .11 : 78
  lay(r.cuts[0], px, py, pw, ph, -1.6, (w, h) => `M0 0H${w}V${h}H0Z`,
    (w, h) => { c.setLineDash([8, 6.5]); thread(() => c.rect(9, 9, w - 18, h - 18)); c.setLineDash([]) }, .22)
  const s = W * .40, tooth = 7                                  // pinking shears leave a zigzag edge
  const pinked = (w, h) => {
    const nx = Math.round(w / tooth), ny = Math.round(h / tooth), a = w / nx, b = h / ny, q = 3.6; let p = 'M0 0'
    for (let i = 0; i < nx; i++) p += `L${(i + .5) * a} ${-q}L${(i + 1) * a} 0`
    for (let i = 0; i < ny; i++) p += `L${w + q} ${(i + .5) * b}L${w} ${(i + 1) * b}`
    for (let i = nx; i > 0; i--) p += `L${(i - .5) * a} ${h + q}L${(i - 1) * a} ${h}`
    for (let i = ny; i > 0; i--) p += `L${-q} ${(i - .5) * b}L0 ${(i - 1) * b}`
    return p + 'Z'
  }
  lay(r.cuts[1], (wide ? W * .945 : W - 36) - s, py + ph - s * .80, s, s, 4.5, pinked,
    w => thread(() => { for (const x of [14, w - 14]) { c.moveTo(x - 5, 9); c.lineTo(x + 5, 19); c.moveTo(x + 5, 9); c.lineTo(x - 5, 19) } }), .5)
  r.ratio = W / H; r.ready = true
  if (cloth && !plain) try { cloth.paint(r.tex, cv) } catch { goPlain() }
}
function playFilms(on) {
  reel.forEach((r, i) => {
    if (!r.video) return
    const near = on && Math.abs(i - filmP) < .98
    if (near && r.video.src) { if (r.video.paused) r.video.play().catch(() => {}) } else if (!r.video.paused) r.video.pause()
  })
}
function drawFilms(t, dt, S) {
  const top = films.offsetTop, h = S.full, y = scrollY - top
  const seen = y < h * FRONT.length && y > -h
  if (seen !== filmsSeen) { filmsSeen = seen; if (!seen) playFilms(false) }
  if (!seen) return
  const goal = clamp(y / h, 0, FRONT.length - 1)
  arrived = clamp(1 + y / h)
  const before = filmP
  filmP = calm || Math.abs(goal - filmP) > 1.6 ? goal : mix(filmP, goal, 1 - Math.pow(.0000012, dt))
  if (Math.abs(goal - filmP) < .0006) filmP = goal
  filmV = mix(filmV, clamp((filmP - before) / Math.max(dt, .004) * .7, -1, 1), .16)
  const a = Math.floor(filmP), p = filmP - a, b = Math.min(a + 1, FRONT.length - 1)
  const now = Math.round(filmP)
  if (now !== filmNow) {
    filmNow = now
    ticksV.forEach((el, i) => el.classList.toggle('on', i === now))
    stage.style.setProperty('--bg', blend(reel[now].o.c, '#1d1c1b', .35))
  }
  wake(a); wake(b); wake(now + 1); wake(now - 1)
  playFilms(!busy && !document.hidden && arrived > .25)
  if (plain) reel.forEach((r, i) => { const on = i === now; r.img.classList.toggle('on', on); if (r.video) r.video.classList.toggle('on', on && r.video.readyState > 1) })
  else {
    for (const r of a === b || p === 0 ? [reel[a]] : [reel[a], reel[b]]) {
      const v = r.video
      if (v && v.readyState > 1 && v.currentTime !== r.last) { r.last = v.currentTime; try { cloth.paint(r.tex, v) } catch { return goPlain() } }
    }
    const at = [reel[a], reel[b]]
    cloth.draw(at[0].tex, at[1].tex, calm ? Math.round(p) : p, calm ? 0 : t / 1000 % 3600, filmV, at.map(r => r.ratio || 720 / 1280), at.map(r => r.video ? 0 : 1))
  }
  reel.forEach((r, i) => {
    const w = filmP - i, on = Math.abs(w) < 1
    r.el.classList.toggle('on', on)
    if (!on) return
    r.el.style.transform = w > 0 ? `translate3d(0,${(-w * 1.06 * h).toFixed(1)}px,0)` : 'none'
    const k = w >= 0 ? (i ? 1 : clamp((arrived - .45) / .5)) : clamp((w + .62) / .60)
    if (r.k === k) return
    r.k = k
    const n = r.letters.length
    r.letters.forEach((el, j) => { const q = outCubic(clamp(k * 1.7 - j / n * .7)); el.style.transform = `translate3d(0,${((1 - q) * 140).toFixed(1)}%,0) rotate(${((1 - q) * 9).toFixed(1)}deg)` })
    const q = outCubic(clamp(k * 2 - 1)); r.row.style.opacity = q; r.row.style.transform = `translate3d(0,${((1 - q) * 26).toFixed(1)}px,0)`
    r.row.style.pointerEvents = q > .5 ? '' : 'none'
  })
}

/* never rest halfway between two screens: finish the swipe in the direction it was going */
let touching = false, restTimer, lastY = 0, heading = 1
const rest = () => {
  clearTimeout(restTimer)
  restTimer = setTimeout(() => {
    if (touching || busy || calm || document.body.classList.contains('opening')) return
    const top = films.offsetTop, above = scrollY < top                 // still between the line-up and the first screen
    const at = above ? scrollY / top - 1 : (scrollY - top) / S.full, i = Math.floor(at), k = at - i
    if (at > FRONT.length - 1 || k < .015 || k > .985) return
    const to = heading > 0 ? (k > .1 ? i + 1 : i) : (k < .9 ? i : i + 1)
    scrollTo({ top: Math.round(to < 0 ? 0 : top + to * S.full), behavior: 'smooth' })
  }, 150)
}
addEventListener('scroll', () => { if (scrollY !== lastY) heading = scrollY > lastY ? 1 : -1; lastY = scrollY; rest() }, { passive: true })
addEventListener('touchstart', () => { touching = true; clearTimeout(restTimer) }, { passive: true })
for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { touching = e.touches.length > 0; if (!touching) rest() }, { passive: true })

/* ---------- 3. patchwork ---------- */
const closeUp = $('#close'), quilt = $('.quilt'), seamCv = $('.seams'), seamCx = seamCv.getContext('2d')
const pieces = PIECES.map(p => {
  const el = document.createElement(p ? 'button' : 'div')
  el.className = 'patch' + (p ? '' : ' words')
  if (p) { el.type = 'button'; el.dataset.look = p[0]; el.setAttribute('aria-label', 'See ' + look(p[0]).name); el.innerHTML = `<img loading="lazy" alt="" src="${file(p[0], `-${p[1]}-c.webp`)}">` }
  else el.innerHTML = `<div><h2 id="close-h" class="name">${spell('Look closer', ['Look', 'closer'])}</h2><p>Tap a piece to see the whole look.</p></div>`
  quilt.append(el); return { el }
})
let seams = [], sewn = -1, quiltK = -1
function cutQuilt(W, H) {
  const bez = (a, b, c, d) => t => { const u = 1 - t; return [0, 1].map(i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]) }
  const P = (x, y) => [x * W, y * H]
  const rows = [
    bez(P(0, 0), P(.33, 0), P(.66, 0), P(1, 0)),
    bez(P(0, .25), P(.32, .335), P(.62, .165), P(1, .235)),
    bez(P(0, .53), P(.3, .455), P(.66, .60), P(1, .50)),
    bez(P(0, .765), P(.36, .845), P(.6, .695), P(1, .785)),
    bez(P(0, 1), P(.33, 1), P(.66, 1), P(1, 1))]
  const cuts = [[[.55, .47, .06]], [[.56, .50, -.07]], [[.33, .31, .04], [.68, .66, -.04]], [[.52, .46, .06]]]
  const run = (f, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => f(mix(a, b, i / n)))
  const side = (r, [a, b, bow]) => { const s = rows[r](a), e = rows[r + 1](b); return bez(s, [s[0] + bow * W, mix(s[1], e[1], .33)], [e[0] - bow * W, mix(s[1], e[1], .66)], e) }
  let k = 0; seams = []
  cuts.forEach((c, r) => {
    const sides = c.map(x => side(r, x))
    sides.forEach(f => seams.push(run(f, 0, 1, 60)))
    for (let i = 0; i <= c.length; i++) {
      const ta = i ? c[i - 1][0] : 0, tb = i < c.length ? c[i][0] : 1, ba = i ? c[i - 1][1] : 0, bb = i < c.length ? c[i][1] : 1
      let pts = [...run(rows[r], ta, tb), ...(i < c.length ? run(sides[i], 0, 1) : []), ...run(rows[r + 1], bb, ba), ...(i ? run(sides[i - 1], 1, 0) : [])]
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
      const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 1
      const q = pieces[k++], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
      Object.assign(q.el.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px',
        clipPath: `polygon(${pts.map(([x, y]) => `${(x - x0).toFixed(1)}px ${(y - y0).toFixed(1)}px`).join(',')})` })
      q.dx = (cx - W / 2) * .55 + ((k * 71) % 100 - 50) / 100 * W * .5; q.dy = (cy - H / 2) * .5 + ((k * 29) % 100 - 30) / 100 * H * .34; q.turn = ((k * 53) % 70) - 35; q.tip = ((k * 37) % 90) - 45
      q.words = q.el.classList.contains('words')
      if (q.words) {
        const pw = x1 - x0, size = fit(['closer'], pw * .74, Math.min(120, ((y1 - y0) * .70 - 56) / 1.72))
        q.el.style.setProperty('--px', Math.max(18, pw * .09) + 'px'); q.el.style.setProperty('--pr', pw * .1 + 'px')
        $('.name', q.el).style.fontSize = size + 'px'
      }
    }
  })
  for (let r = 1; r < 4; r++) seams.push(run(rows[r], 0, 1, 90))
  // turn every seam into two rows of evenly spaced stitches
  seams = seams.map((pts, si) => {
    const out = []; let carry = 0
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0)
      for (; carry < L; carry += 14) out.push([x0 + (x1 - x0) * carry / L, y0 + (y1 - y0) * carry / L, a])
      carry -= L
    }
    return { out, at: (si * 37 % 50) / 100 * .5 }
  })
  const d = Math.min(devicePixelRatio || 1, 2)
  seamCv.width = W * d; seamCv.height = H * d; seamCx.setTransform(d, 0, 0, d, 0, 0)
  quiltK = sewn = -1
}
function sew(k, W, H) {
  const key = Math.round(k * 400); if (key === sewn) return; sewn = key
  const c = seamCx; c.clearRect(0, 0, W, H); if (!key) return
  c.lineCap = 'round'
  for (const pass of [0, 1]) {
    c.strokeStyle = pass ? '#e6e5ea' : 'rgba(0,0,0,.5)'; c.lineWidth = pass ? 1.9 : 2.6; c.beginPath()
    for (const s of seams) {
      const n = Math.floor(s.out.length * clamp((k - s.at) / (1 - s.at)))
      for (let i = 0; i < n; i++) {
        const [x, y, a] = s.out[i], ca = Math.cos(a), sa = Math.sin(a)
        for (const o of [-6.5, 6.5]) {
          const px = x - sa * o, py = y + ca * o + (pass ? 0 : 1.6)
          c.moveTo(px - ca * 4, py - sa * 4); c.lineTo(px + ca * 4, py + sa * 4)
        }
      }
    }
    c.stroke()
  }
}
function drawQuilt(S) {
  const y = scrollY - closeUp.offsetTop, room = closeUp.offsetHeight - S.full
  if (y < -S.full || y > closeUp.offsetHeight) return
  const k = calm ? 1 : clamp((y + S.full * .55) / (room * .92 + S.full * .55))
  if (Math.abs(k - quiltK) < .0004) return
  quiltK = k
  pieces.forEach((q, i) => {
    const order = q.words ? 0 : .08 + (i * 5 % 9) / 9 * .24
    const e = q.words ? 1 : 1 - Math.pow(1 - clamp((k - order) / .36), 2.2), r = 1 - e, drift = r * (1 - k)
    q.el.style.transform = r ? `translate3d(${(q.dx * r).toFixed(1)}px,${(q.dy * r + drift * S.full * .30).toFixed(1)}px,0) scale(${(1 - r * .34).toFixed(3)}) rotateX(${(q.tip * r).toFixed(1)}deg) rotateY(${(-q.tip * r * .8).toFixed(1)}deg) rotate(${(q.turn * r).toFixed(1)}deg)` : 'none'
  })
  sew(clamp((k - .66) / .30), S.w, S.full)
}

/* ---------- 1. the line-up ---------- */
const looksEl = $('#looks'), walk = $('.walk'), figsEl = $('.figs'), nameEl = $('.bigname'), range = $('.scrub input'), ticks = $('.ticks')
const TYPES = ['All', ...new Set(LOOKS.map(o => o.type))]
$('.chips').innerHTML = TYPES.map((t, i) => `<button type="button" data-type="${t}" aria-pressed="${!i}">${t}</button>`).join('')
const figs = LOOKS.map(o => {
  const el = Object.assign(document.createElement('button'), { type: 'button', className: 'fig' })
  el.setAttribute('aria-label', o.name); el.dataset.fig = o.n
  const place = ORDER.indexOf(o.n)
  el.innerHTML = `<img alt="" decoding="async" loading="${place < 6 || place > 21 ? 'eager' : 'lazy'}" src="${file(o.n, '-f.webp')}">`
  figsEl.append(el)
  return { o, el, place, x: 0, y: 0, s: .5, a: 0, rot: 0, z: null, on: null }
})
let list = ORDER, type = 'All', pos = 0, goalPos = 0, crowd = false, here = -1, nameKey = '', nameAt = 0, dragging = null, box = { w: 1, h: 1 }, looksSeen = false, settled = false, hello = false
/* the line has no end: after the last look comes the first (short lists do have ends) */
const endless = () => list.length > 6
const spot = v => endless() ? ((Math.round(v) % list.length) + list.length) % list.length : clamp(Math.round(v), 0, list.length - 1)
const near = j => endless() ? j + Math.round((goalPos - j) / list.length) * list.length : j
const inside = v => endless() ? v : clamp(v, 0, list.length - 1)
const current = () => list[spot(goalPos)]

function setType(t) {
  const keep = current(); type = t
  list = ORDER.filter(n => t === 'All' || look(n).type === t)
  goalPos = pos = Math.max(0, list.indexOf(keep)); here = -1; settled = false
  range.max = list.length - 1; range.disabled = list.length < 2
  ticks.innerHTML = list.map(() => '<i></i>').join('')
  $$('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === t))
}
function setCrowd(on) {
  crowd = on; settled = false; here = -1
  looksEl.classList.toggle('crowd', on)
  const b = $('[data-do=crowd]'); b.textContent = on ? 'One by one' : 'Show all'; b.setAttribute('aria-pressed', on)
}
function bigName(text, rows) {
  if (nameKey === text) return; nameKey = text
  const old = [...nameEl.children]
  const size = fit(rows, innerWidth * .9, rows.length > 1 || crowd ? Math.min(innerWidth * .29, box.h * .195) : Math.min(innerWidth * .4, box.h * .29))
  const el = document.createElement('div'); el.className = 'name'; el.style.fontSize = size + 'px'; el.innerHTML = spell(text, rows)
  nameEl.append(el)
  if (calm) return old.forEach(o => o.remove())
  $$('.ln i', el).forEach((c, j) => c.animate([{ transform: 'translateY(140%) rotate(12deg)' }, { transform: 'none' }], { duration: 720, delay: 110 + j * 26, easing: OUT, fill: 'backwards' }))
  if (performance.now() - nameAt < 260) old.splice(0).forEach(o => o.remove())
  nameAt = performance.now()
  old.forEach(o => {
    o.setAttribute('aria-hidden', true)
    $$('.ln i', o).forEach((c, j) => c.animate([{ transform: 'none' }, { transform: 'translateY(-115%)' }], { duration: 210, delay: j * 6, easing: 'ease-in', fill: 'forwards' }))
    setTimeout(() => o.remove(), 300)
  })
}
function drawLooks(t, dt, S) {
  const r = looksEl.getBoundingClientRect(), seen = r.top < S.h && r.bottom > 0
  if (seen && !looksSeen) settled = false
  looksSeen = seen
  const home = scrollY < S.h * .5 ? (hello ? '' : 'Winter 2026') : 'All looks'
  if (home !== homeText) $('.home').textContent = homeText = home
  if (!seen) return
  if (parade) {                                             // the first models walk in
    const k = clamp((t - parade.t) / 2600); pos = goalPos + 3 * Math.pow(1 - k, 3.2)
    settled = false; if (k === 1) parade = null
  } else if (!dragging) pos = calm ? goalPos : mix(pos, goalPos, 1 - Math.pow(.0009, dt))
  if (Math.abs(pos - goalPos) < .0005) pos = goalPos
  const i = spot(dragging ? pos : goalPos), W = box.w, H = box.h
  const tall = Math.min(H * .79, W * 1.6)

  if (i !== here) {
    here = i
    const n = list[i]
    range.value = i; range.setAttribute('aria-valuetext', look(n).name)
    ;[...ticks.children].forEach((el, j) => el.classList.toggle('on', j === i))
    heart($('[data-do=save-now]'), n)
    const what = look(n)
    $('.what').innerHTML = hello ? 'Swipe to meet all 24' : crowd ? 'Tap anyone to see the look' : `${what.one}<i></i>${what.name} means ${what.means}`
    if (hello) { if (hello !== 'soon') bigName('Winter 2026', ['Winter', '2026']) }
    else if (crowd) bigName(type === 'All' ? 'All 24' : `${list.length} ${list.length === 1 ? look(list[0]).one : type}`, [type === 'All' ? 'All 24' : `${list.length} ${list.length === 1 ? look(list[0]).one : type}`])
    else bigName(look(n).name, lines(look(n).name))
  }
  if (settled && !dragging) return
  const f = spot(Math.floor(pos)), g = spot(Math.floor(pos) + 1)
  looksEl.style.backgroundColor = crowd ? blend(look(list[i]).c, '#2b2a28', .72) : blend(look(list[f]).c, look(list[g]).c, clamp(pos - Math.floor(pos)))

  let moving = Math.abs(pos - goalPos) > .0005
  const cols = W < 700 ? 6 : 12, rowsN = 24 / cols, nameH = Math.min(W * .27, H * .2)
  const rowH = (H - nameH) / (rowsN + .55), small = Math.min(rowH * 1.62, W / cols * 3)
  figs.forEach((q, qi) => {
    const j = list.indexOf(q.o.n), inList = j >= 0
    let x, y, s, a, z, rot = 0, back = false
    if (crowd) {
      const row = Math.floor(q.place / cols), col = q.place % cols
      x = W * (.045 + .91 * (col + .5 + (row % 2 ? .2 : -.2)) / cols)
      y = -(rowsN - 1 - row) * rowH - H * .015; s = small / tall; z = row * 24 + 12 - Math.abs(col - cols / 2); a = inList ? 1 : .1
    } else {
      let o = inList ? j - pos : (q.place - LOOKS.length / 2) * 2
      if (inList && endless()) o -= Math.round(o / list.length) * list.length
      const d = Math.abs(o)
      const step = Math.min(W * .47, tall * .5)
      x = W / 2 + Math.sign(o) * Math.pow(d, .82) * step; y = -Math.min(d, 3) * H * .022
      s = 1 / (1 + d * .42); z = 200 - Math.round(d * 10); a = !inList || d > 2.7 ? 0 : d > 1.8 ? (2.7 - d) / .9 : 1
      back = d > .55
      if (d > 3 && q.a < .03) q.x = x                          // out of sight: step round to the other end
    }
    const rate = calm ? 1 : 1 - Math.pow(dragging ? .0000001 : .0009 * (1 + (crowd ? qi % 7 : 0) * 1.4), dt)
    const px = q.x
    q.x = mix(q.x, x, rate); q.y = mix(q.y, y, rate); q.s = mix(q.s, s, rate); q.a = mix(q.a, a, calm ? 1 : 1 - Math.pow(.0004, dt))
    q.rot = calm ? 0 : mix(q.rot, clamp((q.x - px) / Math.max(dt, .008) * -.0045, -6, 6), .14)   // they sway like clothes on a rail
    if (Math.abs(q.x - x) + Math.abs(q.y - y) + Math.abs(q.s - s) * 200 + Math.abs(q.a - a) * 50 + Math.abs(q.rot) * 4 > .5) moving = true
    const w = tall * q.o.r
    if (q.w !== w || q.h !== tall) { q.w = w; q.h = tall; q.el.style.width = w + 'px'; q.el.style.height = tall + 'px' }
    q.el.style.transform = `translate3d(${(q.x - w / 2).toFixed(1)}px,${q.y.toFixed(1)}px,0) rotate(${q.rot.toFixed(2)}deg) scale(${q.s.toFixed(4)})`
    q.el.style.opacity = q.a.toFixed(3)
    const show = q.a > .02
    if (show !== q.on) { q.on = show; q.el.style.visibility = show ? 'visible' : 'hidden' }
    if (z !== q.z) { q.z = z; q.el.style.zIndex = z }
    if (back !== q.back) { q.back = back; q.el.classList.toggle('back', back) }
    const tab = inList && (crowd || j === i) ? 0 : -1
    if (q.tab !== tab) { q.tab = tab; q.el.tabIndex = tab }
  })
  settled = !moving
}
walk.addEventListener('pointerdown', e => {
  if (crowd || e.button) return
  greet(false)
  dragging = { x: e.clientX, at: pos, far: 0, trail: [[e.timeStamp, e.clientX]] }
})
addEventListener('pointermove', e => {
  if (!dragging) return
  const dx = e.clientX - dragging.x
  dragging.far = Math.max(dragging.far, Math.abs(dx))
  if (dragging.far > 6 && !walk.classList.contains('drag')) { walk.classList.add('drag'); try { walk.setPointerCapture(e.pointerId) } catch {} }
  pos = dragging.at - dx / (box.w * .44)
  const end = list.length - 1
  if (!endless()) { if (pos < 0) pos *= .3; else if (pos > end) pos = end + (pos - end) * .3 }
  goalPos = inside(pos); settled = false
  dragging.trail.push([e.timeStamp, e.clientX]); if (dragging.trail.length > 6) dragging.trail.shift()
})
let swiped = 0
const letGo = e => {
  if (!dragging) return
  const T = dragging.trail, [t0, x0] = T[0], [t1, x1] = T[T.length - 1], speed = t1 > t0 && e.timeStamp - t1 < 90 ? (x1 - x0) / (t1 - t0) : 0
  if (dragging.far > 6) {
    swiped = e.timeStamp
    let to = Math.round(pos - clamp(speed * .42, -2, 2))
    if (Math.abs(speed) > .25 && to === Math.round(dragging.at)) to -= Math.sign(speed)
    goalPos = inside(to)
  } else goalPos = Math.round(goalPos)
  dragging = null; walk.classList.remove('drag'); settled = false; here = -1
}
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo)
range.addEventListener('input', () => { greet(false); goalPos = near(+range.value); settled = false })
walk.addEventListener('keydown', e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || crowd) return
  greet(false); goalPos = inside(Math.round(goalPos) + d); settled = false; e.preventDefault()
  requestAnimationFrame(() => figs[current() - 1].el.focus({ preventScroll: true }))
})

/* the first moment: "Winter 2026" stands behind the models, then makes room for their names */
let parade = null, homeText = null
function greet(on) {
  if (on) { hello = true; here = -1; return }
  if (parade) { parade = null; pos = goalPos; settled = false }
  if (hello) { hello = false; here = -1; settled = false }
}

/* people overlap in the group photo, so a tap picks the closest face and jacket */
const nearest = (x, y) => {
  let best = -1, far = 1e9
  for (const n of list) {
    const b = figs[n - 1].el.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - x, (b.top + b.height * .24 - y) * .8)
    if (d < far) { far = d; best = n }
  }
  return best
}

/* ---------- 4. every name on its own woven label ---------- */
const labels = $('.labels')
labels.innerHTML = [...LOOKS].sort((a, b) => a.name.localeCompare(b.name)).map(o => `<button type="button" data-look="${o.n}" style="--c:${o.c}">${o.name}</button>`).join('')
if (!calm) {
  const sewOn = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    sewOn.unobserve(e.target)
    e.target.animate([{ clipPath: 'inset(-10px 100% -20px -10px)' }, { clipPath: 'inset(-10px -10px -20px -10px)' }], { duration: 620, delay: i * 55, easing: OUT, fill: 'backwards' })
  }), { rootMargin: '0px 0px -6% 0px' })
  $$('button', labels).forEach(b => sewOn.observe(b))
}

/* ---------- one look, opened through the hexagon ---------- */
const sheet = $('#look'), keeps = $('#saved')
let tapAt = null, pushed = false
addEventListener('pointerdown', e => { tapAt = [e.clientX, e.clientY] }, true)
function fill(n) {
  const o = look(n), nx = look(ORDER[(ORDER.indexOf(n) + 1) % ORDER.length])
  const pics = o.film ? o.stills.map(j => file(n, `-${j}.webp`)) : [mainPic(n)]
  const size = (name, room) => fit(lines(name), Math.min(innerWidth, 540) * room, 132)
  sheet.style.setProperty('--c', o.c)
  sheet.innerHTML = `<div class="sheet"><button class="shut" type="button" data-do="close" aria-label="Close">${icon('x')}</button>
    <div class="lead${o.film ? '' : ' photo'}"><img src="${mainPic(n)}" alt="${o.name}, ${o.one.toLowerCase()}"${o.film ? '' : ' data-zoom'}>${o.film ? `<video muted loop playsinline preload="auto" src="${file(n, '.mp4')}" aria-label="${o.name} film"></video>` : ''}
      <div class="lead-copy"><h2 id="look-h" class="name" style="font-size:${size(o.name, .86)}px">${spell(o.name)}</h2><p class="means">means ${o.means}</p></div></div>
    <div class="say"><p class="desc">${o.say}</p><p class="hint">${o.film ? 'Press and hold a photo below to see the cloth up close.' : 'Press and hold the photo to see the cloth up close.'}</p></div>
    <div class="pile">${pics.map((p, i) => `<figure${o.film ? '' : ' class="whole"'}><img loading="lazy" src="${p}" alt="${o.name}, photo ${i + 1}" data-zoom draggable="false"></figure>`).join('')}</div>
    <button class="next" type="button" data-next="${nx.n}" style="--nc:${nx.c}"><div><span>Next look</span><div class="name" style="font-size:${size(nx.name, .52)}px">${spell(nx.name)}</div></div><img loading="lazy" alt="" src="${file(nx.n, '-f.webp')}"></button>
    <div class="bar"><button class="round" type="button" data-do="save" data-n="${n}">${icon('heart')}</button><a class="pill solid" target="_blank" rel="noopener" href="${wa([n])}">${icon('wa')}<span><span class="roomy">Ask on </span>WhatsApp</span></a><a class="round" target="_blank" rel="noopener" href="https://ig.me/m/${INSTA}" data-copy="${n}" aria-label="Ask on Instagram">${icon('ig')}</a><button class="round" type="button" data-do="share" data-n="${n}" aria-label="Share this look">${icon('share')}</button></div></div>`
  sheet.scrollTop = 0; sheet.dataset.n = n; showSaved()
  const v = $('video', sheet)
  if (v) { v.muted = true; v.addEventListener('playing', () => v.classList.add('ready'), { once: true }); if (!calm) v.play().catch(() => {}); new IntersectionObserver(([e]) => { if (!sheet.open || calm) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause() }, { root: sheet }).observe(v) }
  if (!calm) $$('.lead .ln i', sheet).forEach((c, j) => c.animate([{ transform: 'translateY(140%) rotate(10deg)' }, { transform: 'none' }], { duration: 850, delay: 260 + j * 32, easing: OUT, fill: 'backwards' }))
}
async function showLook(n) {
  const [x, y] = tapAt || [innerWidth / 2, innerHeight / 2]
  const was = sheet.open
  if (keeps.open) keeps.close()
  busy = true; document.body.classList.add('held'); playFilms(false)
  if (was && +sheet.dataset.n === n) return
  if (was && !calm) {                                     // the next look opens over this one
    const ghost = $('#iris') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'iris' }))
    ghost.style.background = look(n).c; sheet.append(ghost)
    await ghost.animate({ clipPath: [hex(x, y, 0), hex(x, y, reach(x, y))] }, { duration: 460, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished
    document.body.append(ghost); fill(n); sheet.append(ghost)
    await ghost.animate({ opacity: [1, 0] }, { duration: 340 }).finished
    ghost.remove(); return
  }
  fill(n)
  if (!was) { sheet.showModal(); sheet.focus({ preventScroll: true }) }
  if (!calm) sheet.animate({ clipPath: [hex(x, y, 0), hex(x, y, reach(x, y))] }, { duration: 760, easing: 'cubic-bezier(.45,0,.2,1)' })
}
async function hideLook() {
  if (!sheet.open || sheet.leaving) return
  sheet.leaving = true
  const n = +sheet.dataset.n, k = list.indexOf(n)
  if (k >= 0) { goalPos = pos = k; here = -1; settled = false }
  const x = innerWidth / 2, y = innerHeight / 2
  if (!calm) await sheet.animate({ clipPath: [hex(x, y, reach(x, y)), hex(x, y, 0)] }, { duration: 480, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' }).finished
  sheet.close(); sheet.getAnimations().forEach(a => a.cancel()); sheet.replaceChildren(); sheet.leaving = false
  busy = false; document.body.classList.remove('held')
}
const wanted = () => { const m = location.hash.match(/^#look-(\d\d)$/); return m && LOOKS[+m[1] - 1] ? +m[1] : 0 }
function openLook(n) {
  if (sheet.open) history.replaceState(history.state, '', '#look-' + pad(n))
  else { history.pushState({ look: 1 }, '', '#look-' + pad(n)); pushed = true }
  showLook(n)
}
function closeLook() {
  if (pushed) { pushed = false; history.back() }
  else { history.replaceState(null, '', location.pathname + location.search); hideLook() }
}
addEventListener('popstate', () => { const n = wanted(); n ? showLook(n) : (pushed = false, hideLook()) })
sheet.addEventListener('cancel', e => { e.preventDefault(); closeLook() })

function openSaved() {
  const ns = [...saved].sort((a, b) => a - b)
  keeps.innerHTML = `<h2 id="saved-h">Saved looks</h2><button class="shut" type="button" data-do="close-saved" aria-label="Close">${icon('x')}</button>` + (ns.length
    ? `<div class="keeps">${ns.map(n => `<button type="button" data-look="${n}" style="--c:${look(n).c}"><img alt="" src="${file(n, '-f.webp')}"><span>${look(n).name}</span></button>`).join('')}</div><div class="contacts">${ways(ns)}</div>`
    : `<p class="empty">Nothing saved yet. Tap the heart on a look and it will wait for you here.</p><button class="pill solid" type="button" data-do="browse">See all looks</button>`)
  if (!keeps.open) keeps.showModal()
}
keeps.addEventListener('click', e => { if (e.target === keeps && e.clientY < keeps.getBoundingClientRect().top) keeps.close() })

/* ---------- hexagon lens: press and hold ---------- */
const lens = $('#lens'); lens.innerHTML = '<i></i>'
let hold = null
const aim = (x, y) => {
  const r = hold.img.getBoundingClientRect(), nw = hold.img.naturalWidth, nh = hold.img.naturalHeight
  const base = Math.max(r.width / nw, r.height / nh), z = 2.5, fw = nw * base, fh = nh * base
  const ox = (r.width - fw) * .5, oy = (r.height - fh) * .3
  const u = x - r.left - ox, v = y - r.top - oy, i = lens.firstChild
  i.style.backgroundSize = `${fw * z}px ${fh * z}px`
  i.style.backgroundPosition = `${106 - u * z}px ${118 - v * z}px`
  const up = y - 150 > 118 ? -150 : 150
  lens.style.setProperty('--x', clamp(x, 100, innerWidth - 100) + 'px'); lens.style.setProperty('--y', y + up + 'px')
}
sheet.addEventListener('pointerdown', e => {
  const img = e.target.closest('img[data-zoom]'); if (!img || e.button) return
  hold = { img, x: e.clientX, y: e.clientY, on: false }
  hold.timer = setTimeout(() => {
    hold.on = true; sheet.append(lens)
    lens.firstChild.style.backgroundImage = `url("${img.currentSrc || img.src}")`
    aim(hold.x, hold.y); void lens.offsetWidth; lens.classList.add('on')
  }, 240)
})
const drop = () => { if (!hold) return; clearTimeout(hold.timer); lens.classList.remove('on'); hold = null }
sheet.addEventListener('pointermove', e => {
  if (!hold) return
  if (hold.on) aim(e.clientX, e.clientY)
  else if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 9) drop()
})
sheet.addEventListener('touchmove', e => { if (hold && hold.on) e.preventDefault() }, { passive: false })
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, drop)
sheet.addEventListener('contextmenu', e => { if (e.target.closest('img')) e.preventDefault() })

/* ---------- jump between parts without racing through every screen ---------- */
async function leap(id) {
  const to = $(id); if (!to) return
  const go = () => scrollTo({ top: to.offsetTop, behavior: 'instant' })
  if (calm || Math.abs(to.offsetTop - scrollY) < innerHeight * 1.2) return to.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' })
  const iris = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'iris' })), [x, y] = tapAt || [innerWidth / 2, 30]
  await iris.animate({ clipPath: [hex(x, y, 0), hex(x, y, reach(x, y))] }, { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished
  go(); await wait(120)
  await iris.animate({ opacity: [1, 0] }, { duration: 380, fill: 'forwards' }).finished
  iris.remove()
}

/* ---------- taps ---------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('a,button'); if (!el) return
  const d = el.dataset, href = el.getAttribute('href') || ''
  if (href[0] === '#') { e.preventDefault(); return leap(href) }
  if (d.copy !== undefined) { const ok = await copy(message(d.copy ? d.copy.split(',').map(Number) : [])); note(ok ? 'Message copied. Paste it in the chat.' : 'Mention the look name in your message.'); return }
  if (d.look) return openLook(+d.look)
  if (d.next) return openLook(+d.next)
  if (d.type) { greet(false); return setType(d.type) }
  if (d.fig) {
    if (e.timeStamp - swiped < 250) return
    const j = list.indexOf(crowd && e.detail ? nearest(e.clientX, e.clientY) : +d.fig); if (j < 0) return
    if (crowd) { goalPos = pos = j; return setCrowd(false) }
    if (j === spot(goalPos)) return openLook(+d.fig)
    goalPos = near(j); settled = false; return
  }
  switch (d.do) {
    case 'save': case 'save-now': return toggleSave(+d.n, el)
    case 'open-now': return openLook(current())
    case 'crowd': greet(false); return setCrowd(!crowd)
    case 'saved': return openSaved()
    case 'close': return closeLook()
    case 'close-saved': return keeps.close()
    case 'browse': keeps.close(); return leap('#looks')
    case 'share': {
      const n = +d.n, url = link(n) || location.href, data = { title: `${look(n).name} | Sachi by Shuchi`, url }
      if (navigator.share) { try { await navigator.share(data) } catch {} return }
      note(await copy(url) ? 'Link copied.' : 'Copy the link from the address bar.')
    }
  }
})

/* ---------- sizes ---------- */
const S = { w: 0, h: 0, full: 0 }
function measure() {
  const w = innerWidth, full = stage.offsetHeight
  S.h = innerHeight
  box = { w: walk.clientWidth, h: walk.clientHeight }; settled = false
  if (w === S.w && full === S.full) return
  S.w = w; S.full = full
  const cv = $('.cloth'); if (cloth && !plain) cloth.size(cv.clientWidth, cv.clientHeight)
  const wide = w / S.h >= .8
  reel.forEach(r => { $('.name', r.el).style.fontSize = fit(r.rows, wide ? w * .42 : w - 78, Math.min(wide ? w * .17 : w * .33, S.h * .2)) + 'px'; r.k = null })
  reel.forEach(sewPhoto)
  cutQuilt(w, full); nameKey = ''; here = -1
}
addEventListener('resize', measure)

/* ---------- one clock for everything ---------- */
let lastT = 0
function frame(t) {
  const dt = Math.min(.05, (t - lastT) / 1000 || .016); lastT = t
  if (!busy) { drawFilms(t, dt, S); drawQuilt(S); drawLooks(t, dt, S) }
  requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange', () => { if (document.hidden) playFilms(false) })
$('.cloth').addEventListener('webglcontextlost', e => { e.preventDefault(); goPlain() })

/* ---------- opening ---------- */
async function opening() {
  const body = document.body, linked = wanted()
  let again = false; try { again = sessionStorage.getItem('opened') === '1'; sessionStorage.setItem('opened', '1') } catch {}
  const ready = Promise.race([Promise.all(ORDER.slice(0, 4).map(n => $('img', figs[n - 1].el).decode().catch(() => {}))), wait(3500)])
  const fetchAll = () => figs.forEach(q => { $('img', q.el).loading = 'eager' })          // then fetch everyone else
  if (calm || linked || scrollY > innerHeight * .5) { body.classList.remove('opening'); return fetchAll() }
  scrollTo(0, 0); hello = 'soon'; nameEl.replaceChildren(); nameKey = ''; pos = goalPos + 3; parade = { t: 1e12 }      // waiting behind the logo
  const done = () => { clearTimeout(late); body.classList.remove('opening', 'opened'); looksEl.getAnimations().forEach(a => a.cancel()); holder.replaceChildren(); fetchAll(); if (parade && parade.t > 1e11) parade.t = performance.now(); setTimeout(() => greet(false), again ? 1100 : 1900) }
  const holder = $('#open'), art = logo(holder), late = setTimeout(done, 9000)   // never keep anyone waiting
  let skip; const skipped = new Promise(r => { skip = r; holder.addEventListener('pointerdown', r, { once: true }) })
  await Promise.race([art.draw(again ? 700 : 2300), skipped])
  await ready
  if (!body.classList.contains('opening')) return
  const r = $('svg', holder).getBoundingClientRect(), k = r.width / 940
  const x = r.left + (488 - 20) * k, y = r.top + (247 - 20) * k, R = 126 * k
  await looksEl.animate({ clipPath: [hex(x, y, 0), hex(x, y, R)] }, { duration: again ? 350 : 620, easing: OUT, fill: 'forwards' }).finished.catch(() => {})
  if (!body.classList.contains('opening')) return
  if (!again) await Promise.race([wait(260), skipped])
  const grow = looksEl.animate({ clipPath: [hex(x, y, R), hex(x, y, reach(x, y))] }, { duration: again ? 600 : 1050, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' })
  if (parade) parade.t = performance.now() + 60
  greet(true)
  await wait(again ? 250 : 520); if (body.classList.contains('opening')) body.classList.add('opened')
  await grow.finished.catch(() => {})
  if (!body.classList.contains('opening')) return
  done()
}

/* ---------- start ---------- */
;(async () => {
  $('footer .contacts').innerHTML = ways([])
  setType('All'); showSaved()
  await Promise.race([document.fonts.load('100px Viaoda'), wait(1500)])
  measure(); requestAnimationFrame(frame)
  const foot = $('.logo-draw'), sign = logo(foot)
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); sign.draw(2300) } }, { threshold: .35 }).observe(foot)
  document.fonts.ready.then(() => { S.w = 0; measure() })
  if (wanted()) showLook(wanted())
  await opening()
  if (plain && location.protocol !== 'file:') console.info('Showing films without the cloth effect.')
})()
