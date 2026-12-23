import classic from './sounds/classic.mjs?v=25'
import sport from './sounds/sport.mjs?v=25'
import thunder from './sounds/thunder.mjs?v=25'
import boost from './sounds/boost.mjs?v=25'
import aristo from './sounds/aristo.mjs?v=25'
import supra from './sounds/supra.mjs?v=25'
import steel from './sounds/steel.mjs?v=25'
import orbit from './sounds/orbit.mjs?v=25'
import rotor from './sounds/rotor.mjs?v=25'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [classic, sport, thunder, boost, aristo, supra, steel, orbit, rotor]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))
