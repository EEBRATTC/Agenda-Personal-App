import type { Activity } from './model'

export type TimeRecord=Activity['time'][number]
export type ManualRecord=Extract<TimeRecord,{kind:'manual'}>
export const manualMs=(entry:ManualRecord)=>(entry.seconds??entry.minutes!*60)*1000

export function changeRecord(activity:Activity, previous:TimeRecord|undefined, next:ManualRecord|null, now:number) {
  if(activity.deletedAt!==null)throw new Error('Restaura la actividad primero.')
  if(previous){
    const index=activity.time.findIndex(r=>r.id===previous.id)
    if(index<0 || JSON.stringify(previous)!==JSON.stringify(activity.time[index]))throw new Error('El registro cambió en otra pestaña.')
    if(next)activity.time[index]=next
    else activity.time.splice(index,1)
  }else if(next)activity.time.push(next)
  activity.updatedAt=now
}
