// Shared by both films: every value is a function of time.
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const inOut = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2)
export const out = (x: number) => 1 - (1 - x) ** 4
/** 0 → 1 between two moments. */
export const seg = (t: number, a: number, len: number, ease = inOut) => ease(clamp((t - a) / len))
/** 0 → 1 with a small overshoot. */
export const spring = (t: number, a: number, speed = 1) => { const x = (t - a) * speed; return x <= 0 ? 0 : 1 - Math.exp(-9 * x) * Math.cos(13 * x) }
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
