import classic from './sounds/classic.mjs?v=24'
import sport from './sounds/sport.mjs?v=24'
import thunder from './sounds/thunder.mjs?v=24'
import boost from './sounds/boost.mjs?v=24'
import aristo from './sounds/aristo.mjs?v=24'
import supra from './sounds/supra.mjs?v=24'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [classic, sport, thunder, boost, aristo, supra]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))
