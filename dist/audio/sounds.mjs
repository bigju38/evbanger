import classic from './sounds/classic.mjs?v=32'
import sport from './sounds/sport.mjs?v=32'
import thunder from './sounds/thunder.mjs?v=32'
import boost from './sounds/boost.mjs?v=32'
import aristo from './sounds/aristo.mjs?v=32'
import supra from './sounds/supra.mjs?v=32'
import steel from './sounds/steel.mjs?v=32'
import orbit from './sounds/orbit.mjs?v=32'
import rotor from './sounds/rotor.mjs?v=32'

import steam from './sounds/steam.mjs?v=32'
import metro from './sounds/metro.mjs?v=32'
import pulsar from './sounds/pulsar.mjs?v=32'
import abyss from './sounds/abyss.mjs?v=32'
import human from './sounds/human.mjs?v=32&voice=expressive'
import dragon from './sounds/dragon.mjs?v=32'
import chopper from './sounds/chopper.mjs?v=32'
import reactor from './sounds/reactor.mjs?v=32'
import retro from './sounds/retro.mjs?v=32'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [
  aristo, sport, classic, supra, boost, thunder, rotor, steel,
  chopper, steam, metro,
  reactor, orbit, pulsar, retro, abyss, dragon, human
]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  return box.cut > 0 && !soundById.get(id)?.create ? 0 : box.load
}
