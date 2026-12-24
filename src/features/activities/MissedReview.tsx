import { useState } from 'react'
import { needsReview, replan } from '../../domain/activities'
import { planIssue } from '../../domain/planning'
import { shiftedEnd } from '../../domain/intervals'
import type { Activity, AgendaData } from '../../domain/model'
import type { Actions } from '../../app/useAgenda'
import Button from '../../shared/components/Button'



export default function MissedReview({items,today,actions,zone,clock}:{items:Activity[];today:string;actions:Actions;zone:string;clock:AgendaData["preferences"]["clock"]}){
  const [selection,setSelection]=useState<string[]>([])
  const moving=items.filter(a=>selection.includes(a.id))
  async function apply(){
    const warnings=moving.flatMap(a=>{
      const issue=planIssue({...a,plannedDate:today,endDate:shiftedEnd(a,today)},a,Date.now(),zone,clock)
      return issue?[a.title+' · '+issue.message]:[]
    })
    if(warnings.length && !window.confirm(warnings.join('\n')))return
    const ok=await actions.update((d:AgendaData)=>{
      for(const original of items){
        const a=d.activities.find(a=>a.id===original.id)
        if(!a || !needsReview(a,today,Date.now(),zone) || JSON.stringify(original)!==JSON.stringify(a) || zone!==d.preferences.zone)throw new Error('Los pendientes cambiaron. Revisa la selección.')
        if(selection.includes(a.id))replan(a,today,Date.now(),zone,warnings.length>0)
        else a.reviewed={day:today,plan:a.plannedDate!}
      }
    },'Decisiones de pendientes guardadas')
    if(ok)setSelection([])
  }
  return <section aria-label="Revisar pendientes" className="space-y-2 rounded-xl border border-warning/40 p-4">
    <h2 className="font-semibold">Pendientes de jornadas anteriores</h2>
    <p className="text-sm text-muted">Marca las actividades que quieres mover a hoy. Las demás conservarán su fecha.</p>
    <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={()=>setSelection(items.map(a=>a.id))}>Seleccionar todas</Button>
    <Button variant="secondary" onClick={()=>setSelection([])}>Ninguna</Button></div>
    {items.map(a=><label key={a.id} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={selection.includes(a.id)}
      onChange={e=>setSelection(e.target.checked?[...selection,a.id]:selection.filter(id=>id!==a.id))}/>{a.title} · {a.plannedDate}</label>)}
    <p>Mover a hoy · {moving.length} / Conservar fecha · {items.length-moving.length}</p>
    <Button disabled={actions.busy} onClick={()=>void apply()}>Aplicar decisión</Button></section>
}
