import { EngineSynth } from './synth.mjs?v=32&voice=expressive'

export async function connect(ctx) {
  if (ctx.audioWorklet) {
    try {
      await ctx.audioWorklet.addModule(new URL('./worklet.mjs?v=32&voice=expressive', import.meta.url))
      const node = new AudioWorkletNode(ctx, 'evbanger-engine', { numberOfInputs: 0 })
      node.connect(ctx.destination)
      return control => node.port.postMessage(control)
    } catch (error) {
      if (!ctx.createScriptProcessor || ctx.state === 'closed') throw error
    }
  }
  const synth = new EngineSynth(ctx.sampleRate)
  const node = ctx.createScriptProcessor(1024, 0, 1)
  node.onaudioprocess = event => synth.render(event.outputBuffer.getChannelData(0))
  node.connect(ctx.destination)
  return control => { synth.control = control }
}
