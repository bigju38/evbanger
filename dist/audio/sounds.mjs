import classic from './sounds/classic.mjs?v=26'
import sport from './sounds/sport.mjs?v=26'
import thunder from './sounds/thunder.mjs?v=26'
import boost from './sounds/boost.mjs?v=26'
import aristo from './sounds/aristo.mjs?v=26'
import supra from './sounds/supra.mjs?v=26'
import steel from './sounds/steel.mjs?v=26'
import orbit from './sounds/orbit.mjs?v=26'
import rotor from './sounds/rotor.mjs?v=26'

import steam from './sounds/steam.mjs?v=26'
import metro from './sounds/metro.mjs?v=26'
import pulsar from './sounds/pulsar.mjs?v=26'
import abyss from './sounds/abyss.mjs?v=26'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [classic, sport, thunder, boost, aristo, supra, steel, orbit, rotor, steam, metro, pulsar, abyss]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  return box.cut > 0 && !soundById.get(id)?.create ? 0 : box.load
}
