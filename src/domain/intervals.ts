import { addDays, atTime, dayMs } from './dates'
import type { Activity, Draft } from './model'

type Plan=Pick<Draft,'plannedDate'|'endDate'|'startTime'|'endTime'|'allDay'>
export function shiftedEnd(plan:Plan, date:string) {
  if(!plan.endDate || !plan.plannedDate)return undefined
  return addDays(date,(Date.parse(plan.endDate)-Date.parse(plan.plannedDate))/dayMs)
}

export function occupies(plan:Plan, day:string) {
  if(!plan.plannedDate)return false
  return plan.plannedDate===day || Boolean(plan.endDate && plan.plannedDate<day &&
    (day<plan.endDate || (day===plan.endDate && plan.endTime!>'00:00')))
}

export function interval(plan:Plan, zone:string) {
  if(!plan.plannedDate)return null
  if(plan.allDay)return {start:atTime(plan.plannedDate,'00:00',zone),end:atTime(addDays(plan.plannedDate,1),'00:00',zone)}
  if(!plan.startTime)return null
  const start=atTime(plan.plannedDate,plan.startTime,zone)
  const end=plan.endTime?atTime(plan.endDate??plan.plannedDate,plan.endTime,zone):start
  return {start,end}
}

// Un grupo termina cuando el siguiente inicio alcanza el mayor fin del grupo.
export function scheduleGroups(items:Activity[],day:string,zone:string) {
  const from=atTime(day,'00:00',zone),to=atTime(addDays(day,1),'00:00',zone)
  const spans=items.flatMap(item=>{
    const span=interval(item,zone)
    return span && occupies(item,day)?[{item,start:Math.max(from,span.start),end:Math.min(to,Math.max(span.end,span.start+1))}]:[]
  }).sort((a,b)=>a.start-b.start || a.item.createdAt-b.item.createdAt || a.end-b.end || a.item.id.localeCompare(b.item.id))
  const groups:{end:number;lanes:number[];entries:{item:Activity;lane:number;start:number;end:number}[];start:number}[]=[]
  for(const span of spans){
    let group=groups.at(-1)
    if(!group || span.start>=group.end){
      group={end:span.end,start:span.start,lanes:[],entries:[]}
      groups.push(group)
    }
    let lane=group.lanes.findIndex(end=>end<=span.start)
    if(lane===-1)lane=group.lanes.length
    group.lanes[lane]=span.end
    group.end=Math.max(group.end,span.end)
    group.entries.push({...span,lane})
  }
  return groups
}
