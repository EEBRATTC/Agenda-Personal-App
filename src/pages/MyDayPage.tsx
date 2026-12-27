import ClockField from '../shared/components/ClockField'
import Timeline from './Timeline'
import { occupies, scheduleGroups } from '../domain/intervals'
import { useState } from 'react'
import Button from '../shared/components/Button'
import { comparePlans } from '../domain/planning'
import { active, deadline, open, stats } from '../domain/activities'
import { displayDate, duration, localDate } from '../domain/dates'
import { priorities, priorityLabels, views, viewLabels, type Activity, type AgendaData } from '../domain/model'
import { ActivityList, type RowProps } from '../features/activities/ActivityList'

export function DailyProgress({ data, date, now }: { data: AgendaData; date: string; now: number }) {
  const s = stats(data,date,now)
  return <section className="rounded-xl border border-line bg-panel p-4 sm:p-5" aria-label="Progreso diario">
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <div><h2 className="font-semibold">Progreso diario</h2><p className="text-sm text-muted">{displayDate(date)}</p><p className="text-sm text-muted">{s.done} de {s.planned} actividades completadas</p></div>
      <strong className="text-3xl font-semibold text-accent tabular-nums">{s.percent}%</strong>
    </div>
    <progress className="block h-2 w-full overflow-hidden rounded-full accent-accent [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent" value={s.percent} max={100} aria-label="Porcentaje completado" />
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted sm:text-sm">
      <span>{s.pending} pendientes</span><span>{s.running} en progreso</span><span>{s.paused} pausadas</span>
      <span>{s.late} vencidas en toda la agenda</span><span className="sm:ml-auto">Tiempo registrado <strong className="text-ink tabular-nums">{duration(s.time)}</strong></span>
    </div><p className="mt-2 text-xs text-muted">Suma del cronómetro y del tiempo manual de esta fecha. Para añadir tiempo abre Acciones → Registros de tiempo.</p>
  </section>
}

function Section({ title, items, row, empty }: { title: string; items: Activity[]; row: RowProps; empty: string }) {
  return <section className="space-y-2"><h2 className="flex items-center gap-2 font-semibold">{title}<span className="rounded-md bg-raised px-2 py-0.5 text-xs text-muted">{items.length}</span></h2>
    <ActivityList items={items} row={row} empty={empty} /></section>
}

export default function MyDayPage({ data, date, row: baseRow, selectView, daily = true }: { data: AgendaData; date: string; row: RowProps; selectView:(view:RowProps['view'])=>void; daily?: boolean }) {
  const [slot,setSlot]=useState('09:00')
  const row={...baseRow,date}
  const minimal=data.preferences.mode==='minimal'
  const view=row.view
  const visible=data.activities.filter(active)
  const completed=visible.filter(a=>!occupies(a,date) && a.completedAt!==null && localDate(a.completedAt,data.preferences.zone)===date)
  const due=visible.filter(a=>a.deadlineDate===date && !occupies(a,date) && !completed.includes(a) && a.status!=='cancelled')
  const between=visible.filter(a=>open(a) && a.deadlineDate && a.deadlineDate>date && a.plannedDate && a.plannedDate<date && !occupies(a,date))
  const selected = data.activities.filter(a=>active(a)&&occupies(a,date))
  const ordered = selected.filter(open).sort(comparePlans)
  const inSchedule=ordered.filter(a=>!a.blockId || !ordered.some(b=>b.id===a.blockId))
  const rows=view==='schedule'&&!minimal?inSchedule:ordered
  const timed = rows.filter(a=>a.startTime)
  const untimed = rows.filter(a=>!a.startTime)
  const closed = selected.filter(a=>!open(a))
  const previous = daily && date===row.today ? data.activities.filter(a=>{
    const due = deadline(a,data.preferences.zone)
    return open(a) && !a.seriesId && !between.includes(a) && a.deadlineDate!==date && !occupies(a,date) && Boolean((a.plannedDate && a.plannedDate<date)||(due!==null&&due<=row.now))
  }) : []
  const groups = scheduleGroups(timed,date,data.preferences.zone)

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Actividades del día</h2>
      {!minimal && <div className="inline-flex flex-wrap rounded-lg border border-line bg-panel p-1" aria-label="Vista de actividades">
        {views.map(v=><button type="button" key={v} aria-pressed={view===v}
          className={`min-h-10 rounded-md px-3 text-sm ${view===v?'bg-accent/15 font-semibold text-accent':'text-muted hover:bg-raised'}`}
          onClick={()=>selectView(v)}>{viewLabels[v]}</button>)}
      </div>}
    </div>
    {minimal?<ActivityList items={ordered} row={row} empty="Tu jornada está libre."/>:view==='priority' ? <div className="space-y-4">
      {priorities.map(p=><Section title={priorityLabels[p]} key={p} items={ordered.filter(a=>a.priority===p)} row={row} empty="Sin actividades con esta prioridad." />)}
    </div> : <>
      {view==='list'
        ? <Section title="Programadas" items={timed} row={row} empty="Todavía no hay actividades con horario." />
        : <section className="space-y-3" aria-label="Horario del día">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm">Franja desde las <ClockField label="Franja para nuevo bloque" clock={data.preferences.clock}   className="min-h-11 rounded bg-panel px-2"
              value={slot} change={value=>setSlot(value)}/></label>
            <Button variant="secondary" disabled={!slot} onClick={()=>{
              const hour=Number(slot.slice(0,2))
              row.create({type:'block',plannedDate:date,startTime:slot,endTime:hour<23?String(hour+1).padStart(2,'0')+slot.slice(2):null})
            }}>Crear bloque</Button>
          </div>
          {groups.length>0 && <Timeline groups={groups} row={row} day={date}/>}
          {!groups.length && <p className="text-sm text-muted">No hay bloques horarios para este día.</p>}
        </section>}
      {view==='schedule' && untimed.some(a=>a.allDay) && <Section title="Todo el día" items={untimed.filter(a=>a.allDay)} row={row} empty=""/>}
      <Section title="Sin hora" items={view==='schedule'?untimed.filter(a=>!a.allDay):untimed} row={row} empty="Las tareas sin hora aparecerán aquí." />
    </>}
    {due.length>0&&<Section title={date===row.today?'Plazos de hoy':'Plazos de esta fecha'} items={due} row={row} empty=""/>}
    {completed.length>0&&<Section title="Completadas este día" items={completed} row={row} empty=""/>}
    {between.length>0&&<details><summary className="min-h-11 cursor-pointer">Actividades con plazo abierto · {between.length}</summary><ActivityList items={between} row={row} empty=""/></details>}
    {daily && date===row.today && (!minimal || previous.length>0) && <Section title="Pendientes anteriores" items={previous} row={row} empty="Estás al día. No hay pendientes de fechas anteriores." />}
    <details className="rounded-xl border border-line bg-panel p-3">
      <summary className="cursor-pointer py-1 font-semibold">Completadas y canceladas <span className="ml-2 text-sm text-muted">{closed.length}</span></summary>
      <div className="mt-3"><ActivityList items={closed} row={row} empty="Todavía no has cerrado actividades para esta fecha." /></div>
    </details>
  </div>
}
