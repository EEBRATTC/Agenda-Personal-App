import type { Activity, AgendaData, Draft } from './model'
import { interval, occupies } from './intervals'
import { atTime, addDays, displayTime } from './dates'

export function planIssue(draft: Draft, previous: Activity | undefined, now: number, zone: string, clock:'12'|'24'='24') {
  if (draft.type==='block' && !draft.allDay && !(draft.startTime && draft.endTime) &&
      !(previous?.type==='block' && draft.startTime===previous.startTime && draft.endTime===previous.endTime && !previous.allDay))
    return {field:'endTime',message:'El bloque necesita un intervalo de inicio y fin o Todo el día.',confirm:false}
  const span=interval(draft,zone)
  if(draft.endTime && span && span.end<=span.start)return {field:'endTime',message:'El instante de fin debe ser posterior al inicio en la zona configurada.',confirm:false}
  const {plannedDate:plan,deadlineDate:limit,deadlineTime:hour} = draft
  if (!plan || !limit) return
  if (plan>limit && (plan!==previous?.plannedDate || limit!==previous?.deadlineDate)) {
    const expired = now >= (hour ? atTime(limit,hour,zone) : atTime(addDays(limit,1),'00:00',zone))
    const confirm = Boolean(previous && previous.deadlineDate===limit && previous.deadlineTime===hour && expired)
    return {field:'plannedDate',message:'La fecha planificada '+plan+' es posterior al límite '+limit+'.'+(confirm?' ¿Reprogramar conservando el plazo vencido?':''),confirm}
  }
  if (plan<=limit && span && span.end>(hour?atTime(limit,hour,zone):atTime(addDays(limit,1),'00:00',zone)) &&
    (!previous || plan!==previous.plannedDate || limit!==previous.deadlineDate || hour!==previous.deadlineTime || draft.startTime!==previous.startTime || draft.endTime!==previous.endTime || draft.endDate!==previous.endDate))
    return {field:'endTime',message:'El horario del '+plan+' termina después del límite '+limit+(hour?' a las '+displayTime(hour,clock):' al terminar el día')+'. ¿Guardar igualmente?',confirm:true}
}

export function outsideBlock(task: Activity, block: Activity) {
  if(!task.plannedDate || !occupies(block,task.plannedDate))return true
  const start=task.plannedDate+(task.startTime??'')
  const end=(task.endDate??task.plannedDate)+(task.endTime??task.startTime??'')
  const blockEnd=(block.endDate??block.plannedDate??'')+(block.endTime??'24:00')
  return !block.allDay && Boolean(task.startTime && (start<(block.plannedDate??'')+(block.startTime??'00:00') || start>=blockEnd || end>blockEnd))
}

export function linkTask(data: AgendaData, taskId: string, blockId: string) {
  const task=data.activities.find(a=>a.id===taskId && a.type==='task' && a.deletedAt===null)
  const block=data.activities.find(a=>a.id===blockId && a.type==='block' && a.deletedAt===null)
  if (!task || !block || !task.plannedDate || !occupies(block,task.plannedDate) || task.blockId) throw new Error('Revisa la fecha y el vínculo actual de la tarea.')
  task.blockId=blockId
}

export function duplicateNumbers(data: AgendaData) {
  const count=new Map<string,number>(), numbers=new Map<string,number>()
  for(const a of data.activities.filter(a=>a.deletedAt===null).sort((a,b)=>a.createdAt-b.createdAt)) {
    const key=JSON.stringify([a.title.trim().normalize('NFC').toLocaleLowerCase('es').replace(/\s+/g,' '),a.type,a.plannedDate,a.allDay,a.startTime,a.endTime,a.endDate??a.plannedDate])
    const number=(count.get(key)??0)+1
    count.set(key,number)
    numbers.set(a.id,number)
  }
  return numbers
}

export function comparePlans(a:Activity,b:Activity) {
  return (a.plannedDate??'9999').localeCompare(b.plannedDate??'9999') ||
    (a.startTime??'99').localeCompare(b.startTime??'99') || a.createdAt-b.createdAt || a.id.localeCompare(b.id)
}
