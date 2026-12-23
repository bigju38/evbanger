import classic from './sounds/classic.mjs?v=33'
import sport from './sounds/sport.mjs?v=33'
import thunder from './sounds/thunder.mjs?v=33'
import boost from './sounds/boost.mjs?v=33'
import aristo from './sounds/aristo.mjs?v=33'
import supra from './sounds/supra.mjs?v=33'
import nitrous from './sounds/nitrous.mjs?v=33'
import steel from './sounds/steel.mjs?v=33'
import orbit from './sounds/orbit.mjs?v=33'
import rotor from './sounds/rotor.mjs?v=33'

import steam from './sounds/steam.mjs?v=33'
import metro from './sounds/metro.mjs?v=33'
import pulsar from './sounds/pulsar.mjs?v=33'
import abyss from './sounds/abyss.mjs?v=33'
import human from './sounds/human.mjs?v=33'
import dragon from './sounds/dragon.mjs?v=33'
import chopper from './sounds/chopper.mjs?v=33'
import reactor from './sounds/reactor.mjs?v=33'
import retro from './sounds/retro.mjs?v=33'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [
  aristo, sport, classic, supra, nitrous, boost, thunder, rotor, steel,
  chopper, steam, metro,
  reactor, orbit, pulsar, retro, abyss, dragon, human
]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  return box.cut > 0 && !soundById.get(id)?.create ? 0 : box.load
}
