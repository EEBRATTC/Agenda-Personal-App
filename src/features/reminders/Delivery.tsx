import { useEffect, useState } from 'react'
import type { Agenda } from '../../app/useAgenda'
import { remindersFor } from '../../domain/reminders'
import type { AgendaData } from '../../domain/model'
import { enableAudio, permission, deliverTone, stopSound, soundTest } from './notificationChannels'
import Button from '../../shared/components/Button'

export function Delivery({data,now,claim,reviewing}:{reviewing:boolean;data:AgendaData;now:number;claim:Agenda['claimNotices']}) {
  const [delivered,setDelivered]=useState<string[]>([])
  const [issue,setIssue]=useState('')
  const pending=remindersFor(data,now).filter(n=>n.state==='Pendiente')
  const key=pending.map(n=>n.reminder.id+'/'+n.due).join('|')
  const {sound,browserNotices}=data.preferences
  useEffect(()=>{
    if(!sound){stopSound();return}
    const unlock=()=>{void enableAudio().catch(()=>{})}
    window.addEventListener('pointerdown',unlock,{once:true})
    window.addEventListener('keydown',unlock,{once:true})
    return ()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock)}
  },[sound])
  useEffect(()=>{
    if(!key)return
    // La transacción confirma la reclamación antes de emitir efectos externos.
    void claim(Date.now()).then(entries=>{
      if(!entries.length)return
      setDelivered(entries.map(n=>n.reminder.id+'/'+n.due))
      const issues:string[]=[]
      if(sound) {
        void deliverTone(data.preferences,entries.some(n=>n.reminder.important)).then(ok=>{
          if(!ok)setIssue('Activa el audio en esta pestaña desde Configuración.')
        }).catch(()=>setIssue('No se pudo emitir el sonido en esta pestaña.'))
      }
      if(browserNotices && permission()==='granted'){
        try{
          for(const n of entries)new Notification(n.reminder.important?'Agenda Eduardo · Importante':'Agenda Eduardo · Recordatorio',
            {body:n.title,tag:n.reminder.id,silent:true})
        }catch{issues.push('Este navegador no pudo mostrar el aviso del sistema.')}
      }
      setIssue(issues.join(' '))
    }).catch(()=>setIssue('No se pudo coordinar el aviso entre pestañas. Consulta Recordatorios.'))
  },[key,sound,browserNotices,claim,data.preferences])
  const visible=pending.filter(n=>delivered.includes(n.reminder.id+'/'+n.due))
  if(reviewing || !data.preferences.reminders)return null
  if(!visible.length)return issue && !delivered.length?<p role="status">{issue}</p>:null
  return <aside className="delivery-banner" aria-label="Avisos recién vencidos" role="status">
    <strong>{visible.some(n=>n.reminder.important)?'Aviso importante':'Aviso informativo'}</strong>
    {visible.map(n=><p key={n.reminder.id}>{n.title} · {n.reminder.important?'Importante':'Informativo'}</p>)}
    {issue && <p>{issue}</p>}
    <a className="text-accent underline" href="#avisos" onClick={()=>setDelivered([])}>Revisar recordatorios</a>
    <Button variant="secondary" onClick={()=>setDelivered([])}>Ocultar aviso</Button>
  </aside>
}

export function ChannelSettings({data,agenda}:{data:AgendaData;agenda:Agenda}){
  const [volume,setVolume]=useState<number>()
  function commitVolume(){
    if(volume===undefined)return
    void agenda.update(d=>{d.preferences.volume=volume}).then(()=>setVolume(undefined))
  }
  const [state,setState]=useState(permission),[message,setMessage]=useState('')
  useEffect(()=>{
    const refresh=()=>setState(permission())
    window.addEventListener('focus',refresh)
    return ()=>window.removeEventListener('focus',refresh)
  },[])
  async function audioTest(){
    if((volume??data.preferences.volume)===0){setMessage('Volumen en silencio.');return}
    try{await soundTest({...data.preferences,volume:volume??data.preferences.volume});setMessage('Tono de prueba emitido en esta pestaña.')}
    catch{setMessage('El navegador no permitió reproducir el sonido.')}
  }
  async function toggleBrowser(){
    try{
      const current=permission()
      if(data.preferences.browserNotices){await agenda.update(d=>{d.preferences.browserNotices=false});return}
      const result=current==='default'?await Notification.requestPermission():current
      setState(result)
      if(result==='granted')await agenda.update(d=>{d.preferences.browserNotices=true})
    }catch{setMessage('No se pudo solicitar permiso en este navegador.')}
  }
  return <section className="space-y-3 rounded-xl border border-line bg-panel p-4"><h2 className="font-semibold">Señales de recordatorios</h2>
    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={data.preferences.sound} onChange={e=>{
      const enabled=e.target.checked
      if(enabled)void audioTest()
      void agenda.update(d=>{d.preferences.sound=enabled})
    }}/>Sonido al vencer</label>
    <label className="block">Sonido del aviso<select className="field" value={data.preferences.sound?data.preferences.tone??'standard':'silent'}
      onChange={e=>{
        const value=e.target.value
        stopSound()
        if(value!=='silent') void enableAudio().catch(()=>setMessage('Prueba el sonido para habilitarlo.'))
        void agenda.update(d=>{
          d.preferences.sound=value!=='silent'
          if(value!=='silent')d.preferences.tone=value as typeof d.preferences.tone
        })
      }}>
      <option value="silent">Silencio</option><option value="soft">Suave</option><option value="standard">Estándar</option>
      <option value="strong">Destacado</option><option value="alarm">Alarma · 4 segundos</option>
    </select></label>
    <label className="block">Volumen · {volume??data.preferences.volume??75} %
      <input className="block w-full accent-teal-400" type="range" min="0" max="100" value={volume??data.preferences.volume??75}
        onChange={e=>setVolume(Number(e.target.value))} onPointerUp={commitVolume} onKeyUp={commitVolume} onBlur={commitVolume}/>
    </label>
    <Button disabled={!data.preferences.sound} variant="secondary" onClick={()=>void audioTest()}>Probar sonido</Button>
    <p className="text-sm">Permiso del navegador · {{granted:'concedido',denied:'denegado',default:'sin decidir',unavailable:'no disponible'}[state]}</p>
    <Button variant="secondary" disabled={!data.preferences.browserNotices&&(state==='denied'||state==='unavailable')} onClick={()=>void toggleBrowser()}>
      {data.preferences.browserNotices?'Desactivar notificaciones del navegador':'Activar notificaciones del navegador'}</Button>
    <p className="text-sm text-muted">Mantén la agenda abierta. El navegador puede requerir probar el sonido al abrir otra pestaña. Si denegaste el permiso, puedes revisarlo en los ajustes del sitio.</p>
    {message&&<p role="status">{message}</p>}
  </section>
}
