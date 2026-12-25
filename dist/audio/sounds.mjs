import aristo from './sounds/aristo.mjs?v=43'
import aristoST from './sounds/aristo-st.mjs?v=43'
import sport from './sounds/sport.mjs?v=43'
import classic from './sounds/classic.mjs?v=43'
import supra from './sounds/supra.mjs?v=43'
import nitrous from './sounds/nitrous.mjs?v=43'
import boost from './sounds/boost.mjs?v=43'
import boxer from './sounds/boxer.mjs?v=43'
import quattro from './sounds/quattro.mjs?v=43'
import v10 from './sounds/v10.mjs?v=43'
import mazda from './sounds/mazda.mjs?v=43'
import v12 from './sounds/v12.mjs?v=43'
import vtec from './sounds/vtec.mjs?v=43'
import orbit from './sounds/orbit.mjs?v=43'
import reactor from './sounds/reactor.mjs?v=43'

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
