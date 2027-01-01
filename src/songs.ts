import data from './songs.json'

export const THEMES = ['temazos', 'catala', 'nadal', 'verbena', 'cine', 'guateque', 'perreo', 'tropical', 'poplatino', 'rock', 'discoteca', 'dibujos', 'popespanol', 'rumba', 'indie'] as const
export type Theme = (typeof THEMES)[number]
export type Song = { id: number; theme: Theme; artist: string; title: string; year: number; preview: string; url: string; cover: string }

export const SONGS = data as Song[]
const byId = new Map(SONGS.map((s) => [s.id, s]))
export const song = (id: number) => byId.get(id)!
export const yearOf = (id: number) => song(id).year
export const songsIn = (themes: readonly Theme[]) => SONGS.filter((s) => themes.includes(s.theme))
