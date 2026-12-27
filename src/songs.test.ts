import { describe, expect, it } from 'bun:test'
import { SONGS, THEMES, songsIn } from './songs'

describe('llista de cançons', () => {
  it('no repeteix cap gravació ni cap cançó', () => {
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
    expect(new Set(SONGS.map((s) => `${s.artist}|${s.title}`)).size).toBe(SONGS.length)
  })
  it('totes tenen any creïble, fragment i caràtula', () => {
    for (const s of SONGS) {
      expect(s.year, s.title).toBeGreaterThan(1930)
      expect(s.year, s.title).toBeLessThan(2027)
      expect(s.preview, s.title).toMatch(/^https:\/\//)
      expect(s.cover, s.title).toMatch(/^https:\/\/.+\/600x600bb\.jpg$/)
    }
  })
  it('cada temàtica dona per a una partida de sis persones', () => {
    for (const t of THEMES) expect(songsIn([t]).length, t).toBeGreaterThanOrEqual(36)
  })
})
