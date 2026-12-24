import ClockField from '../../shared/components/ClockField'
import { useState, type FormEvent } from 'react'
import { getActivity, timeFor } from '../../domain/activities'
import { addDays, atTime, displayDate, duration, localDate, localTime } from '../../domain/dates'
import { changeRecord, manualMs, type ManualRecord, type TimeRecord } from '../../domain/timeRecords'
import type { Activity, AgendaData } from '../../domain/model'
import type { Actions } from '../../app/useAgenda'
import Button from '../../shared/components/Button'
import Modal from '../../shared/components/Modal'

export default function TimeDialog({ item, data, now, today, actions, close }: {
  item:Activity;data:AgendaData;now:number;today:string;actions:Actions;close:()=>void
}) {
  const [day,setDay]=useState(today),[hour,setHour]=useState('')
  const [hours,setHours]=useState(''),[minutes,setMinutes]=useState(''),[seconds,setSeconds]=useState('')
  const [editing,setEditing]=useState<ManualRecord>(),[error,setError]=useState('')
  const zone=data.preferences.zone
  const total=Number(hours)*3600+Number(minutes)*60+Number(seconds)
  const start=hour && day?atTime(day,hour,zone):undefined
  const format=(instant:number)=>new Intl.DateTimeFormat('es-CO',{dateStyle:'short',timeStyle:'medium',timeZone:zone,hour12:data.preferences.clock==='12'}).format(instant)
  function distribution(begin:number,ms:number) {
    const first = localDate(begin,zone)
    const end = begin+ms
    const parts = []
    let cursor = begin
    while(cursor<end) {
      const date = localDate(cursor,zone)
      const stop = Math.min(end,atTime(addDays(date,1),'00:00',zone))
      parts.push(displayDate(date,{day:'numeric',month:'short'})+' · '+(stop-cursor)/1000+' s')
      cursor = stop
    }
    return first!==localDate(end-1,zone) && <span className="block text-accent">{parts.join(' / ')}</span>
  }
  function clear(){setEditing(undefined);setHour('');setHours('');setMinutes('');setSeconds('');setError('')}
  function edit(t:ManualRecord){
    const count=manualMs(t)/1000
    setEditing(t);setDay(t.start===undefined?t.day:localDate(t.start,zone));setHour(t.start===undefined?'':localTime(t.start,zone))
    setHours(String(Math.floor(count/3600)));setMinutes(String(Math.floor(count/60)%60));setSeconds(String(count%60));setError('')
  }
  async function save(e:FormEvent){
    e.preventDefault()
    if(!day || !Number.isInteger(total) || total<1 || total>86400){setError('Indica una fecha y una duración de 1 segundo a 24 horas.');return}
    const next:ManualRecord={kind:'manual',id:editing?.id??crypto.randomUUID(),day,seconds:total,start}
    if(await actions.update(d=>changeRecord(getActivity(d,item.id),editing,next,Date.now()),'Tiempo registrado'))clear()
  }
  async function remove(t:TimeRecord){
    if(!window.confirm('¿Eliminar este registro de tiempo finalizado? Se recalcularán los totales.'))return
    if(await actions.update(d=>changeRecord(getActivity(d,item.id),t,null,Date.now()),'Registro eliminado') && editing?.id===t.id)clear()
  }
  return <Modal title="Registros de tiempo" close={close}>
    <p className="font-semibold wrap-anywhere">{item.title}</p><p>Tiempo acumulado {duration(timeFor(data,item,now))}</p>
    {data.timer?.activityId===item.id && <p className="text-accent">Cronómetro activo · finalízalo para gestionar su registro.</p>}
    <ul className="my-4 divide-y divide-line">{item.time.map(t=><li key={t.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
      <span className="flex-1">{t.kind==='timer'?'Cronómetro · '+format(t.start)+' – '+format(t.end)+' · '+duration(t.end-t.start):
        'Manual · '+(t.start===undefined?displayDate(t.day):format(t.start)+' – '+format(t.start+manualMs(t)))+' · '+
        (manualMs(t)%60000===0?manualMs(t)/60000+' min':duration(manualMs(t)))}{t.kind==='manual' && t.start!==undefined && distribution(t.start,manualMs(t))}</span>
      {t.kind==='manual' && <Button variant="secondary" onClick={()=>edit(t)}>Corregir</Button>}
      <Button variant="danger" disabled={actions.busy} onClick={()=>void remove(t)}>Eliminar registro</Button>
    </li>)}</ul>
    <form className="space-y-3" onSubmit={save}><h3>{editing?'Corregir registro manual':'Registrar tiempo manualmente'}</h3>
      <label>Fecha del registro<input className="field" required type="date" value={day} onChange={e=>setDay(e.target.value)}/></label>
      <label>Inicio del trabajo (opcional)<ClockField label="Inicio del trabajo (opcional)" clock={data.preferences.clock} className="field"  value={hour} change={value=>setHour(value)}/></label>
      <div className="grid grid-cols-3 gap-2">
        <label>Horas<input className="field" type="number" min="0" max="24" value={hours} onChange={e=>setHours(e.target.value)}/></label>
        <label>Minutos<input className="field" type="number" min="0" max="1440" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>
        <label>Segundos<input className="field" type="number" min="0" max="86400" value={seconds} onChange={e=>setSeconds(e.target.value)}/></label>
      </div>
      {total>0 && total<=86400 && <p>Duración · {duration(total*1000)}</p>}
      {start!==undefined&&total>0&&total<=86400&&<p>Fin del trabajo · {format(start+total*1000)}{distribution(start,total*1000)}</p>}
      {(error||actions.error)&&<p role="alert" className="text-danger">{error||actions.error}</p>}
      <Button type="submit" disabled={actions.busy}>Guardar tiempo</Button>
      {editing&&<Button variant="secondary" onClick={clear}>Cancelar corrección</Button>}
    </form></Modal>
}
