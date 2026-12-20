import { describe, expect, it } from 'vitest'
import { changeStatus, duplicate, expiresAt, maintain, overlaps, replan, restoreActivity, saveActivity, startTimer, stats, stopTimer, timeFor, trash } from '../src/domain/activities'
import { addDays, atTime, dayMs, localDate, minute } from '../src/domain/dates'
import { emptyData, emptyDraft } from '../src/domain/model'
import { remindersFor } from '../src/domain/reminders'
import { parseBackup, serialize } from '../src/data/backup'

const day = '2027-02-03'
const now = atTime(day,'09:00','America/Bogota')
const create = (data = emptyData()) => saveActivity(data,{...emptyDraft(day),title:'Actividad de prueba'},now)

describe('actividades', () => {
  it('crea por título y permite tareas sin fecha', () => {
    expect(saveActivity(emptyData(),{...emptyDraft(),title:' Prueba '},now)).toMatchObject({title:'Prueba',plannedDate:null})
  })
  it('rechaza títulos vacíos, eventos sin fecha e intervalos inválidos', () => {
    expect(()=>saveActivity(emptyData(),{...emptyDraft(),title:'   '},now)).toThrow()
    expect(()=>saveActivity(emptyData(),{...emptyDraft(),title:'Evento',type:'event'},now)).toThrow()
    expect(()=>saveActivity(emptyData(),{...emptyDraft(day),title:'Evento',startTime:'14:00',endTime:'13:00'},now)).toThrow()
    expect(()=>saveActivity(emptyData(),{...emptyDraft('2027-02-30'),title:'Fecha imposible'},now)).toThrow()
  })
  it('edita sin perder la fecha límite y avisa de concurrencia', () => {
    const data=emptyData(),a=create(data),previous=structuredClone(a)
    const edited=saveActivity(data,{...a,title:'Editada',startTime:'09:00',endTime:'10:00',deadlineDate:'2027-02-08'},now+1,a.id,previous)
    replan(edited,addDays(day,1),now+2)
    expect(edited).toMatchObject({title:'Editada',plannedDate:'2027-02-04',deadlineDate:'2027-02-08'})
    expect(()=>saveActivity(data,previous,now+3,a.id,previous)).toThrow(/otra pestaña/)
  })
  it('completa, reabre y cancela con fechas coherentes', () => {
    const data=emptyData(),a=create(data)
    changeStatus(data,a.id,'done',now+1)
    expect(a.completedAt).toBe(now+1)
    changeStatus(data,a.id,'pending',now+2)
    expect(a.completedAt).toBeNull()
    changeStatus(data,a.id,'cancelled',now+3)
    expect(a.cancelledAt).toBe(now+3)
  })
  it('duplica subtareas sin reutilizar IDs ni progreso', () => {
    const data=emptyData(),a=create(data)
    a.subtasks.push({id:crypto.randomUUID(),title:'Parte',done:true})
    const copy=duplicate(data,a.id,now+1)
    expect(copy.id).not.toBe(a.id)
    expect(copy.subtasks[0]).toMatchObject({title:'Parte',done:false})
    expect(copy.subtasks[0].id).not.toBe(a.subtasks[0].id)
  })
  it('detecta horarios simultáneos y deja contiguos sin conflicto', () => {
    const data=emptyData()
    const a=saveActivity(data,{...emptyDraft(day),title:'Evento',type:'event',startTime:'09:00',endTime:'10:00'},now)
    expect(overlaps({...a,startTime:'09:30',endTime:'11:00'},a)).toBe(true)
    expect(overlaps({...a,startTime:'10:00',endTime:'11:00'},a)).toBe(false)
  })
  it('conserva eliminadas hasta el límite y purga solo las expiradas', () => {
    const data=emptyData(), a=create(data), b=create(data)
    trash(data,a.id,now);trash(data,b.id,now+dayMs)
    restoreActivity(data,b.id,now+dayMs)
    maintain(data,expiresAt(a)-1)
    expect(data.activities).toHaveLength(2)
    maintain(data,expiresAt(a))
    expect(data.activities.map(x=>x.id)).toEqual([b.id])
  })
  it('mueve planes pasados al día disponible una vez y conserva plazos', () => {
    const data=emptyData(), a=create(data)
    a.deadlineDate=day;data.preferences.missed='move'
    maintain(data,now+3*dayMs);maintain(data,now+3*dayMs)
    expect(a.plannedDate).toBe(addDays(day,3))
    expect(a.deadlineDate).toBe(day)
  })
})

describe('fechas, progreso y tiempo', () => {
  it('respeta medianoche en Bogotá y saltos de horario', () => {
    expect(localDate(Date.parse('2027-02-04T04:59:00Z'),'America/Bogota')).toBe(day)
    expect(localDate(Date.parse('2027-02-04T05:00:00Z'),'America/Bogota')).toBe(addDays(day,1))
    expect(new Date(atTime('2025-03-09','02:30','America/New_York')).toISOString()).toBe('2025-03-09T07:30:00.000Z')
    expect(new Date(atTime('2025-11-02','01:30','America/New_York')).toISOString()).toBe('2025-11-02T05:30:00.000Z')
  })
  it('calcula 0 para un día vacío y excluye canceladas y eliminadas', () => {
    const data=emptyData()
    expect(stats(data,day,now).percent).toBe(0)
    const a=create(data),b=create(data),c=create(data)
    changeStatus(data,a.id,'done',now);changeStatus(data,b.id,'cancelled',now);trash(data,c.id,now)
    expect(stats(data,day,now)).toMatchObject({planned:1,done:1,percent:100})
  })
  it('solo mantiene un cronómetro, registra pausas y finaliza al completar', () => {
    const data=emptyData(),a=create(data),b=create(data)
    startTimer(data,a.id,now)
    expect(()=>startTimer(data,b.id,now+minute)).toThrow(/otro cronómetro/)
    startTimer(data,b.id,now+minute,a.id)
    expect(a.status).toBe('paused')
    expect(timeFor(data,a,now+minute)).toBe(minute)
    stopTimer(data,now+2*minute)
    startTimer(data,b.id,now+3*minute)
    changeStatus(data,b.id,'done',now+4*minute)
    expect(data.timer).toBeNull()
    expect(timeFor(data,b,now+4*minute)).toBe(2*minute)
  })
  it('distribuye minutos manuales y sesiones entre días', () => {
    const data=emptyData(),a=create(data)
    a.time.push({kind:'manual',id:crypto.randomUUID(),day,minutes:22})
    const start=atTime(day,'23:58',data.preferences.zone)
    startTimer(data,a.id,start)
    stopTimer(data,start+5*minute)
    expect(timeFor(data,a,start+5*minute,day)).toBe(24*minute)
    expect(timeFor(data,a,start+5*minute,addDays(day,1))).toBe(3*minute)
  })
})

describe('avisos y respaldo', () => {
  it('recupera un aviso vencido una sola vez, permite posponer y confirmar sin completar', () => {
    const data=emptyData(),a=create(data)
    a.startTime='09:00'
    const r={id:crypto.randomUUID(),offset:5 as const,important:true,snoozedUntil:null,confirmedAt:null}
    a.reminders.push(r)
    expect(remindersFor(data,now).map(n=>n.state)).toEqual(['Pendiente'])
    a.reminders[0].snoozedUntil=now+minute
    expect(remindersFor(data,now)[0].state).toBe('Programado')
    expect(remindersFor(data,now+minute)[0].state).toBe('Pendiente')
    a.reminders[0].confirmedAt=now+minute
    expect(remindersFor(data,now+minute)[0].state).toBe('Confirmado')
    expect(a.status).toBe('pending')
    a.reminders[0].confirmedAt=null
    changeStatus(data,a.id,'done',now+minute)
    expect(remindersFor(data,now+minute)[0].state).toBe('Archivado')
  })
  it('valida versión, tipos, IDs duplicados y relaciones', () => {
    const data=emptyData(),a=create(data)
    expect(parseBackup(serialize(data,now)).data).toEqual(data)
    expect(()=>parseBackup('{"version":2}')).toThrow(/inválido/)
    a.categoryId=crypto.randomUUID()
    expect(()=>parseBackup(serialize(data,now))).toThrow(/inválido/)
    a.categoryId=null;data.activities.push(a)
    expect(()=>parseBackup(serialize(data,now))).toThrow(/inválido/)
  })
})
