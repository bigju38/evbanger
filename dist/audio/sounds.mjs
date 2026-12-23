import classic from './sounds/classic.mjs?v=28'
import sport from './sounds/sport.mjs?v=28'
import thunder from './sounds/thunder.mjs?v=28'
import boost from './sounds/boost.mjs?v=28'
import aristo from './sounds/aristo.mjs?v=28'
import supra from './sounds/supra.mjs?v=28'
import steel from './sounds/steel.mjs?v=28'
import orbit from './sounds/orbit.mjs?v=28'
import rotor from './sounds/rotor.mjs?v=28'

import steam from './sounds/steam.mjs?v=28'
import metro from './sounds/metro.mjs?v=28'
import pulsar from './sounds/pulsar.mjs?v=28'
import abyss from './sounds/abyss.mjs?v=28'
import dragon from './sounds/dragon.mjs?v=28'
import chopper from './sounds/chopper.mjs?v=28'
import reactor from './sounds/reactor.mjs?v=28'
import retro from './sounds/retro.mjs?v=28'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [
  aristo, sport, classic, supra, boost, thunder, rotor, steel,
  chopper, steam, metro,
  reactor, orbit, pulsar, retro, abyss, dragon
]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  return box.cut > 0 && !soundById.get(id)?.create ? 0 : box.load
}
