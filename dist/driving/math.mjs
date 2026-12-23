export const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
export const approach = (value, target, dt, tau) => value + (target - value) * -Math.expm1(-dt / tau)
