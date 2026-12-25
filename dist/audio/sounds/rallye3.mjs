import { rallye } from '../rallye.mjs?v=44'

export default {
  id: 'rallye3', family: 'engine',
  gearbox: { idle: 1190, rpmPerKmh: [134, 91, 62, 43], shift: 6790, cut: 0.20 },
  create: rate => rallye(rate, {
    exhaust: [133, 303], intake: [498, 950, 1600], bite: 1.14, width: 1340, gain: 2.6, flutter: 240
  })
}
