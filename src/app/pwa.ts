import { useSyncExternalStore } from 'react'

type InstallPrompt = Event & {prompt:()=>Promise<unknown>}
const standalone = matchMedia('(display-mode: standalone)')
function inApp() {
  return standalone.matches || (navigator as Navigator & {standalone?:boolean}).standalone === true
}
let state = {
  standalone:inApp(), prompt:null as InstallPrompt|null, ready:false,
  waiting:false, activated:false, message:'', checking:false,
}
const listeners = new Set<()=>void>()
function patch(change:Partial<typeof state>){
  state={...state,...change}
  listeners.forEach(fn=>fn())
}
function subscribe(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
export function usePwa(){
  return useSyncExternalStore(subscribe,()=>state)
}

let registration:ServiceWorkerRegistration|undefined
const failed='No se pudo descargar la actualización. Conserva esta versión y reintenta con el servidor activo.'
function observe(reg:ServiceWorkerRegistration){
  const watch=(worker:ServiceWorker|null)=>{
    if(!worker)return
    worker.addEventListener('statechange',()=>{
      if(worker.state==='installed' && navigator.serviceWorker.controller)patch({waiting:true,message:''})
      if(worker.state==='redundant' && !reg.waiting)patch({message:failed})
    })
  }
  watch(reg.installing)
  reg.addEventListener('updatefound',()=>watch(reg.installing))
  patch({waiting:Boolean(reg.waiting),ready:Boolean(navigator.serviceWorker.controller)})
}

export async function startPwa(){
  if(!import.meta.env.PROD)return
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    patch({prompt:event as InstallPrompt})
  })
  window.addEventListener('appinstalled',()=>patch({prompt:null,message:'Instalación solicitada. Abre Agenda Eduardo desde el menú de aplicaciones.'}))
  standalone.addEventListener('change',()=>patch({standalone:inApp()}))
  if(!('serviceWorker' in navigator) || !isSecureContext){
    patch({message:'Se necesita un navegador compatible y un origen seguro.'})
    return
  }
  let controlled=Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!navigator.serviceWorker.controller)return
    patch({ready:true,activated:controlled,waiting:false,message:''})
    controlled=true
  })
  navigator.serviceWorker.addEventListener('message',event=>{
    if(event.data==='agenda-other-windows')patch({message:'Guarda los cambios y cierra las demás ventanas de esta agenda antes de actualizar.'})
  })
  try{
    registration=await navigator.serviceWorker.getRegistration('/')
    if(!registration || registration.active?.scriptURL!==location.origin+'/sw.js'){
      registration=await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'})
    }
    observe(registration)
    window.addEventListener('online',()=>void checkUpdate())
    if(controlled && !registration.waiting && navigator.onLine)void checkUpdate(true)
  }catch{
    patch({ready:controlled,message:controlled?failed:'No se pudo preparar el uso sin conexión. Recarga con el servidor activo.'})
  }
}

export async function install(){
  const offer=state.prompt
  patch({prompt:null})
  try{await offer?.prompt()}catch{patch({message:'Usa el menú de instalación del navegador.'})}
}

export async function checkUpdate(quiet=false){
  if(!registration){patch({message:failed});return}
  if(state.checking || state.waiting || state.activated)return
  patch({checking:true,message:''})
  try{
    await registration.update()
    patch({message:registration.installing?'Descargando actualización…':registration.waiting || quiet?'':'Comprobación completada.'})
  }catch{if(!quiet)patch({message:failed})}
  finally{patch({checking:false})}
}

export function activate(){
  if(document.querySelector('dialog[open]'))return
  if(state.activated){
    if(window.confirm('¿Guardaste tus cambios? Se recargará esta ventana para abrir la nueva versión.'))location.reload()
  }else registration?.waiting?.postMessage('activate-agenda')
}
