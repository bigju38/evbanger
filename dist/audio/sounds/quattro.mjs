import { combustion } from '../combustion.mjs?v=43'

const { sin } = Math
export default {
  id: 'quattro', family: 'engine',
  create: rate => combustion(rate, {
    cylinders: 5, pipes: [110, 325, 710, 146], boost: 1,
    body: (a, low, odd) => 0.62 * low + 0.48 * odd + 0.55 * sin(a) + 0.25 * sin(2 * a / 5) + 0.23 * sin(3 * a / 5),
    edge: (a, bite, load) => bite * (0.22 + 0.91 * load)
  })
}
