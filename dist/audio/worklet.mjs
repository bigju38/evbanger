import { EngineSynth } from './synth.mjs?v=33'

registerProcessor('evbanger-engine', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.synth = new EngineSynth(sampleRate)
    this.port.onmessage = event => { this.synth.control = event.data }
  }

  process(inputs, outputs) {
    this.synth.render(outputs[0][0])
    return true
  }
})
