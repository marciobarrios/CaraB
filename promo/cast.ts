export const CAST = [
  { id: 'papa', name: 'Papá', look: 32, picks: 2 },
  { id: 'abuela', name: 'Abuela', look: 292, picks: 3 },
  { id: 'lola', name: 'Lola', look: 45, picks: 1 },
  { id: 'leo', name: 'Leo', look: 45, picks: 2 },
] as const
export type Id = (typeof CAST)[number]['id']
