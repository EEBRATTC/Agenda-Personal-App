import { describe, expect, it } from 'vitest'
import { changeStatus, maintain, purge, replan, saveActivity, stats, trash } from '../src/domain/activities'
import { emptyDraft, emptyData } from '../src/domain/model'
import { parseBackup, serialize } from '../src/data/backup'
import { legacy } from './legacyFixture'

import { atTime, addDays, minute } from '../src/domain/dates'
import { materialize, startSeries, cutSeries } from '../src/domain/routines'
import { duplicateNumbers, linkTask, outsideBlock } from '../src/domain/planning'
import { remindersFor } from '../src/domain/reminders'

describe('CODEX-010',()=>{
  it('abre la muestra ficticia V0.1 con sesión activa',()=>{
    expect(parseBackup(JSON.stringify(legacy)).data.activities.map(a=>a.id)).toEqual(legacy.data.activities.map(a=>a.id))
  })
  it('UAT-030: convertir una tarea guardada en bloque necesita intervalo',()=>{
    const data=emptyData()
    const a=saveActivity(data,{...emptyDraft('2027-02-03'),title:'Franja'},1)
    expect(()=>saveActivity(data,{...a,type:'block'},2,a.id)).toThrow(/intervalo/)
  })
  it('UAT-037: plan a tres días con límite mañana',()=>{
    expect(()=>saveActivity(emptyData(),{...emptyDraft('2027-02-06'),title:'Entrega',deadlineDate:'2027-02-04'},Date.parse('2027-02-03'))).toThrow(/2027-02-04/)
  })
})

const day='2027-02-03', tomorrow=addDays(day,1), zone='America/Bogota'
const now=atTime(day,'12:00',zone)
const draft={...emptyDraft(day),title:'Prueba local'}

it.each([[day,null],[null,day],[day,day],[null,null]])('acepta planificación %s y plazo %s',(plannedDate,deadlineDate)=>{
  expect(saveActivity(emptyData(),{...draft,plannedDate,deadlineDate},now)).toMatchObject({plannedDate,deadlineDate})
})
it('reprogramación explícita de vencida y horario con fecha obligatoria',()=>{
  const d=emptyData(),a=saveActivity(d,{...draft,deadlineDate:day,deadlineTime:'09:00'},now)
  expect(()=>replan(a,tomorrow,now,zone)).toThrow(/Reprogramar/)
  expect(a.plannedDate).toBe(day)
  replan(a,tomorrow,now,zone,true)
  expect(a.deadlineDate).toBe(day)
  expect(()=>saveActivity(d,{...draft,deadlineTime:'18:00'},now)).toThrow(/fecha límite/)
  expect(()=>saveActivity(d,{...draft,plannedDate:null,startTime:'15:00'},now)).toThrow(/planificada/)
  expect(()=>saveActivity(d,{...draft,startTime:'19:00',deadlineDate:day,deadlineTime:'18:00'},now)).toThrow(/Guardar igualmente/)
})
it('calcula ambos avisos y conserva la confirmación al modificar otra referencia',()=>{
  const d=emptyData(),base={offset:30 as const,important:false,confirmedAt:null,snoozedUntil:null}
  const a=saveActivity(d,{...draft,startTime:'14:00',deadlineDate:day,deadlineTime:'18:00',
    reminders:[{...base,id:crypto.randomUUID(),reference:'start'},{...base,id:crypto.randomUUID(),reference:'deadline'}]},now)
  expect(remindersFor(d,now).map(n=>n.due)).toEqual(['13:30','17:30'].map(h=>atTime(day,h,zone)))
  a.reminders[1].confirmedAt=now
  saveActivity(d,{...a,startTime:null},now,a.id)
  expect(remindersFor(d,now).map(n=>[n.due,n.state])).toEqual([[atTime(day,'08:30',zone),'Pendiente'],[atTime(day,'17:30',zone),'Confirmado']])
  d.preferences.reminderTime='10:00'
  expect(remindersFor(d,now)[0].due).toBe(atTime(day,'08:30',zone))
  expect(()=>saveActivity(d,{...draft,reminders:[{...base,id:crypto.randomUUID()},{...base,id:crypto.randomUUID()}]},now)).toThrow()
  expect(saveActivity(d,{...draft,plannedDate:null,deadlineDate:day,reminders:[{...base,id:crypto.randomUUID(),reference:'deadline',referenceTime:'18:00'}]},now).deadlineTime).toBeNull()
})
it('dos copias conservan su título y su distintivo tras exportar, editar y reprogramar',()=>{
  const d=emptyData(),a=saveActivity(d,draft,now),b=saveActivity(d,{...draft,title:' PRUEBA LOCAL '},now+1)
  expect(duplicateNumbers(d).get(b.id)).toBe(2)
  const imported=parseBackup(serialize(d)).data
  expect(duplicateNumbers(imported).get(b.id)).toBe(2)
  replan(b,tomorrow,now+2)
  expect(duplicateNumbers(d).get(b.id)).toBe(1)
  expect(a.title).toBe(draft.title)
})
it('vínculos explícitos conservan las tareas al cambiar de día, tipo y purgar',()=>{
  const d=emptyData(),block=saveActivity(d,{...draft,type:'block',startTime:'09:00',endTime:'10:00'},now)
  const task=saveActivity(d,{...draft,startTime:'12:00'},now)
  linkTask(d,task.id,block.id)
  expect(outsideBlock(task,block)).toBe(true)
  expect(()=>linkTask(d,block.id,task.id)).toThrow()
  replan(task,tomorrow,now)
  expect(task.blockId).toBe(block.id)
  saveActivity(d,{...block,type:'event'},now,block.id)
  expect(task.blockId).toBeUndefined()
  trash(d,block.id,now);purge(d,d.activities[0])
  expect(d.activities).toEqual([task])
})
it('rutina inclusiva conserva cumplimiento, UUID, excepciones y avisos por día',()=>{
  const d=emptyData(),a=saveActivity(d,{...draft,subtasks:[{id:crypto.randomUUID(),title:'Leer',done:false}],
    reminders:[{id:crypto.randomUUID(),offset:0,important:true,confirmedAt:null,snoozedUntil:null}]},now)
  startSeries(d,a,addDays(day,3))
  materialize(d,day,addDays(day,7),now)
  const b=d.activities[1],c=d.activities[2]
  a.subtasks[0].done=true;a.reminders[0].confirmedAt=now;changeStatus(d,a.id,'done',now)
  expect(b.subtasks[0].done).toBe(false);expect(b.reminders[0].id).not.toBe(a.reminders[0].id)
  replan(b,addDays(day,7),now+minute);trash(d,c.id,now);purge(d,c)
  d.preferences.missed='move';maintain(d,now+10*86400000)
  materialize(d,day,addDays(day,7),now)
  const backup=parseBackup(serialize(d)).data
  materialize(backup,day,addDays(day,7),now)
  expect(backup.activities.map(x=>x.id)).toEqual(d.activities.map(x=>x.id))
  expect(b.plannedDate).toBe(addDays(day,7))
  expect(stats(d,day,now).done).toBe(1)
  cutSeries(d,b)
  materialize(d,day,addDays(day,7),now)
  expect(d.activities).toHaveLength(2);expect(a.completedAt).toBe(now)
})
it('aviso independiente y cierre en otro día se conservan al restaurar',()=>{
  const d=emptyData(),a=saveActivity(d,{...draft,deadlineDate:addDays(day,3)},now)
  changeStatus(d,a.id,'done',now+2*86400000)
  d.independent.push({id:crypto.randomUUID(),message:'Aviso ficticio',date:day,hour:'11:00',important:true,snoozedUntil:null,confirmedAt:null})
  const restored=parseBackup(serialize(d)).data
  expect(restored.activities[0]).toMatchObject({plannedDate:day,deadlineDate:addDays(day,3),completedAt:now+2*86400000})
  expect(stats(restored,day,now).planned).toBe(1)
  expect(remindersFor(restored,now)[0].state).toBe('Pendiente')
})

it('Mover deja para resolución un plazo que venció esta misma mañana',()=>{
  const d=emptyData(),a=saveActivity(d,{...draft,plannedDate:addDays(day,-1),deadlineDate:day,deadlineTime:'10:00'},now)
  d.preferences.missed='move'
  maintain(d,now)
  expect(a.plannedDate).toBe(addDays(day,-1))
})

it('no interpreta una exportación nueva truncada como agenda antigua',()=>{
  const backup=JSON.parse(serialize(emptyData()))
  delete backup.data.independent
  expect(()=>parseBackup(JSON.stringify(backup))).toThrow(/inválido/)
})
