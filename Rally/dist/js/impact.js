// Short filtered noise transients, no pitched melody or external samples.
let context, noise
export function unlock() {
  try {
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' })
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.12), context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (context.state === 'suspended') context.resume().catch(() => {})
  } catch {}
}
export function impact(id) {
  if (context?.state !== 'running' || !noise) return
  const source = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    volume = context.createGain()
  source.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.value =
    { box: 320, juice: 3600, rush: 2250, dash: 1350, tennis: 690, glow: 1020 }[id] ?? 800
  const t = context.currentTime
  volume.gain.setValueAtTime(0.001, t)
  volume.gain.exponentialRampToValueAtTime(0.32, t + 0.003)
  volume.gain.exponentialRampToValueAtTime(0.001, t + 0.11)
  source.connect(filter).connect(volume).connect(context.destination)
  source.start()
}
