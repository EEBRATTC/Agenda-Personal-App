import { occupies } from '../../domain/intervals'
import { useState, type ReactNode } from 'react'
import type { Activity } from '../../domain/model'
import { linkTask, outsideBlock } from '../../domain/planning'
import type { RowProps } from './ActivityList'
import Button from '../../shared/components/Button'

export default function BlockTasks({block,row,renderTask}:{block:Activity;row:RowProps;renderTask:(task:Activity)=>ReactNode}) {
  const [id,setId]=useState('')
  const tasks=row.data.activities.filter(a=>a.type==='task' && a.deletedAt===null)
  const linked=tasks.filter(a=>a.blockId===block.id)
  return <div className="mt-2 space-y-2 rounded-lg bg-canvas p-3"><strong className="text-sm">Tareas del bloque</strong>
    {linked.map(a=><div key={a.id} className="flex flex-wrap items-center gap-2">
      {row.date && occupies(a,row.date) && a.status!=='done' && a.status!=='cancelled' && row.date && row.view==='schedule' ?
        <ul className="w-full min-w-0">{renderTask(a)}</ul> : <button className="min-h-11 text-left text-accent wrap-anywhere" onClick={()=>row.edit(a)}>{a.title}</button>}
      {outsideBlock(a,block)&&<span className="text-warning">Fuera de la franja · revisa el horario o desvincula</span>}
      <Button variant="secondary" onClick={()=>void row.actions.update(d=>{
        const t=d.activities.find(t=>t.id===a.id)
        if(t?.blockId===block.id) delete t.blockId
      })}>Desvincular</Button></div>)}
    <div className="flex flex-wrap gap-2"><select aria-label="Tarea de la jornada" className="field" value={id} onChange={e=>setId(e.target.value)}>
      <option value="">Elige una tarea de esta jornada</option>{tasks.filter(a=>a.plannedDate&&occupies(block,a.plannedDate)&&!a.blockId).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select>
    <Button variant="secondary" disabled={!id} onClick={()=>void row.actions.update(d=>linkTask(d,id,block.id)).then(ok=>{if(ok)setId('')})}>Vincular</Button>
    <Button variant="secondary" onClick={()=>row.create({type:'task',plannedDate:block.plannedDate,startTime:block.startTime,endTime:block.endTime,endDate:block.endDate},block.id)}>Crear tarea en el bloque</Button></div>
  </div>
}
