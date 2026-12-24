import { combustion } from '../combustion.mjs?v=37'

const { sin } = Math
export default {
  id: 'v12', family: 'engine',
  create: rate => combustion(rate, {
    cylinders: 12, pipes: [134, 446, 910, 224], stretch: 0.25,
    body: (a, low, odd) => 0.58 * low + 0.48 * sin(a / 2) + 0.28 * sin(a) + 0.18 * odd + 0.14 * sin(a / 4),
    edge: (a, bite, load) => (0.7 * bite + 0.38 * sin(1.5 * a) + 0.2 * sin(0.75 * a)) * (0.14 + 0.8 * load)
  })
}
