import { useCallback, useEffect, useRef, useState } from 'react'
import { song } from './songs'

/** Les adreces dels fragments poden caducar: si una falla, se'n demana una de nova a iTunes. */
async function freshPreview(id: number): Promise<string | undefined> {
  const r = await fetch(`https://itunes.apple.com/lookup?id=${id}&country=es`)
  return (await r.json()).results?.[0]?.previewUrl
}

export function useAudio(id: number) {
  const el = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Un sol element per a tota la partida: iOS només desbloqueja el que s'ha tocat.
    const audio = (el.current ??= new Audio())
    let retried = false
    let alive = true
    const on = {
      play: () => setPlaying(true),
      pause: () => setPlaying(false),
      // When the clip ends, the arm goes back to its rest.
      ended: () => { setPlaying(false); setProgress(0) },
      timeupdate: () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0),
      error: async () => {
        if (retried) return setFailed(true)
        retried = true
        const url = await freshPreview(id).catch(() => undefined)
        if (!alive) return
        if (url) audio.src = url
        else setFailed(true)
      },
    }
    setProgress(0)
    setFailed(false)
    setPlaying(false)
    for (const [name, fn] of Object.entries(on)) audio.addEventListener(name, fn)
    audio.preload = 'auto'
    audio.src = song(id).preview
    // Sense això, la pantalla de bloqueig pot ensenyar dades del fitxer i donar la resposta.
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: 'Cara B', artist: '?' })
    return () => {
      alive = false
      for (const [name, fn] of Object.entries(on)) audio.removeEventListener(name, fn)
      audio.pause()
    }
  }, [id])

  const toggle = useCallback(() => {
    const audio = el.current!
    if (audio.paused) audio.play().catch((e: DOMException) => { if (e.name !== 'AbortError' && e.name !== 'NotSupportedError') setFailed(true) })
    else audio.pause()
  }, [])
  return { playing, progress, failed, toggle }
}

let ctx: AudioContext | undefined
/** Dues notes de sintetitzador: cap amunt si s'encerta, cap avall si no. */
export function jingle(good: boolean) {
  try {
    ctx ??= new AudioContext()
    const notes = good ? [523, 659, 784, 1047] : [330, 262, 196]
    notes.forEach((f, i) => {
      const t = ctx!.currentTime + i * 0.09
      const osc = ctx!.createOscillator()
      const gain = ctx!.createGain()
      osc.type = 'triangle'
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.16, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
      osc.connect(gain).connect(ctx!.destination)
      osc.start(t)
      osc.stop(t + 0.3)
    })
  } catch { /* sense àudio, el joc continua */ }
}
