import { useState } from 'react'
import type { Actions } from '../../app/useAgenda'
import { applyBatch, type BulkAction } from '../../domain/batch'
import { priorityLabels,statusLabels,typeLabels,type Activity,type AgendaData } from '../../domain/model'
import { displayDate,displayTime,duration } from '../../domain/dates'
import { manualMs } from '../../domain/timeRecords'
import { timeFor } from '../../domain/activities'
import Button from '../../shared/components/Button'

const labels = {trash:'Enviar a papelera',restore:'Restaurar',purge:'Eliminar definitivamente'}

export function Bulk({items,actions,bin=false}:{items:Activity[];actions:Actions;bin?:boolean}) {
  const [selection,setSelection]=useState<Activity[]>()
  if (!items.length) return null
  if (!selection) return <Button variant="secondary" onClick={()=>setSelection([])}>Seleccionar varias</Button>
  const chosen=selection
  const ids=chosen.map(item=>item.id)
  const changed=chosen.some(snapshot=>!items.some(item=>item.id===snapshot.id && JSON.stringify(item)===JSON.stringify(snapshot)))
  async function apply(action:BulkAction) {
    const warning=action==='purge'?' Esta operación es irreversible.':''
    if(!window.confirm('¿'+labels[action]+' '+chosen.length+' actividades?'+warning)) return
    const ok=await actions.update(data=>applyBatch(data,chosen,action,Date.now()),'Operación completada')
    if(ok)setSelection(undefined)
  }
  const options:BulkAction[]=bin?['restore','purge']:['trash']
  return <section className="space-y-2 rounded-xl border border-accent bg-panel p-3" aria-label="Selección múltiple">
    {changed && <p role="alert">La selección cambió. Deselecciona y revisa las actividades antes de continuar.</p>}
    <strong aria-live="polite">{chosen.length} seleccionadas de {items.length}</strong>
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={()=>setSelection(items)}>Seleccionar todas las visibles</Button>
      <Button variant="secondary" onClick={()=>setSelection([])}>Deseleccionar todas</Button>
      <Button variant="secondary" onClick={()=>setSelection(undefined)}>Cancelar selección</Button>
    </div>
    <div className="max-h-72 overflow-auto">{items.map(a=><label key={a.id} className="flex min-h-11 items-center gap-2 wrap-anywhere">
      <input type="checkbox" checked={ids.includes(a.id)} onChange={e=>setSelection(e.target.checked?[...chosen,a]:chosen.filter(item=>item.id!==a.id))}/>
      {a.title} · {a.plannedDate || 'Sin fecha'} · {typeLabels[a.type]} · {statusLabels[a.status]}
    </label>)}</div>
    <div className="flex flex-wrap gap-2">{options.map(action=><Button key={action} disabled={changed || !chosen.length || actions.busy}
      variant={action==='restore'?'secondary':'danger'} onClick={()=>void apply(action)}>{labels[action]} ({chosen.length})</Button>)}</div>
  </section>
}

export function TrashDetail({item,data}:{item:Activity;data:AgendaData}) {
  const {clock,zone}=data.preferences
  const time=(value:string|null)=>value && displayTime(value,clock)
  const stamp=(instant:number)=>new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:zone,hour12:clock==='12'}).format(instant)
  return <div className="space-y-1 text-sm text-muted wrap-anywhere">
    <p>{typeLabels[item.type]} · {statusLabels[item.status]} · {priorityLabels[item.priority]} · {data.categories.find(c=>c.id===item.categoryId)?.name??'Sin categoría'}</p>
    {item.description && <p className="line-clamp-2">{item.description}</p>}
    <p>Eliminada · {stamp(item.deletedAt!)}</p>
    <details><summary className="cursor-pointer py-2 text-accent">Ver detalle</summary>
      <p className="whitespace-pre-wrap">{item.description}</p>
      <p>Plan · {item.plannedDate?displayDate(item.plannedDate):'Sin fecha'} {item.allDay?'Todo el día':time(item.startTime)}</p>
      {item.endTime && <p>Fin · {displayDate((item.endDate??item.plannedDate)!)} {time(item.endTime)}</p>}
      {item.deadlineDate && <p>Límite · {displayDate(item.deadlineDate)} {time(item.deadlineTime)}</p>}
      {item.completedAt && <p>Completada · {stamp(item.completedAt)}</p>}
      {item.blockId && <p>Bloque · {data.activities.find(a=>a.id===item.blockId)?.title}</p>}
      {item.seriesId && <p>Rutina diaria · {item.originalDate}</p>}
      {item.estimateMinutes && <p>Estimación · {item.estimateMinutes} min</p>}
      {item.reminders.map(r=><p key={r.id}>{r.important?'Importante':'Aviso'} · {r.offset} min antes del {r.reference==='deadline'?'límite':'inicio'}</p>)}
      {item.time.map(t=><p key={t.id}>{t.kind==='timer'?stamp(t.start)+' – '+stamp(t.end):'Manual · '+t.day+' · '+duration(manualMs(t))}</p>)}
      <p>Tiempo · {duration(timeFor(data,item,item.deletedAt!))} · {item.reminders.length} avisos</p>
      {item.subtasks.map(s=><p key={s.id}>{s.done?'✓':'○'} {s.title}</p>)}
    </details>
  </div>
}
