// Runs before any page script, in the film and in the game frames. Time only moves when __tick(ms) is called,
// so every frame of the video is exact and repeatable.
(() => {
  let now = 0, queue = [], id = 0
  const real = { timeout: window.setTimeout.bind(window) }
  performance.now = () => now
  window.requestAnimationFrame = (f) => (queue.push([++id, f]), id)
  window.cancelAnimationFrame = (n) => { queue = queue.filter(([i]) => i !== n) }
  Element.prototype.setPointerCapture = () => {}
  // Smooth scrolling runs on the compositor's own clock: ease it here instead.
  Element.prototype.scrollIntoView = function () {
    const box = this.closest('.shelf, .scores')
    if (!box) return
    const from = box.scrollLeft, t0 = now
    const r = this.getBoundingClientRect(), b = box.getBoundingClientRect()
    const to = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, from + r.left + r.width / 2 - b.left - b.width / 2))
    requestAnimationFrame(function step() {
      const k = Math.min(1, (now - t0) / 400)
      box.scrollLeft = from + (to - from) * (1 - (1 - k) ** 3)
      if (k < 1) requestAnimationFrame(step)
    })
  }
  // A silent record player: the soundtrack is added later.
  const sounds = new Set()
  window.Audio = class extends EventTarget {
    paused = true; currentTime = 0; duration = 30
    constructor() { super(); sounds.add(this) }
    play() { this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve() }
    pause() { if (!this.paused) { this.paused = true; this.dispatchEvent(new Event('pause')) } }
  }
  window.AudioContext = class { constructor() { throw new Error('muted') } }
  const seen = new WeakMap()
  window.__tick = async (ms) => {
    const dt = ms - now
    now = ms
    for (const a of sounds) if (!a.paused) {
      a.currentTime += dt / 1000
      // About four times a second, like a browser: the arm's own transition fills in between.
      if (now - (a.told ?? -1e9) >= 250) { a.told = now; a.dispatchEvent(new Event('timeupdate')) }
    }
    const run = queue; queue = []
    for (const [, f] of run) f(now)
    await new Promise((r) => real.timeout(r, 0))
    await new Promise((r) => real.timeout(r, 0))
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { a.pause(); a.currentTime = 0; seen.set(a, 0); continue }
      const at = seen.get(a) + dt * a.playbackRate
      seen.set(a, at)
      const end = a.effect.getComputedTiming().endTime
      if (at >= end) a.finish(); else a.currentTime = at
    }
  }
})()
