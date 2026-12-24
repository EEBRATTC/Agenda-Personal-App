import { describe,it,expect } from 'vitest'
import { atTime,minute } from '../src/domain/dates'
import { emptyDraft,emptyData,dataSchema } from '../src/domain/model'
import { changeStatus,maintain,needsReview,overlaps,replan,saveActivity,startTimer,stats,timeFor } from '../src/domain/activities'
import { interval,occupies,scheduleGroups } from '../src/domain/intervals'
import { linkTask,outsideBlock } from '../src/domain/planning'
import { materialize,startSeries } from '../src/domain/routines'
import { changeRecord } from '../src/domain/timeRecords'
import { parseBackup,serialize } from '../src/data/backup'

const day='2026-12-22',next='2026-12-23',zone='America/Bogota'
const base={...emptyDraft(day),title:'Taller ficticio',startTime:'23:50',endDate:next,endTime:'00:51'}
const now=atTime(day,'12:00',zone)
describe('intervalos de planificación',()=>{
  it('61 minutos en dos jornadas con una sola identidad y un solo progreso',()=>{
    const d=emptyData(),a=saveActivity(d,base,now)
    const span=interval(a,zone)!
    expect(span.end-span.start).toBe(61*minute)
    expect([day,next].map(date=>occupies(a,date))).toEqual([true,true])
    expect([day,next].map(date=>stats(d,date,now).planned)).toEqual([1,0])
    expect(()=>saveActivity(d,{...base,endDate:undefined},now)).toThrow(/posterior/)
    expect(()=>saveActivity(d,{...base,endDate:'2026-12-21'},now)).toThrow()
    expect(occupies({...a,endTime:'00:00'},next)).toBe(false)
  })
  it('reprogramación y ocurrencias conservan el desplazamiento de fin',()=>{
    const d=emptyData(),a=saveActivity(d,base,now)
    startSeries(d,a,null);materialize(d,day,next,now)
    expect(d.activities[1].endDate).toBe('2026-12-24')
    replan(a,'2027-01-01',now);expect(a.endDate).toBe('2027-01-02')
  })
  it('carriles y conflictos distinguen contigüidad, simultáneos y solape nocturno',()=>{
    const d=emptyData()
    const tasks=[['16:50','17:00'],['16:53','16:59'],['16:54','16:58'],['17:00','17:10']].map(([startTime,endTime])=>saveActivity(d,{...emptyDraft(day),title:'Prueba',startTime,endTime},now))
    expect(scheduleGroups(tasks,day,zone).map(g=>g.lanes.length)).toEqual([3,1])
    expect(overlaps(tasks[0],tasks[1],zone)).toBe(true)
    expect(overlaps(tasks[0],tasks[3],zone)).toBe(false)
    const block=saveActivity(d,{...base,type:'block'},now)
    const task=saveActivity(d,{...emptyDraft(next),title:'Paso',startTime:'00:10',endTime:'00:20'},now)
    expect(overlaps(block,task,zone)).toBe(true)
    linkTask(d,task.id,block.id);expect(outsideBlock(task,block)).toBe(false)
  })
  it('un fin planificado en el siguiente día advierte de un límite anterior',()=>{
    expect(()=>saveActivity(emptyData(),{...base,deadlineDate:day},now)).toThrow(/límite/)
  })
})
describe('tiempo y decisiones',()=>{
  it('registros manuales con segundos, con y sin inicio, restauración y borrado individual',()=>{
    const d=emptyData(),a=saveActivity(d,base,now)
    const r={kind:'manual' as const,id:crypto.randomUUID(),seconds:75,day,start:atTime(day,'23:59',zone)}
    changeRecord(a,undefined,r,now)
    changeRecord(a,undefined,{kind:'manual',id:crypto.randomUUID(),day,seconds:7},now)
    expect(timeFor(d,a,now,day)).toBe(67000);expect(timeFor(d,a,now,next)).toBe(15000)
    startTimer(d,a.id,now)
    changeRecord(a,r,null,now)
    expect(d.timer?.activityId).toBe(a.id)
    expect(parseBackup(serialize(d)).data.activities[0].time).toHaveLength(1)
    changeStatus(d,a.id,'paused',now+1000)
    changeRecord(a,a.time[1],null,now+1000)
    expect(timeFor(d,a,now+1000)).toBe(7000)
    expect(()=>changeRecord(a,r,null,now)).toThrow(/cambió/)
    a.time.push({...r,seconds:0});expect(dataSchema.safeParse(d).success).toBe(false)
  })
  it('lectura de minutos históricos y de respaldo V0.1.1',()=>{
    const d=emptyData(),a=saveActivity(d,base,now)
    a.time.push({id:crypto.randomUUID(),kind:'manual',day,minutes:15})
    const raw=JSON.parse(serialize(d));raw.version=2;delete raw.data.preferences.sound;delete raw.data.activities[0].endDate
    raw.data.activities[0].endTime='23:59'
    const loaded=parseBackup(JSON.stringify(raw)).data
    expect(timeFor(loaded,loaded.activities[0],now)).toBe(15*minute)
    expect(loaded.preferences.sound).toBe(false)
  })
  it('mantener no vuelve a preguntar hoy y Mover no arrastra un intervalo en curso',()=>{
    const d=emptyData(),a=saveActivity(d,base,now),b=saveActivity(d,{...emptyDraft(day),title:'Decidir'},now)
    expect(needsReview(a,next)).toBe(false);expect(needsReview(b,next)).toBe(true)
    b.reviewed={day:next,plan:day};expect(needsReview(b,next)).toBe(false)
    expect(needsReview(b,'2026-12-24')).toBe(true)
    d.preferences.missed='move';maintain(d,atTime(next,'00:15',zone));expect(a.plannedDate).toBe(day)
  })
  it('Mover traslada un turno anterior completo y respeta el plazo al validar su nuevo fin',()=>{
    const data = emptyData()
    const past = { ...base, plannedDate:'2026-12-18', endDate:'2026-12-19' }
    const movable = saveActivity(data,past,now)
    const limited = saveActivity(data,{...past,deadlineDate:day},now)
    data.preferences.missed = 'move'
    maintain(data,now)
    expect([movable.plannedDate,movable.endDate]).toEqual([day,next])
    expect([limited.plannedDate,limited.endDate]).toEqual([past.plannedDate,past.endDate])
  })
})
