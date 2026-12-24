import { occupies } from '../../domain/intervals'
import { useEffect, useState } from 'react'
import { addDays, addMonths, displayDate, localDate } from '../../domain/dates'
import type { Activity } from '../../domain/model'
import { active } from '../../domain/activities'

type Props = { date: string; today: string; activities: Activity[]; select: (date: string) => void; loadRange?:(from:string,to:string)=>void; zone:string; large?: boolean }

export default function Calendar({ date, today, activities, select, loadRange, zone, large = false }: Props) {
  const [month, setMonth] = useState(date.slice(0,7))
  const [week, setWeek] = useState(false)
  const [weekDate, setWeekDate] = useState(date)
  const first = week ? weekDate : month + '-01'
  const offset = (new Date(first).getUTCDay() + 6) % 7
  const start = addDays(first,-offset)
  const count = week ? 7 : Math.ceil((offset + Number(addDays(addMonths(first,1),-1).slice(-2))) / 7) * 7
  const days = Array.from({length:count}, (_,i) => addDays(start,i))
  const last=days[count-1]
  useEffect(()=>{loadRange?.(start,last)},[start,last,loadRange])
  const totals = new Map<string, number>()
  for (const a of activities.filter(active)) {
    const dates=new Set([a.plannedDate,a.deadlineDate,a.completedAt!==null?localDate(a.completedAt,zone):null])
    if(a.endDate)for(const day of days)if(occupies(a,day))dates.add(day)
    for(const day of dates) if(day) totals.set(day,(totals.get(day)??0)+1)
  }

  function move(step: number) {
    if (week) setWeekDate(d => addDays(d,step*7))
    else setMonth(m => addMonths(m+'-01',step).slice(0,7))
  }

  return (
    <section className={large ? 'rounded-xl border border-line bg-panel p-3 sm:p-5' : ''} aria-label="Calendario de actividades">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold first-letter:uppercase">{week ? `${displayDate(start,{ day:'numeric',month:'short' })} – ${displayDate(days[6],{ day:'numeric',month:'short' })}`
          : displayDate(first,{ month:'long', year:'numeric' })}</h2>
        <div className="flex gap-1 text-sm">
          {large && <button type="button" className="rounded-lg px-2 text-muted hover:bg-raised" onClick={() => { setWeek(!week); setWeekDate(date); setMonth(date.slice(0,7)) }}>{week ? 'Mes' : 'Semana'}</button>}
          <button type="button" className="min-h-10 rounded-lg px-2 text-muted hover:bg-raised" onClick={() => { setMonth(today.slice(0,7)); setWeekDate(today); select(today) }}>Hoy</button>
          <button type="button" className="min-h-10 rounded-lg px-2 hover:bg-raised" aria-label={week ? 'Semana anterior' : 'Mes anterior'} onClick={() => move(-1)}>‹</button>
          <button type="button" className="min-h-10 rounded-lg px-2 hover:bg-raised" aria-label={week ? 'Semana siguiente' : 'Mes siguiente'} onClick={() => move(1)}>›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {['L','M','X','J','V','S','D'].map(d => <span key={d} aria-hidden="true">{d}</span>)}
        {days.map(day => {
          const total = totals.get(day) ?? 0
          return <button type="button" key={day} aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}
            aria-label={`${displayDate(day)}, ${total} actividades`} onClick={() => { select(day); if (!week) setMonth(day.slice(0,7)) }}
            className={`relative rounded-lg text-sm hover:bg-raised ${large ? 'min-h-12 sm:min-h-17' : 'min-h-9'} ${day === date ? 'bg-accent/15 font-semibold text-accent ring-1 ring-accent/60'
              : day === today ? 'font-bold text-accent' : !week && day.slice(0,7) !== month ? 'text-muted/70' : 'text-ink'}`}>
            {Number(day.slice(-2))}
            {total > 0 && <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent" aria-hidden="true" />}
          </button>
        })}
      </div>
    </section>
  )
}
