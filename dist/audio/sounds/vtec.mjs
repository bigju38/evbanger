import { combustion } from '../combustion.mjs?v=39'

const { sin } = Math
export default {
  id: 'vtec', family: 'engine',
  create: rate => combustion(rate, {
    cylinders: 4, pipes: [106, 362, 1270, 182], stretch: 0.38,
    body: (a, low, odd) => 0.8 * low + 0.29 * odd + 0.64 * sin(a) + 0.22 * sin(a / 2),
    edge: (a, bite, load, rev) => {
      const lift = Math.min(1, Math.max(0, (rev - 5700) / 500)) * load
      return bite * (0.2 + 0.48 * load + 0.55 * lift) + lift * (0.58 * sin(3 * a) + 0.2 * sin(5 * a))
    }
  })
}
