import ClockField from '../../shared/components/ClockField'
import { useState } from 'react'
import { emptyDraft, independentSchema, toDraft, type AgendaData, type Activity } from '../../domain/model'
import { open, saveActivity } from '../../domain/activities'
import { localDate } from '../../domain/dates'
import type { Actions } from '../../app/useAgenda'
import Modal from '../../shared/components/Modal'
import Button from '../../shared/components/Button'
import ReminderFields from './ReminderFields'

type Single=AgendaData['independent'][number]
export default function NoticeDialog({data,actions,close,item}:{data:AgendaData;actions:Actions;close:()=>void;item?:Single}) {
  const [kind,setKind]=useState(item?'independent':'linked')
  const [activity,setActivity]=useState<Activity>()
  const [draft,setDraft]=useState(emptyDraft)
  const [single,setSingle]=useState<Single>(()=>item??{id:crypto.randomUUID(),message:'',date:localDate(Date.now(),data.preferences.zone),hour:'09:00',important:false,snoozedUntil:null,confirmedAt:null})
  const [error,setError]=useState('')
  async function save(){
    const ok=await actions.update(d=>{
      if(kind==='linked'){
        if(!activity || !open(activity) || !draft.reminders.length)throw new Error('Selecciona una actividad y añade un aviso.')
        saveActivity(d,draft,Date.now(),activity.id,activity)
      }else{
        const parsed=independentSchema.safeParse(single)
        if(!parsed.success)throw new Error('Revisa mensaje, fecha y hora.')
        const index=d.independent.findIndex(r=>r.id===single.id)
        if(item && JSON.stringify(item)!==JSON.stringify(d.independent[index]))throw new Error('El aviso cambió en otra pestaña.')
        const next=parsed.data
        if(item && (item.date!==next.date || item.hour!==next.hour)){next.confirmedAt=null;next.snoozedUntil=null}
        if(index<0)d.independent.push(next)
        else d.independent[index]=next
      }
    },'Recordatorio guardado')
    if(ok)close();else setError('Revisa el aviso.')
  }
  return <Modal title={item?'Editar recordatorio':'Nuevo recordatorio'} close={close}><form className="space-y-3" onSubmit={e=>{e.preventDefault();void save()}}>
    {!item && <label>Tipo de recordatorio<select className="field" value={kind} onChange={e=>setKind(e.target.value)}><option value="linked">Vinculado a una actividad</option><option value="independent">Independiente</option></select></label>}
    {kind==='linked'?<><label>Actividad<select className="field" required value={activity?.id??''} onChange={e=>{
      const a=data.activities.find(v=>v.id===e.target.value);setActivity(a);if(a)setDraft(toDraft(a))
    }}><option value="">Selecciona una actividad</option>{data.activities.filter(open).map(a=><option key={a.id} value={a.id}>{a.title} · {a.plannedDate??'Sin fecha'}</option>)}</select></label>
      {activity && <ReminderFields original={activity} draft={draft} prefs={data.preferences} change={reminders=>setDraft({...draft,reminders})}/>}</>:
      <><label>Mensaje<input className="field" required maxLength={120} value={single.message} onChange={e=>setSingle({...single,message:e.target.value})}/></label>
      <label>Fecha del aviso<input className="field" required type="date" value={single.date} onChange={e=>setSingle({...single,date:e.target.value})}/></label>
      <label>Hora del aviso<ClockField label="Hora del aviso" clock={data.preferences.clock} className="field" required  value={single.hour} change={value=>setSingle({...single,hour:value})}/></label>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={single.important} onChange={e=>setSingle({...single,important:e.target.checked})}/>Importante</label></>}
    {(error||actions.error)&&<p role="alert" className="text-danger">{actions.error||error}</p>}
    <Button type="submit" disabled={actions.busy}>Guardar recordatorio</Button></form></Modal>
}
