import { atTime, displayTime, localTime, minute } from '../domain/dates'
import type { scheduleGroups } from '../domain/intervals'
import { ActivityList, type RowProps } from '../features/activities/ActivityList'

type Props = { groups: ReturnType<typeof scheduleGroups>; row: RowProps; day: string }

export default function Timeline({groups,row,day}:Props) {
  const {zone,clock} = row.data.preferences
  const midnight = atTime(day,'00:00',zone)
  const hour = 60 * minute
  const start = midnight + Math.floor((groups[0].start-midnight)/hour)*hour
  const finish = midnight + Math.ceil((groups.at(-1)!.end-midnight)/hour)*hour
  const width = Math.max(...groups.map(group=>group.lanes.length))
  const position = (instant:number) => (instant-start)*104/hour
  const label = (instant:number) => displayTime(localTime(instant,zone),clock)
  const current = day===row.today
  const outside = <p className="text-sm text-accent">Ahora · {label(row.now)}</p>
  const items = groups.flatMap(group=>group.entries.map(entry=>entry.item))

  return <>
    {current && row.now<start && outside}
    <div className="timeline" role="region" aria-label="Eje horario" tabIndex={0}>
      <div className="time-grid" data-clock={clock} style={{height:position(finish),minWidth:clock==='12'?106+width*100:65+width*64}}>
        {Array.from({length:Math.round((finish-start)/hour)+1},(_,i)=>
          <div key={i} className="tick" style={{top:i*104}}><span>{label(start+i*hour)}</span></div>)}
        {groups.map(group=><div key={group.start} className="time-layer">
          {group.lanes.length>1 && <h3 className="sr-only">{group.lanes.length} carriles simultáneos</h3>}
          {group.entries.map(({item,start:from,end:to,lane})=>{
            const height = position(to)-position(from)
            const size = 100/group.lanes.length
            const range = label(from)+(item.endTime?' – '+label(to):'')
            return <button key={item.id} className="time-span" data-short={height<65}
              style={{top:position(from),height:item.endTime?height:2,left:lane*size+'%',width:'calc('+size+'% - 5px)'}}
              aria-label={'Editar horario de '+item.title+' · '+range} title={item.title+' · '+range}
              onClick={()=>row.edit(item)}>
              {height>=65 && <><small>{label(from)}</small><b className="truncate">{item.title}</b><small>{label(to)}</small></>}
              {height>=25 && height<65 && <span className="truncate">{range} · {item.title}</span>}
            </button>
          })}
        </div>)}
        {current && row.now>=start && row.now<finish && <div className="time-now" style={{top:position(row.now)}}><span>Ahora · {label(row.now)}</span></div>}
      </div>
    </div>
    {current && row.now>=finish && outside}
    {groups.some(group=>group.entries.some(e=>position(e.end)-position(e.start)<65)) &&
      <div className="flex flex-wrap gap-2">{groups.flatMap(group=>group.entries.filter(e=>position(e.end)-position(e.start)<65).map(({item,start,end})=>
        <button key={item.id} className="min-h-11 rounded-lg border border-line px-3 text-sm wrap-anywhere" onClick={()=>row.edit(item)}>
          <span className="text-accent">{label(start)}{item.endTime && ' – '+label(end)}</span> · {item.title}
        </button>))}</div>}
    <h3 className="font-semibold">Detalle y acciones</h3>
    <ActivityList items={items} row={row} empty=""/>
  </>
}
