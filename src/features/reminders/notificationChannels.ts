import type { Preferences } from '../../domain/model'
let audio: AudioContext | undefined

export function permission() {
  return window.isSecureContext && 'Notification' in window ? Notification.permission : 'unavailable'
}
export async function enableAudio() {
  audio??=new AudioContext()
  await audio.resume()
  if(audio.state!=='running')throw new Error('El navegador no habilitó el audio.')
}
let playing:OscillatorNode[]=[]
export function stopSound() {
  for(const oscillator of playing) oscillator.stop()
  playing=[]
}

export async function soundTest(prefs:Preferences) {
  await enableAudio()
  playTone(prefs)
}

export async function deliverTone(prefs:Preferences, important:boolean) {
  if(!navigator.locks) return playTone(prefs,important)
  return navigator.locks.request('agenda-eduardo-audio',{ifAvailable:true},async lock=>{
    // Otra alarma en curso ya llama la atención sobre los avisos pendientes.
    if(!lock)return true
    if(!playTone(prefs,important))return false
    const last=playing.at(-1)
    if(last)await new Promise<void>(resolve=>last.addEventListener('ended',()=>resolve(),{once:true}))
    return true
  })
}

function playTone(prefs:Preferences,important=false) {
  if(audio?.state!=='running')return false
  stopSound()
  const sequences = {
    soft:[392,494],
    standard:[important?780:520],
    strong:[660,880,1100,880],
    alarm:[740,988,740,988,740,988,740,988,740,988,740,988],
  }
  const tone=prefs.tone??'standard'
  const peak={soft:0.05,standard:0.12,strong:0.22,alarm:0.24}[tone]*(prefs.volume??75)/75
  if(!peak) return true
  const start=audio.currentTime
  for(const [i,frequency] of sequences[tone].entries()) {
    const oscillator=audio.createOscillator()
    const gain=audio.createGain()
    const when=start+i*0.36
    oscillator.frequency.value=frequency
    gain.gain.setValueAtTime(0.0001,when)
    gain.gain.exponentialRampToValueAtTime(peak,when+0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001,when+0.32)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(when)
    oscillator.stop(when+0.33)
    playing.push(oscillator)
  }
  return true
}
