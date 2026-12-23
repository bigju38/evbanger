import data from './vocal-data.mjs?v=32&voice=expressive'

const sourceRate = 12000
// AudioWorkletGlobalScope has no atob. Decode once, outside the render loop.
function decode(encoded) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const text = encoded.replace(/\s/g, '')
  const pcm = new Int8Array(text.length * 3 / 4)
  let bits = 0, count = 0, index = 0
  for (const char of text) {
    bits = (bits << 6) | alphabet.indexOf(char)
    count += 6
    if (count >= 8) {
      count -= 8
      pcm[index++] = bits >> count
    }
  }
  return pcm
}

const pcm = decode(data)
const shifts = [3.83, 5.9, 8]
const inhalations = [0.27, 0.37, 0.39]
// Source offsets in seconds, indexed by the gear reached during braking.
const releases = [0, 17.08, 16.22, 15.43, 14.6, 13.67, 11]

function read(position) {
  const i = Math.floor(position)
  return (pcm[i] + (pcm[i + 1] - pcm[i]) * (position - i)) / 37
}

// Align overlapping vowels by waveform similarity to avoid clicks and phase cancellation.
function match(current, target) {
  let best = Infinity, start = target
  for (let offset = -90; offset <= 90; offset += 2) {
    let error = 0
    for (let i = 0; i < 144; i += 6) {
      const diff = pcm[current + i] - pcm[target + offset + i]
      error += diff * diff
    }
    if (error < best) {
      best = error
      start = target + offset
    }
  }
  return start
}

export default {
  id: 'human', family: 'vocal',
  create(rate) {
    const step = sourceRate / rate
    let pos = 0, old = 0, blend = 1, remaining = 0, elapsed = 0
    let release = 0, releaseAge = Infinity
    let lastGear = 0, shift = -1, sinceShift = Infinity
    return (speed, load, brake, air, rpm, gear) => {
      if (lastGear && gear > lastGear && load > 0.15 && sinceShift > 0.65) {
        shift = (shift + 1) % shifts.length
        sinceShift = 0
      }
      if (gear && gear < lastGear) {
        release = releases[gear]
        releaseAge = 0
      }
      lastGear = gear
      const rev = Math.max(0, Math.min(1, (rpm - 780) / 5400))
      const pitch = 0.94 + 0.16 * rev + 0.04 * brake
      // Scan the rising vowel with RPM. Let the lips move even at steady speed.
      if (remaining <= 0) {
        const drift = Math.sin(elapsed * 4.1) * 0.075
        let vowel = 0.37 + 3.19 * rev + drift
        if (rev < 0.13) vowel = 18.65 + rev * 3 + drift * 3
        else if (brake > 0.1) vowel = 17.99 - Math.min(6.9, speed / 4.25) + drift
        else if (load < 0.08 && speed > 1) vowel = 10.85 - rev * 2.1 + drift
        const target = Math.round(vowel * sourceRate)
        old = pos
        if (Math.abs(pos - target) > 720) pos = match(Math.round(pos), target)
        blend = 0
        remaining = 480
      }
      let voice = read(old) * (1 - blend) + read(pos) * blend
      pos += step * pitch
      old += step * pitch
      blend = Math.min(1, blend + step / 144)
      remaining -= step
      // Keep the initial lip roll and each breath at natural speed.
      if (elapsed < 0.68) {
        const mix = Math.min(1, (0.68 - elapsed) / 0.09)
        voice += mix * (read(elapsed * sourceRate) - voice)
      }
      if (sinceShift < 0.76) {
        const mix = Math.min(1, sinceShift / 0.016, (0.76 - sinceShift) / 0.12)
        const inhale = Math.min(1, Math.max(0, (inhalations[shift] - sinceShift) / 0.05))
        voice += mix * (read((shifts[shift] + sinceShift) * sourceRate) * (1 - 0.58 * inhale) - voice)
      }
      if (releaseAge < 0.68) {
        const mix = Math.min(1, releaseAge / 0.04, (0.68 - releaseAge) / 0.1, brake * 2)
        voice += mix * (read((release + releaseAge) * sourceRate) - voice)
      }
      releaseAge += 1 / rate
      elapsed += 1 / rate
      sinceShift += 1 / rate
      return voice * (0.25 + 0.64 * load + 0.16 * brake)
    }
  }
}
