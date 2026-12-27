import { interval, occupies, shiftedEnd } from '../../domain/intervals'
import { useState } from 'react'
import Modal from '../../shared/components/Modal'
import { planEnded, changeStatus, dueState, duplicate, getActivity, replan } from '../../domain/activities'
import { displayDate, displayTime } from '../../domain/dates'
import { priorityLabels, statuses, statusLabels, typeLabels, type Draft, type Activity, type AgendaData } from '../../domain/model'

import Icon from '../../shared/components/Icon'
import type { Actions } from '../../app/useAgenda'

const priorityStyle = { urgent: 'text-danger', high:'text-warning', medium:'text-info', low:'text-accent', none:'text-muted' }
import { categoryStyle } from '../settings/categoryStyle'

import { planIssue, outsideBlock } from '../../domain/planning'
import BlockTasks from './BlockTasks'

export type RowProps = { data: AgendaData; now: number; view:AgendaData['preferences']['view']; numbers:Map<string,number>; date?:string; create:(draft:Partial<Draft>,blockId?:string)=>void; actions: Actions; edit: (item: Activity) => void;
  time: (item: Activity) => void; start: (item: Activity) => void; remove: (item: Activity) => void; today: string }

export function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{text}</p>
}

function Action({ children, onClick, disabled }: { children: string; onClick: () => void; disabled: boolean }) {
  return <button type="button" disabled={disabled} onClick={onClick}
    className="min-h-11 rounded-lg border border-line px-3 text-sm hover:bg-raised disabled:opacity-60">{children}</button>
}

function SubtaskMarks({item,actions}:{item:Activity;actions:Actions}) {
  return <>{item.subtasks.map(s=><label key={s.id} className="flex min-h-11 items-center gap-2 wrap-anywhere"><input type="checkbox" checked={s.done} disabled={actions.busy} onChange={e=>{
          const done=e.target.checked
          void actions.update(d=>{
            const a=getActivity(d,item.id),part=a.subtasks.find(v=>v.id===s.id)
            if(!part || a.deletedAt!==null)throw new Error('La subtarea cambió.')
            part.done=done;a.updatedAt=Date.now()
          })
        }}/>{s.title}</label>)}</>
}

export function ActivityRow(props: RowProps & { item: Activity }) {
  const [detail,setDetail]=useState(false)
  const {item,data,now,actions,edit,time,start,remove,today}=props
  const number=props.numbers.get(item.id)??1
  const block=data.activities.find(b=>b.id===item.blockId && b.deletedAt===null)
  const span=interval(item,data.preferences.zone)
  const plannedEnd=span && item.endTime?(span.end-span.start)/60000:null
  const minimal=data.preferences.mode==='minimal'
  const category = data.categories.find(c => c.id === item.categoryId)

  const mark = dueState(item, now, data.preferences.zone)
  const status = (value: Activity['status'], message: string) => {
    const confirmed=value==='done' && item.subtasks.some(s=>!s.done)
    if(confirmed && !window.confirm('Quedan subtareas pendientes. ¿Completar conservando sus marcas?')) return
    void actions.update(d => {
      const latest=getActivity(d,item.id)
      if(value==='done' && !confirmed && latest.subtasks.some(s=>!s.done))throw new Error('Las subtareas cambiaron. Revisa las pendientes antes de completar.')
      changeStatus(d,item.id,value,Date.now())
    },message)
  }
  const isDone = item.status === 'done'
  const closed = isDone || item.status === 'cancelled'

  return (
    <li className={'activity-row min-w-0 border-l-4 px-3 py-3 sm:px-4 priority-'+item.priority}>
      <div className="activity-heading flex min-w-0 items-start gap-3">
        {item.type!=='task'? <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-raised text-xl text-accent" aria-hidden="true">{item.type==='event'?'◇':'▤'}</span> : item.status === 'cancelled' ? <span className="grid size-11 shrink-0 place-items-center text-muted"><Icon name="cancel" /></span>
          : <label className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-raised">
              <input aria-label={`${isDone ? 'Reabrir' : 'Completar'} ${item.title}`} className="size-5 accent-accent"
                type="checkbox" checked={isDone} disabled={actions.busy} onChange={() => status(isDone?'pending':'done',isDone?'Actividad reabierta':'Actividad completada')} />
            </label>}
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => minimal?setDetail(true):edit(item)} className={`block min-h-8 text-left font-semibold wrap-anywhere hover:text-accent ${isDone ? 'text-muted line-through' : ''}`}>{item.title}{number>1 && <sup className="ml-1 rounded bg-raised px-1" aria-label={'Duplicado '+number}>{number}</sup>}</button>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <strong>{typeLabels[item.type]}</strong>
            {item.seriesId && <span>↻ Diaria</span>}
            {plannedEnd && item.type==='block' && <span>{plannedEnd} min de bloque</span>}
            {item.type==='block' && !item.allDay && !plannedEnd && <span className="text-warning">Ajustar intervalo</span>}
            {item.type==='event' && !item.startTime && !item.allDay && <span>Sin hora indicada</span>}
            {block && <span>Bloque · {block.title}{outsideBlock(item,block)&&' · Fuera de la franja'}</span>}
            {item.plannedDate && (!minimal || item.plannedDate!==props.date) && <span>{displayDate(item.plannedDate,{day:'numeric',month:'short'})}</span>}
            {item.allDay && <span>Todo el día</span>}
            {item.endDate && item.endDate!==item.plannedDate && <span>Hasta {displayDate(item.endDate,{day:'numeric',month:'short'})} · {plannedEnd} min</span>}
            {item.startTime && <span>{displayTime(item.startTime,data.preferences.clock)}{item.endTime && ` – ${displayTime(item.endTime,data.preferences.clock)}`}</span>}
            {category && <span className="inline-flex max-w-full rounded-full bg-raised px-2 py-1 items-center gap-1.5 wrap-anywhere"><i className={`size-2 shrink-0 rounded-full ${categoryStyle[category.color]}`} />{category.name}</span>}
            {(!minimal||item.priority!=='none')&&<span className={priorityStyle[item.priority]}>{priorityLabels[item.priority]}</span>}

            {item.deadlineDate && <span>Límite {displayDate(item.deadlineDate,{day:'numeric',month:'short'})}{item.deadlineTime && ` · ${displayTime(item.deadlineTime,data.preferences.clock)}`}</span>}
            {!closed && planEnded(item,now,data.preferences.zone) && <span className="text-warning">Horario previsto finalizado</span>}
            {item.completedAt!==null && <span className="text-accent">Cierre · {new Intl.DateTimeFormat('es-CO',{dateStyle:'short',timeStyle:'short',timeZone:data.preferences.zone,hour12:data.preferences.clock==='12'}).format(item.completedAt)}</span>}
            {mark && <span className={mark==='Plazo vencido' || mark==='Completada fuera de plazo'?'text-danger':'text-accent'}>{mark==='Vence hoy' && !item.deadlineTime?'Vence hoy al terminar el día':mark}</span>}
          </div>
        </div>
        <select aria-label={'Cambiar estado de '+item.title} value={item.status} disabled={actions.busy}
          className="min-h-11 max-w-full rounded-lg border border-line bg-panel px-1 text-xs" onChange={e=>status(e.target.value as Activity['status'],'Estado actualizado')}>
          {statuses.map(v=><option value={v} key={v}>{statusLabels[v]}</option>)}</select>
      </div>
      {item.subtasks.length>0 && <details className="ml-14"><summary className="w-fit min-h-11 cursor-pointer py-2 text-sm text-accent">{item.subtasks.filter(s=>s.done).length}/{item.subtasks.length} subtareas</summary>
        <SubtaskMarks item={item} actions={actions}/></details>}
      {item.type==='block' && (props.date && props.view==='schedule' && !minimal ? <BlockTasks block={item} row={props} renderTask={task=><ActivityRow {...props} item={task}/>}/> :
        <details><summary className="min-h-11 cursor-pointer text-sm text-accent">Organizar bloque</summary><BlockTasks block={item} row={props} renderTask={task=><ActivityRow {...props} item={task}/>}/></details>)}
      <details className="mt-1 ml-14">
        <summary className="w-fit min-h-11 cursor-pointer rounded-sm py-2 text-sm text-muted hover:text-ink">Acciones<span className="sr-only"> de {item.title}</span></summary>
        <div className="mt-2 flex flex-wrap gap-2">
          {item.type!=='task' && item.status!=='cancelled' && <Action disabled={actions.busy} onClick={()=>status(isDone?'pending':'done',isDone?'Actividad reabierta':'Actividad completada')}>{isDone?'Reabrir':'Completar'}</Action>}
          {block && <Action disabled={actions.busy} onClick={()=>void actions.update(d=>{const a=getActivity(d,item.id);if(a.blockId===block.id)delete a.blockId},'Tarea desvinculada')}>Desvincular del bloque</Action>}
          <Action onClick={()=>setDetail(true)} disabled={false}>Ver detalle</Action>
          <Action onClick={() => edit(item)} disabled={actions.busy}>Editar</Action>
          <Action onClick={() => time(item)} disabled={actions.busy}>Registros de tiempo</Action>
          {!closed && <Action onClick={() => start(item)} disabled={actions.busy || data.timer?.activityId===item.id}>{item.status === 'paused' ? 'Reanudar cronómetro' : 'Iniciar cronómetro'}</Action>}
          {!closed && item.status === 'running' && <Action onClick={() => status('paused','Actividad pausada')} disabled={actions.busy}>Pausar</Action>}
          {!closed && <Action onClick={() => status('cancelled','Actividad cancelada')} disabled={actions.busy}>Cancelar actividad</Action>}
          {item.status === 'cancelled' && <Action onClick={() => status('pending','Actividad reabierta')} disabled={actions.busy}>Reabrir</Action>}
          <Action onClick={() => void actions.update(d=>duplicate(d,item.id,Date.now()),'Copia creada')} disabled={actions.busy}>Duplicar</Action>
          {!closed && item.plannedDate && item.plannedDate < today && (!occupies(item,today) || planEnded(item,now,data.preferences.zone)) && !item.seriesId && <Action onClick={() => {
            const issue=planIssue({...item,plannedDate:today,endDate:shiftedEnd(item,today)},item,Date.now(),data.preferences.zone,data.preferences.clock)
            if(issue && (!issue.confirm || !window.confirm(issue.message)))return
            void actions.update(d=>replan(getActivity(d,item.id),today,Date.now(),d.preferences.zone,Boolean(issue?.confirm)),'Actividad movida a hoy')
          }} disabled={actions.busy}>Mover a hoy</Action>}
          <Action onClick={() => remove(item)} disabled={actions.busy}>Enviar a papelera</Action>
        </div>
        {item.description && <p className="mt-2 whitespace-pre-wrap text-sm wrap-anywhere text-muted">{item.description}</p>}
      </details>
      {detail && <Modal title={typeLabels[item.type]+' · '+item.title} close={()=>setDetail(false)}>
        <div className="space-y-3"><p>{statusLabels[item.status]} · {priorityLabels[item.priority]}{category && ' · '+category.name}</p>
        {item.description && <p className="whitespace-pre-wrap wrap-anywhere">{item.description}</p>}
        <p>Planificación · {item.plannedDate?displayDate(item.plannedDate):'Sin fecha'} {item.allDay?' · Todo el día':item.startTime&&displayTime(item.startTime,data.preferences.clock)}</p>
        {item.endTime && <p>Fin previsto · {displayDate((item.endDate??item.plannedDate)!)} · {displayTime(item.endTime,data.preferences.clock)}</p>}
        {item.deadlineDate && <p>Plazo · {displayDate(item.deadlineDate)} {item.deadlineTime&&displayTime(item.deadlineTime,data.preferences.clock)}</p>}
        {item.estimateMinutes && <p>Duración estimada · {item.estimateMinutes} min</p>}
        {item.subtasks.length>0 && <fieldset><legend>Subtareas · {item.subtasks.filter(s=>s.done).length} de {item.subtasks.length}</legend><SubtaskMarks item={item} actions={actions}/></fieldset>}
        <button type="button" className="min-h-11 rounded-lg bg-raised px-3" onClick={()=>{setDetail(false);edit(item)}}>Editar actividad</button></div>
      </Modal>}
    </li>
  )
}

export function ActivityList({ items, row, empty }: { items: Activity[]; row: RowProps; empty: string }) {
  return items.length ? <ul className="min-w-0 divide-y divide-line rounded-xl border border-line bg-panel">
    {items.map(item => <ActivityRow key={item.id} item={item} {...row} />)}</ul> : <Empty text={empty} />
}
