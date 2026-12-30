/** Tiny original ambient loop synthesized in-browser; no audio file or network request. */
export function startAmbientMusic() {
  const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextConstructor) return null
  const context = new AudioContextConstructor()
  const master = context.createGain()
  master.gain.value = 0.0001
  master.connect(context.destination)
  void context.resume()

  const chords = [
    [146.83, 220, 261.63],
    [130.81, 196, 246.94],
    [110, 164.81, 220],
    [123.47, 185, 246.94],
  ]
  let step = 0
  const playChord = () => {
    const now = context.currentTime
    for (const [index, frequency] of chords[step % chords.length].entries()) {
      const oscillator = context.createOscillator()
      const voice = context.createGain()
      oscillator.type = index === 0 ? "triangle" : "sine"
      oscillator.frequency.value = frequency
      voice.gain.setValueAtTime(0.0001, now)
      voice.gain.exponentialRampToValueAtTime(index === 0 ? 0.024 : 0.012, now + 0.45)
      voice.gain.exponentialRampToValueAtTime(0.0001, now + 2.7)
      oscillator.connect(voice)
      voice.connect(master)
      oscillator.start(now)
      oscillator.stop(now + 2.75)
    }
    step += 1
  }
  void master.gain.setTargetAtTime(0.22, context.currentTime, 0.8)
  playChord()
  const interval = window.setInterval(playChord, 2600)
  return () => {
    window.clearInterval(interval)
    void master.gain.setTargetAtTime(0.0001, context.currentTime, 0.08)
    window.setTimeout(() => { void context.close() }, 500)
  }
}
