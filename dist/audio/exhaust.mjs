const closed = { id: 'closed', opening: () => 0 }
const automatic = {
  id: 'auto',
  opening: (demand, resistance, rpm) => Math.min(1, 0.16 + 0.73 * demand + 0.16 * resistance + rpm / 35000)
}
const open = { id: 'open', opening: () => 1 }

export const exhaustModes = [closed, automatic, open]
export const defaultExhaust = automatic
export const exhaustById = new Map(exhaustModes.map(mode => [mode.id, mode]))
