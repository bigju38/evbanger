import classic from './sounds/classic.mjs?v=27'
import sport from './sounds/sport.mjs?v=27'
import thunder from './sounds/thunder.mjs?v=27'
import boost from './sounds/boost.mjs?v=27'
import aristo from './sounds/aristo.mjs?v=27'
import supra from './sounds/supra.mjs?v=27'
import steel from './sounds/steel.mjs?v=27'
import orbit from './sounds/orbit.mjs?v=27'
import rotor from './sounds/rotor.mjs?v=27'

import steam from './sounds/steam.mjs?v=27'
import metro from './sounds/metro.mjs?v=27'
import pulsar from './sounds/pulsar.mjs?v=27'
import abyss from './sounds/abyss.mjs?v=27'
import dragon from './sounds/dragon.mjs?v=27'
import chopper from './sounds/chopper.mjs?v=27'
import reactor from './sounds/reactor.mjs?v=27'
import retro from './sounds/retro.mjs?v=27'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [classic, sport, thunder, boost, aristo, supra, steel, orbit, rotor, steam, metro, pulsar, abyss,
  dragon, chopper, reactor, retro]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  return box.cut > 0 && !soundById.get(id)?.create ? 0 : box.load
}
