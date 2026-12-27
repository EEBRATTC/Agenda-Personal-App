import {describe,it,expect} from 'vitest'
import {parseBackup,serialize} from '../src/data/backup'
import {atTime,dayMs,normalizeHour} from '../src/domain/dates'
import {changeStatus,dueState,maintain,planEnded,saveActivity,stats} from '../src/domain/activities'
import {changeEntry,chronological,resolveQuick,saveNote,saveQuick} from '../src/domain/entries'
import {emptyData,emptyDraft} from '../src/domain/model'

const date='2026-12-23', zone='America/Bogota'
const now=atTime(date,'15:30',zone)
const quick={title:'Llamar',referenceDate:null,description:''}

describe('R39 y R40 · entrega y planificación',()=>{
  it('distingue fin previsto, vigencia y vencimiento de un turno nocturno',()=>{
    const data=emptyData()
    const a=saveActivity(data,{...emptyDraft('2026-12-22'),title:'Turno',startTime:'23:50',endDate:date,endTime:'01:50',deadlineDate:date,deadlineTime:'18:00'},now)
    expect(planEnded(a,now,zone)).toBe(true)
    expect(dueState(a,now,zone)).toBe('Vence hoy')
    expect(dueState(a,atTime(date,'18:01',zone),zone)).toBe('Plazo vencido')
    expect(a.status).toBe('pending')
    changeStatus(data,a.id,'done',now)
    expect(dueState(a,now+dayMs,zone)).toBe('Completada en plazo')
    changeStatus(data,a.id,'pending',now)
    changeStatus(data,a.id,'done',now+dayMs)
    expect(dueState(a,now+dayMs,zone)).toBe('Completada fuera de plazo')
  })
  it('sin hora límite incluye el día completo y sin plazo no hay vencimiento',()=>{
    const data=emptyData()
    const a=saveActivity(data,{...emptyDraft(null),title:'Prueba'},now)
    expect(dueState(a,now,zone)).toBeNull()
    a.deadlineDate=date
    expect(dueState(a,atTime(date,'23:59',zone),zone)).toBe('Vence hoy')
    expect(dueState(a,atTime('2026-12-24','00:00',zone),zone)).toBe('Plazo vencido')
  })
})
describe('R41 · hora abreviada',()=>{
  it('normaliza periodos y rechaza minutos incompletos',()=>{
    expect(['1','12','3:30'].map(value=>normalizeHour(value,'12','pm'))).toEqual(['13:00','12:00','15:30'])
    expect(['1','12'].map(value=>normalizeHour(value,'12','am'))).toEqual(['01:00','00:00'])
    expect(['0','13','3:','3:9','2:60','-1'].map(value=>normalizeHour(value,'12','am'))).toEqual(Array(6).fill(null))
    expect(normalizeHour('23','24','am')).toBe('23:00')
    expect(normalizeHour('24','24','pm')).toBeNull()
  })
})
describe('R42 y R43 · identidad, papelera y respaldo',()=>{
  it('mantiene fecha, posición y cumplimiento incluso con empates de creación',()=>{
    const d=emptyData()
    const first=saveQuick(d,quick,now)
    const second=saveQuick(d,{...quick,title:'Otro'},now)
    const third=saveQuick(d,{...quick,title:'Final'},now+10)
    const order=[first.id,second.id,third.id]
    resolveQuick(d,first,now+20)
    expect(first.completedAt).toBe(now+20)
    saveQuick(d,{...quick,referenceDate:'2025-01-01'},now+30,first)
    changeEntry(d,first,'trash',now+40)
    changeEntry(d,first,'restore',now+50)
    const restored=parseBackup(serialize(d)).data
    expect(chronological(restored.quickItems).map(i=>i.id)).toEqual(order)
    expect(restored.quickItems[0]).toMatchObject({createdAt:now,completedAt:now+20,referenceDate:'2025-01-01'})
    resolveQuick(d,first,now+60)
    expect(first.completedAt).toBeNull()
    expect(first.createdAt).toBe(now)
    expect(chronological(d.quickItems).map(i=>i.id)).toEqual(order)
    expect(stats(d,date,now).planned).toBe(0)
  })
  it('conserva categorías independientes y rechaza ediciones antiguas y contenido vacío',()=>{
    const d=emptyData()
    const fields={title:'',content:'Uno\nDos',categoryId:null}
    expect(()=>saveNote(d,{...fields,content:' '},'Ideas',now)).toThrow()
    expect(()=>saveQuick(d,{...quick,title:' '},now)).toThrow()
    const note=saveNote(d,fields,'Ideas',now)
    const snapshot=structuredClone(note)
    saveNote(d,{...fields,title:'Texto'},'ideas',now+2,note)
    expect(()=>saveNote(d,fields,'',now+3,snapshot)).toThrow(/pestaña/)
    expect(d.noteCategories).toHaveLength(1)
    expect(d.categories).toHaveLength(0)
    expect(d.activities).toHaveLength(0)
    expect(parseBackup(serialize(d)).data.notes[0]).toEqual(note)
    d.noteCategories=[]
    expect(()=>parseBackup(serialize(d))).toThrow()
  })
  it('aplica el límite de treinta días a ambas colecciones',()=>{
    const d=emptyData()
    const note=saveNote(d,{title:'',content:'Texto',categoryId:null},'',now)
    const item=saveQuick(d,quick,now)
    for(const entry of [note,item])changeEntry(d,entry,'trash',now)
    maintain(d,now+29*dayMs)
    expect(d.notes).toHaveLength(1)
    expect(()=>changeEntry(d,item,'restore',now+30*dayMs)).toThrow()
    maintain(d,now+30*dayMs)
    expect([...d.notes,...d.quickItems]).toHaveLength(0)
  })
  it('migra versiones anteriores y exige las colecciones del formato 4',()=>{
    const file=JSON.parse(serialize(emptyData()))
    delete file.data.quickItems
    delete file.data.notes
    delete file.data.noteCategories
    expect(()=>parseBackup(JSON.stringify(file))).toThrow()
    for(const version of [1,2,3]){
      const result=parseBackup(JSON.stringify({...file,version}))
      expect(result.data).toMatchObject({quickItems:[],notes:[],noteCategories:[]})
    }
  })
})
