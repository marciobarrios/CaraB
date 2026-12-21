import { describe, expect, it } from 'vitest'
import { SONGS, THEMES, songsIn } from './songs'

describe('llista de cançons', () => {
  it('no repeteix cap gravació ni cap cançó', () => {
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
    expect(new Set(SONGS.map((s) => `${s.artist}|${s.title}`)).size).toBe(SONGS.length)
  })
  it('totes tenen any creïble i fragment', () => {
    for (const s of SONGS) {
      expect(s.year, s.title).toBeGreaterThan(1930)
      expect(s.year, s.title).toBeLessThan(2027)
      expect(s.preview, s.title).toMatch(/^https:\/\//)
    }
  })
  it('cada temàtica dona per a una partida de sis persones', () => {
    for (const t of THEMES) expect(songsIn([t]).length, t).toBeGreaterThanOrEqual(36)
  })
})
