import { combustion } from '../combustion.mjs?v=43'

const { sin } = Math
export default {
  id: 'v10', family: 'engine',
  create: rate => combustion(rate, {
    cylinders: 10, pipes: [167, 530, 1140, 265], stretch: 0.45,
    body: (a, low, odd) => 0.52 * low + 0.48 * sin(a / 2) + 0.55 * sin(a) + 0.21 * odd,
    edge: (a, bite, load) => (bite + 0.32 * sin(1.5 * a) + 0.21 * sin(2.5 * a)) * (0.22 + 0.96 * load)
  })
}
