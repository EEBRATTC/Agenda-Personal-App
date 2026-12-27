import { open } from './activities'
import { atTime } from './dates'
import type { Activity, AgendaData } from './model'
import { noticeTime } from './noticeTime'

type Notice = {activity?:Activity; title:string; reminder:{id:string;important:boolean;confirmedAt:number|null;snoozedUntil:number|null};due:number;state:string;reference:string}
export function remindersFor(data: AgendaData, now: number): Notice[] {
  const notices:Notice[]=[]
  const state=(confirmed:number|null,closed:boolean,due:number)=>confirmed!==null?'Confirmado':closed?'Archivado':
    due<=now && data.preferences.reminders?'Pendiente':'Programado'
  for(const a of data.activities) for(const r of a.reminders) {
    const due=r.snoozedUntil ?? noticeTime(a,r,data.preferences.zone)
    if(due!==null) notices.push({activity:a,title:a.title,reminder:r,due,state:state(r.confirmedAt,!open(a),due),reference:r.reference==='deadline'?'Fecha límite':'Inicio'})
  }
  for(const r of data.independent) {
    const due=r.snoozedUntil ?? atTime(r.date,r.hour,data.preferences.zone)
    notices.push({title:r.message,reminder:r,due,state:state(r.confirmedAt,false,due),reference:'Independiente'})
  }
  return notices.sort((a,b)=>Number(b.reminder.important)-Number(a.reminder.important)||a.due-b.due)
}
