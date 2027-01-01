/** Keeps the page from moving when it is dragged. In Chrome on iPhone that brings back its full toolbars, and nothing in
 * the page can hide them again. Anything that scrolls inside `root` still does. Returns the function that undoes it. */
export function holdPage(root: HTMLElement) {
  let start: Touch | null = null
  let inner: boolean | null = null
  const down = (e: TouchEvent) => { start = e.touches.length === 1 ? e.touches[0] : null; inner = null }
  const move = (e: TouchEvent) => {
    if (!start || e.touches.length > 1) return
    // The first move decides for the whole gesture: iOS ignores a later preventDefault.
    inner ??= canScroll(e.target as Element, root, e.touches[0].clientX - start.clientX, e.touches[0].clientY - start.clientY)
    if (!inner && e.cancelable) e.preventDefault()
  }
  root.addEventListener('touchstart', down, { passive: true })
  root.addEventListener('touchmove', move, { passive: false })
  return () => { root.removeEventListener('touchstart', down); root.removeEventListener('touchmove', move) }
}

/** Whether something between `el` and `root` can still scroll the way the finger moves. */
function canScroll(el: Element | null, root: Element, dx: number, dy: number) {
  const across = Math.abs(dx) > Math.abs(dy)
  for (; el && el !== root; el = el.parentElement) {
    const style = getComputedStyle(el)
    if (!/auto|scroll/.test(across ? style.overflowX : style.overflowY)) continue
    const [at, room] = across ? [el.scrollLeft, el.scrollWidth - el.clientWidth] : [el.scrollTop, el.scrollHeight - el.clientHeight]
    if ((across ? dx : dy) > 0 ? at > 0 : at < room - 1) return true
  }
  return false
}
