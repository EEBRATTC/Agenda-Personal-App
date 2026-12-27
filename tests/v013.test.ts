import { expect,it } from 'vitest'
import { atTime,displayTime,minute } from '../src/domain/dates'
import { emptyData,emptyDraft } from '../src/domain/model'
import { applyBatch } from '../src/domain/batch'
import { dueState,needsReview,planEnded,replan,saveActivity,startTimer } from '../src/domain/activities'
import { interval,scheduleGroups } from '../src/domain/intervals'
import { parseBackup,serialize } from '../src/data/backup'

const day='2026-12-22',next='2026-12-23',zone='America/Bogota'
const now=atTime(next,'15:30',zone)
it('R30 distingue final previsto, plazo, traslado y cierre',()=>{
  const d=emptyData()
  const a=saveActivity(d,{...emptyDraft(day),title:'Turno',startTime:'23:50',endDate:next,endTime:'01:50',deadlineDate:next,deadlineTime:'01:59'},now)
  expect(planEnded(a,now,zone)).toBe(true)
  expect(needsReview(a,next,now,zone)).toBe(true)
  expect(dueState(a,now,zone)).toBe('Plazo vencido')
  expect(dueState({...a,deadlineTime:null},now,zone)).not.toBe('Plazo vencido')
  expect(()=>replan(a,next,now,zone)).toThrow()
  replan(a,next,now,zone,true)
  const span=interval(a,zone)!
  expect(span.end-span.start).toBe(120*minute)
  expect([a.deadlineDate,a.status,a.completedAt]).toEqual([next,'pending',null])
})
it('R31 reutiliza el carril y extiende la última actividad',()=>{
  const d=emptyData()
  const items=['17:00 20:00','18:00 20:00','17:00 19:00','19:00 20:00','19:00 21:00'].map((range,i)=>{
    const [startTime,endTime]=range.split(' ')
    return saveActivity(d,{...emptyDraft(day),title:'ABCDE'[i],startTime,endTime},now)
  })
  const [group]=scheduleGroups(items,day,zone)
  expect(group.lanes).toHaveLength(4)
  expect(group.end).toBe(atTime(day,'21:00',zone))
  expect(group.entries.find(e=>e.item.title==='D')!.lane).toBe(group.entries.find(e=>e.item.title==='C')!.lane)
})
it('R36 rechaza cambios concurrentes y preserva la sesión al enviar y restaurar',()=>{
  const d=emptyData()
  const tasks=['Uno','Dos','Tres'].map(title=>saveActivity(d,{...emptyDraft(day),title},now))
  startTimer(d,tasks[0].id,now)
  const snapshot=structuredClone(tasks.slice(0,2))
  tasks[1].title='Cambio'
  expect(()=>applyBatch(d,snapshot,'trash',now+1000)).toThrow()
  expect(tasks[0].deletedAt).toBeNull()
  applyBatch(d,tasks.slice(0,2),'trash',now+1000)
  expect(d.timer).toBeNull()
  expect(tasks[2].deletedAt).toBeNull()
  applyBatch(d,tasks.slice(0,2),'restore',now+2000)
  expect(parseBackup(serialize(d)).data.activities[0].time).toHaveLength(1)
})
it('R37 identifica medianoche, mediodía y noche',()=>{
  expect(['00:00','12:00','23:50'].map(t=>displayTime(t,'12'))).toEqual(['12:00 a. m.','12:00 p. m.','11:50 p. m.'])
})
