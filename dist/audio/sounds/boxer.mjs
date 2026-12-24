import { combustion } from '../combustion.mjs?v=39'

const { sin } = Math
export default {
  id: 'boxer', family: 'engine',
  create: rate => combustion(rate, {
    cylinders: 4, pipes: [79, 215, 450, 146], unequal: true, boost: 0.48,
    body: (a, low, odd) => 0.94 * low + 0.48 * odd + 0.32 * sin(a) + 0.38 * sin(a / 2) + 0.16 * sin(3 * a / 4),
    edge: (a, bite, load) => bite * (0.22 + 0.6 * load)
  })
}
