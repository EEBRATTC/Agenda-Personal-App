import { shiftedEnd } from './intervals'
import { addDays } from './dates'
import { saveActivity } from './activities'
import { toDraft, type Activity, type AgendaData, type Draft } from './model'

function fresh(template: Draft, date:string): Draft {
  return {...template,endDate:shiftedEnd(template,date),plannedDate:date,status:'pending',
    reminders:template.reminders.map(r=>({...r,id:crypto.randomUUID(),confirmedAt:null,snoozedUntil:null})),
    subtasks:template.subtasks.map(s=>({...s,id:crypto.randomUUID(),done:false}))}
}

export function materialize(data:AgendaData, start:string, end:string, now:number) {
  if (end>addDays(start,70)) throw new Error('Consulta un intervalo de hasta diez semanas.')
  for (const s of data.series) {
    const used=new Set([...s.skipped,...data.activities.filter(a=>a.seriesId===s.id).map(a=>a.originalDate)])
    for (let day=start>s.start?start:s.start;day<=end && (!s.end || day<=s.end);day=addDays(day,1)) {
      if (used.has(day)) continue
      const a=saveActivity(data,fresh(s.template,day),now)
      a.seriesId=s.id
      a.originalDate=day
    }
  }
}

export function startSeries(data:AgendaData,item:Activity,end:string|null) {
  if(item.type!=='task' || !item.plannedDate || item.deadlineDate || (end && end<item.plannedDate))
    throw new Error('La rutina necesita fecha de inicio, fin posterior o igual y una tarea sin plazo global.')
  const series={id:crypto.randomUUID(),start:item.plannedDate,end,template:toDraft(item),skipped:[] as string[]}
  data.series.push(series)
  item.seriesId=series.id
  item.originalDate=item.plannedDate
}

// Conserva excepciones y días trabajados. Las proyecciones intactas se vuelven a calcular.
export function cutSeries(data:AgendaData,item:Activity) {
  const series=data.series.find(s=>s.id===item.seriesId)
  if(!series || !item.originalDate) throw new Error('La serie cambió. Recarga el formulario.')
  const from=item.originalDate
  series.end=addDays(from,-1)
  const projected=(a:Activity)=>a.id!==item.id && a.seriesId===series.id && a.originalDate!>=from &&
    a.status==='pending' && a.updatedAt===a.createdAt && a.plannedDate===a.originalDate && !a.time.length &&
    !a.blockId && a.subtasks.every(s=>!s.done) && a.reminders.every(r=>r.confirmedAt===null && r.snoozedUntil===null) && a.deletedAt===null
  const retained=data.activities.filter(a=>!projected(a))
  const skipped=[...series.skipped,...retained.filter(a=>a.seriesId===series.id && a.originalDate!>=from && a.id!==item.id).map(a=>a.originalDate!)]
  data.activities=retained
  delete item.seriesId
  delete item.originalDate
  return [...new Set(skipped)]
}
