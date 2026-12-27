import { useState } from 'react'
import NoticeDialog from './NoticeDialog'
import { getActivity, open } from '../../domain/activities'
import { minute } from '../../domain/dates'
import { remindersFor } from '../../domain/reminders'
import type { AgendaData } from '../../domain/model'
import type { Actions } from '../../app/useAgenda'
import Button from '../../shared/components/Button'
import Icon from '../../shared/components/Icon'

export default function Reminders({ data, now, actions, compact = false }: { data: AgendaData; now: number; actions: Actions; compact?: boolean }) {
  const [dialog,setDialog]=useState<true|AgendaData['independent'][number]>()
  const notices = remindersFor(data,now)
  const visible = compact ? notices.filter(n=>n.state==='Pendiente').filter((n,i)=>n.reminder.important || i<3) : notices
  async function handle(activityId: string|undefined, id: string, postpone: boolean) {
    await actions.update(current => {
      const a = activityId?getActivity(current,activityId):undefined
      const r = (a?.reminders??current.independent).find(r=>r.id===id)
      const pending=remindersFor(current,Date.now()).some(n=>n.reminder.id===id && n.state==='Pendiente')
      if (!pending || !r || (a && !open(a)) || r.confirmedAt !== null || (r.snoozedUntil !== null && r.snoozedUntil > Date.now())) {
        throw new Error('El recordatorio ya cambió.')
      }
      if (postpone) r.snoozedUntil = Date.now() + 10*minute
      else r.confirmedAt = Date.now()
      if(a)a.updatedAt = Date.now()
    },postpone ? 'Aviso pospuesto 10 minutos' : 'Aviso confirmado')
  }
  return <section className="space-y-3" aria-label="Recordatorios">
    <p className="text-sm text-muted">{data.preferences.reminders ? 'Los avisos se muestran con la agenda abierta.' : 'Los avisos internos están desactivados en Configuración.'}</p>
    {!compact && <Button onClick={()=>setDialog(true)}>Nuevo recordatorio</Button>}
    {dialog && <NoticeDialog data={data} actions={actions} item={dialog===true?undefined:dialog} close={()=>setDialog(undefined)}/>}
    {!visible.length && <p className="text-sm text-muted">{compact ? 'Sin avisos pendientes.' : 'Agrega un recordatorio al editar una actividad.'}</p>}
    {visible.map(({activity,title,reference,reminder,due,state})=><article key={reminder.id}
      className={`min-w-0 rounded-xl border p-3 ${reminder.important ? 'border-warning/40 bg-warning/8' : 'border-info/30 bg-info/8'}`}>
      <p className={`flex items-center gap-2 text-sm font-semibold ${reminder.important ? 'text-warning' : 'text-info'}`}>
        <Icon name={reminder.important?'warning':'info'} size={17} />{reminder.important?'Importante':'Informativo'} · {state}
      </p>
      <p className="mt-1 wrap-anywhere">{title}</p><p className="text-xs text-muted">{reference}</p>
      <p className="text-xs text-muted">{new Intl.DateTimeFormat('es-CO',{timeZone:data.preferences.zone,dateStyle:'medium',timeStyle:'short',hour12:data.preferences.clock==='12'}).format(due)}</p>
      {!activity && !compact && <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={()=>setDialog(data.independent.find(r=>r.id===reminder.id))}>Editar aviso</Button>
        <Button variant="danger" onClick={()=>{if(window.confirm('¿Eliminar este recordatorio independiente?'))void actions.update(d=>{d.independent=d.independent.filter(r=>r.id!==reminder.id)})}}>Eliminar aviso</Button></div>}
      {state==='Pendiente' && <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" disabled={actions.busy} onClick={()=>void handle(activity?.id,reminder.id,false)}>Confirmar</Button>
        <Button variant="secondary" disabled={actions.busy} onClick={()=>void handle(activity?.id,reminder.id,true)}>Posponer 10 min</Button>
      </div>}
    </article>)}
  </section>
}
