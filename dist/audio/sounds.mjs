import classic from './sounds/classic.mjs?v=29'
import sport from './sounds/sport.mjs?v=29'
import thunder from './sounds/thunder.mjs?v=29'
import boost from './sounds/boost.mjs?v=29'
import aristo from './sounds/aristo.mjs?v=29'
import supra from './sounds/supra.mjs?v=29'
import steel from './sounds/steel.mjs?v=29'
import orbit from './sounds/orbit.mjs?v=29'
import rotor from './sounds/rotor.mjs?v=29'

import steam from './sounds/steam.mjs?v=29'
import metro from './sounds/metro.mjs?v=29'
import pulsar from './sounds/pulsar.mjs?v=29'
import abyss from './sounds/abyss.mjs?v=29'
import dragon from './sounds/dragon.mjs?v=29'
import chopper from './sounds/chopper.mjs?v=29'
import reactor from './sounds/reactor.mjs?v=29'
import retro from './sounds/retro.mjs?v=29'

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
