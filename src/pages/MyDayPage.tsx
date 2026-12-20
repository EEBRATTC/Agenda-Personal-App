import { active, deadline, open, stats } from '../domain/activities'
import { displayTime, duration, localTime } from '../domain/dates'
import { priorities, priorityLabels, views, viewLabels, type Activity, type AgendaData } from '../domain/model'
import { ActivityList, type RowProps } from '../features/activities/ActivityList'

export function DailyProgress({ data, date, now }: { data: AgendaData; date: string; now: number }) {
  const s = stats(data,date,now)
  return <section className="rounded-xl border border-line bg-panel p-4 sm:p-5" aria-label="Progreso diario">
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <div><h2 className="font-semibold">Progreso diario</h2><p className="text-sm text-muted">{s.done} de {s.planned} actividades completadas</p></div>
      <strong className="text-3xl font-semibold text-accent tabular-nums">{s.percent}%</strong>
    </div>
    <progress className="block h-2 w-full overflow-hidden rounded-full accent-accent [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent" value={s.percent} max={100} aria-label="Porcentaje completado" />
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted sm:text-sm">
      <span>{s.pending} pendientes</span><span>{s.running} en progreso</span><span>{s.paused} pausadas</span>
      <span>{s.late} vencidas</span><span className="sm:ml-auto">Tiempo del día <strong className="text-ink tabular-nums">{duration(s.time)}</strong></span>
    </div>
  </section>
}

function Section({ title, items, row, empty }: { title: string; items: Activity[]; row: RowProps; empty: string }) {
  return <section className="space-y-2"><h2 className="flex items-center gap-2 font-semibold">{title}<span className="rounded-md bg-raised px-2 py-0.5 text-xs text-muted">{items.length}</span></h2>
    <ActivityList items={items} row={row} empty={empty} /></section>
}

export default function MyDayPage({ data, date, row, daily = true }: { data: AgendaData; date: string; row: RowProps; daily?: boolean }) {
  const selected = data.activities.filter(a=>active(a)&&a.plannedDate===date)
  const ordered = selected.filter(open).sort((a,b)=>(a.startTime ?? '99').localeCompare(b.startTime ?? '99') || a.createdAt-b.createdAt)
  const timed = ordered.filter(a=>a.startTime)
  const untimed = ordered.filter(a=>!a.startTime)
  const closed = selected.filter(a=>!open(a))
  const previous = daily && date===row.today ? data.activities.filter(a=>{
    const due = deadline(a,data.preferences.zone)
    return open(a) && a.plannedDate!==date && Boolean((a.plannedDate && a.plannedDate<date)||(due!==null&&due<=row.now))
  }) : []
  const time = localTime(row.now,data.preferences.zone)
  const groups = [...new Set(timed.map(a=>a.startTime!))]
  const line = <p className="flex items-center gap-2 text-sm font-medium text-accent"><span className="size-2 rounded-full bg-accent" /> Ahora · {displayTime(time,data.preferences.clock)}</p>

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Actividades del día</h2>
      <div className="inline-flex flex-wrap rounded-lg border border-line bg-panel p-1" aria-label="Vista de actividades">
        {views.map(v=><button type="button" key={v} aria-pressed={data.preferences.view===v}
          className={`min-h-10 rounded-md px-3 text-sm ${data.preferences.view===v?'bg-accent/15 font-semibold text-accent':'text-muted hover:bg-raised'}`}
          onClick={()=>void row.actions.update(d=>{d.preferences.view=v})}>{viewLabels[v]}</button>)}
      </div>
    </div>
    {data.preferences.view==='priority' ? <div className="space-y-4">
      {priorities.map(p=><Section title={priorityLabels[p]} key={p} items={ordered.filter(a=>a.priority===p)} row={row} empty="Sin actividades con esta prioridad." />)}
    </div> : <>
      {data.preferences.view==='list'
        ? <Section title="Programadas" items={timed} row={row} empty="Todavía no hay actividades con horario." />
        : <section className="space-y-3" aria-label="Horario del día">
          {groups.map((hour,i)=><div className="space-y-2 border-l border-line pl-3" key={hour}>
            {date===row.today && hour>=time && (i===0 || groups[i-1]<time) && line}
            <h3 className="text-sm font-semibold text-muted">{displayTime(hour,data.preferences.clock)}</h3>
            <ActivityList items={timed.filter(a=>a.startTime===hour)} row={row} empty="" />
          </div>)}
          {date===row.today && (!groups.length || groups.at(-1)!<time) && line}
          {!groups.length && <p className="text-sm text-muted">No hay bloques horarios para este día.</p>}
        </section>}
      <Section title="Sin horario" items={untimed} row={row} empty="Las tareas sin hora aparecerán aquí." />
    </>}
    {daily && date===row.today && <Section title="Pendientes anteriores" items={previous} row={row} empty="Estás al día. No hay pendientes de fechas anteriores." />}
    <details className="rounded-xl border border-line bg-panel p-3">
      <summary className="cursor-pointer py-1 font-semibold">Completadas y canceladas <span className="ml-2 text-sm text-muted">{closed.length}</span></summary>
      <div className="mt-3"><ActivityList items={closed} row={row} empty="Todavía no has cerrado actividades para esta fecha." /></div>
    </details>
  </div>
}
