import aristo from './sounds/aristo.mjs?v=35'
import aristoST from './sounds/aristo-st.mjs?v=35'
import sport from './sounds/sport.mjs?v=35'
import classic from './sounds/classic.mjs?v=35'
import supra from './sounds/supra.mjs?v=35'
import nitrous from './sounds/nitrous.mjs?v=35'
import boost from './sounds/boost.mjs?v=35'
import boxer from './sounds/boxer.mjs?v=35'
import quattro from './sounds/quattro.mjs?v=35'
import v10 from './sounds/v10.mjs?v=35'
import mazda from './sounds/mazda.mjs?v=35'
import v12 from './sounds/v12.mjs?v=35'
import vtec from './sounds/vtec.mjs?v=35'
import orbit from './sounds/orbit.mjs?v=35'
import reactor from './sounds/reactor.mjs?v=35'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [
  aristo, aristoST, sport, classic, supra, nitrous, boost,
  boxer, quattro, v10, mazda, v12, vtec, orbit, reactor
]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  return box.cut > 0 && soundById.get(id)?.family !== 'ambient' ? 0 : box.load
}
