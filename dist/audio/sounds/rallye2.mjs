import { rallye } from '../rallye.mjs?v=44'

export default {
  id: 'rallye2', family: 'engine',
  gearbox: { idle: 1020, rpmPerKmh: [144, 87, 59, 39], shift: 6330, cut: 0.26 },
  create: rate => rallye(rate, {
    exhaust: [112, 248], intake: [396, 750, 1260], bite: 0.68, width: 920, gain: 2, flutter: 120
  })
}
