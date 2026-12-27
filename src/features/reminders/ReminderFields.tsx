import ClockField from '../../shared/components/ClockField'
import { useState } from 'react'
import { offsets, type Draft, type Preferences } from '../../domain/model'
import { noticeTime } from '../../domain/noticeTime'
import { displayTime } from '../../domain/dates'
import Button from '../../shared/components/Button'

const control='min-h-11 min-w-0 rounded-lg border border-control bg-canvas px-2'
export default function ReminderFields({draft,prefs,change,original}:{draft:Draft;original?:Draft;prefs:Preferences;change:(list:Draft['reminders'])=>void}) {
  const [openedAt]=useState(Date.now)
  function patch(id:string, values:Partial<Draft['reminders'][number]>) {
    change(draft.reminders.map(r=>r.id===id?{...r,...values}:r))
  }
  return <fieldset className="space-y-3 border-t border-line pt-3"><legend>Recordatorios</legend>
    <p className="text-sm text-muted">Si no indicas una hora de inicio, el recordatorio se calculará desde las {displayTime(prefs.reminderTime,prefs.clock)} de la fecha planificada. Cada aviso conserva su hora de referencia.</p>
    {draft.reminders.map((r,i)=>{
      const planned=noticeTime(draft,r,prefs.zone)
      const saved=original?.reminders.find(v=>v.id===r.id)
      const snoozed=saved && original && saved.reference===r.reference && saved.offset===r.offset && noticeTime(original,saved,prefs.zone)===planned ? saved.snoozedUntil : null
      const due=snoozed??planned
      const base=r.reference==='deadline'?(draft.deadlineTime || r.referenceTime):(draft.startTime || r.referenceTime || '09:00')
      return <div key={r.id} className="space-y-2 rounded-lg border border-line p-3"><div className="flex flex-wrap gap-2">
        <label>Referencia <select aria-label={'Referencia '+(i+1)} className={control} value={r.reference??'start'} onChange={e=>patch(r.id,{reference:e.target.value as 'deadline'|'start',referenceTime:e.target.value==='start'?prefs.reminderTime:undefined})}>
          <option value="start">Inicio</option><option value="deadline">Fecha límite</option></select></label>
        {r.reference==='deadline' && !draft.deadlineTime && <label>Hora de referencia <ClockField label="Hora de referencia" clock={prefs.clock}  required className={control} value={r.referenceTime??''} change={value=>patch(r.id,{referenceTime:value||undefined})}/></label>}
        <select aria-label={'Anticipación '+(i+1)} className={control} value={r.offset} onChange={e=>patch(r.id,{offset:Number(e.target.value) as typeof r.offset})}>
          {offsets.map(o=><option key={o} value={o}>{o?o+' min antes':'En el momento'}</option>)}</select>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={r.important} onChange={e=>patch(r.id,{important:e.target.checked})}/> Importante</label>
        <Button variant="secondary" onClick={()=>change(draft.reminders.filter(v=>v.id!==r.id))}>Quitar aviso {i+1}</Button>
      </div><p className="text-sm text-muted">{due===null?(r.reference==='deadline'?'Indica fecha límite y hora de referencia.':'Indica la fecha planificada.') :
        'Base '+displayTime(base!,prefs.clock)+(snoozed?' · Pospuesto hasta ':' · ')+new Intl.DateTimeFormat('es-CO',{timeZone:prefs.zone,dateStyle:'medium',timeStyle:'short',hour12:prefs.clock==='12'}).format(due)+(due<openedAt?' · Ya pasó':'')}</p></div>
    })}
    <Button variant="secondary" onClick={()=>{
      const reference=!draft.plannedDate && draft.deadlineDate?'deadline':'start'
      const offset=offsets.find(o=>!draft.reminders.some(r=>(r.reference??'start')===reference && r.offset===o))??0
      change([...draft.reminders,{id:crypto.randomUUID(),reference,referenceTime:reference==='start'?prefs.reminderTime:undefined,offset,important:false,confirmedAt:null,snoozedUntil:null}])
    }}>Añadir recordatorio</Button>
  </fieldset>
}
