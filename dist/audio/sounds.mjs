import aristo from './sounds/aristo.mjs?v=40'
import aristoST from './sounds/aristo-st.mjs?v=40'
import sport from './sounds/sport.mjs?v=40'
import classic from './sounds/classic.mjs?v=40'
import supra from './sounds/supra.mjs?v=40'
import nitrous from './sounds/nitrous.mjs?v=40'
import boost from './sounds/boost.mjs?v=40'
import boxer from './sounds/boxer.mjs?v=40'
import quattro from './sounds/quattro.mjs?v=40'
import v10 from './sounds/v10.mjs?v=40'
import mazda from './sounds/mazda.mjs?v=40'
import v12 from './sounds/v12.mjs?v=40'
import vtec from './sounds/vtec.mjs?v=40'
import orbit from './sounds/orbit.mjs?v=40'
import reactor from './sounds/reactor.mjs?v=40'

// The menu and audio thread resolve the same stable IDs, in display order.
export const sounds = [
  aristo, aristoST, sport, classic, supra, nitrous, boost,
  boxer, quattro, v10, mazda, v12, vtec, orbit, reactor
]
export const defaultSound = aristo
export const soundById = new Map(sounds.map(sound => [sound.id, sound]))

export function soundLoad(id, box) {
  if (soundById.get(id)?.family === 'ambient') return box.load
  return Math.max(box.blip ?? 0, box.cut > 0 ? 0 : box.load)
}
