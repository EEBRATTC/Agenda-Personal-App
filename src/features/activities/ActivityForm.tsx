import ClockField from '../../shared/components/ClockField'
import { useState, type FormEvent } from 'react'
import { overlaps, saveActivity } from '../../domain/activities'
import { draftSchema, emptyDraft, priorities, priorityLabels, statuses, statusLabels, toDraft, types, typeLabels,
  type Activity, type AgendaData, type Draft } from '../../domain/model'
import Button from '../../shared/components/Button'
import Modal from '../../shared/components/Modal'
import type { Actions } from '../../app/useAgenda'

import ReminderFields from '../reminders/ReminderFields'
import InlineCategory from '../settings/InlineCategory'
import { planIssue, linkTask } from '../../domain/planning'
import { cutSeries, startSeries, materialize } from '../../domain/routines'
import { addDays } from '../../domain/dates'
const input = 'mt-1 min-h-11 w-full rounded-lg border border-control bg-canvas px-3 py-2 text-ink'
type Props = { data: AgendaData; item?: Activity; initial?:Partial<Draft>; blockId?:string; date: string | null; close: () => void; actions: Actions }

export default function ActivityForm({ data, item, initial, blockId, date, close, actions }: Props) {
  const [original] = useState(() => item ? toDraft(item) : {...emptyDraft(date),...initial})
  const [draft, setDraft] = useState(original)
  const [error, setError] = useState('')
  const [discard, setDiscard] = useState(false)
  const [categoryOpen,setCategoryOpen]=useState(false)
  const series=data.series.find(s=>s.id===item?.seriesId)
  const [scope,setScope]=useState('one')
  const [repeat,setRepeat]=useState(Boolean(series))
  const [until,setUntil]=useState(series?.end??'')
  const [invalid,setInvalid]=useState('')
  const conflicts = data.activities.filter(a => a.id !== item?.id && a.id!==(item?.blockId??blockId) && (!item || a.blockId!==item.id) && overlaps(draft,a,data.preferences.zone))
  const dirty = JSON.stringify(original) !== JSON.stringify(draft) || repeat!==Boolean(series) || until!==(series?.end??'') || categoryOpen

  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setInvalid(''); setError('')
    const next = {...draft,[key]:value}
    if (!value && draft[key]) {
      const affected:string[]=[]
      if (key==='plannedDate' || key==='startTime' || key==='endTime') {
        if (key==='plannedDate') {
          if (draft.startTime || draft.allDay) affected.push('inicio o Todo el día')
          next.startTime=null
          next.allDay=false
        }
        if (key!=='endTime' && draft.endTime) {
          affected.push('hora de fin')
          next.endTime=null
        }
        if (draft.endDate) affected.push('fecha de fin prevista')
        next.endDate=undefined
      }
      if (key==='deadlineDate' && draft.deadlineTime) {
        affected.push('hora límite')
        next.deadlineTime=null
      }
      if (key==='plannedDate' || key==='deadlineDate') {
        next.reminders=draft.reminders.filter(r=>(r.reference==='deadline')!==(key==='deadlineDate'))
        const count=draft.reminders.length-next.reminders.length
        if(count) affected.push(count+' recordatorios vinculados')
      }
      if (affected.length && !window.confirm('También se quitarán estos datos. ¿Continuar? '+affected.join(', '))) return
      if (key==='deadlineTime' && draft.reminders.some(r=>r.reference==='deadline')) {
        if (!window.confirm('¿Mantener la hora anterior como referencia de los avisos de límite?')) return
        next.reminders=draft.reminders.map(r=>r.reference==='deadline'?{...r,referenceTime:draft.deadlineTime!}:r)
      }
      if (key==='startTime' && draft.reminders.some(r=>r.reference!=='deadline') &&
          !window.confirm('Los avisos de inicio usarán su hora de referencia. ¿Continuar?')) return
    }
    setDraft(next)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    const form=event.currentTarget as HTMLFormElement
    const focus=(key:string)=>{setInvalid(key);form.querySelector<HTMLElement>('[name="'+key+'"]')?.focus()}
    const parsed = draftSchema.safeParse(draft)
    if (!parsed.success) {
      focus(String(parsed.error.issues[0].path[0]))
      setError(!draft.title.trim() ? 'Escribe un título.' : parsed.error.issues[0].message)
      return
    }
    const issue=planIssue(draft,item,Date.now(),data.preferences.zone,data.preferences.clock)
    if(issue){focus(issue.field);if(!issue.confirm || !window.confirm(issue.message)){setError(issue.message);return}}
    if(draft.status==='done' && item?.status!=='done' && draft.subtasks.some(s=>!s.done) && !window.confirm('Quedan subtareas pendientes. ¿Completar conservando sus marcas?')) return
    const applySeries=!series || scope==='future'
    if(series && scope==='one' && draft.type!=='task'){setError('Para cambiar el tipo, deja de repetir desde este día.');return}
    if(repeat && applySeries && (!draft.plannedDate || draft.deadlineDate || draft.type!=='task' || (until && until<draft.plannedDate))){
      setError('La rutina necesita una tarea con fecha de inicio, sin plazo global y con fin igual o posterior.');return
    }
    const ok = await actions.update(current => {
      const saved=saveActivity(current,parsed.data,Date.now(),item?.id,item,Boolean(issue?.confirm))
      if(blockId) linkTask(current,saved.id,blockId)
      const skipped=series && scope==='future'?cutSeries(current,saved):[]
      if(repeat && applySeries){
        startSeries(current,saved,until||null)
        current.series.at(-1)!.skipped=skipped
        materialize(current,saved.plannedDate!,addDays(saved.plannedDate!,31),Date.now())
      }
    },item?'Cambios guardados':'Actividad creada')
    if (ok) close()
    else setError('No se guardaron los cambios. Conservamos lo que escribiste.')
  }

  const requestClose = () => { if (!actions.busy) { if (dirty) setDiscard(true); else close() } }

  return (
    <Modal fixedActions title={item ? 'Editar actividad' : 'Nueva actividad'} close={requestClose}>
      <form className="editor-form" onSubmit={e=>{if(categoryOpen){e.preventDefault();return}void save(e)}}><div className="editor-fields space-y-5">
        <label className="block text-sm">Título
          <input name="title" data-initial-focus required maxLength={120} className={input} value={draft.title} onChange={e => field('title',e.target.value)} />
        </label>
        <label className="block text-sm">Descripción
          <textarea rows={3} maxLength={4000} className={input} value={draft.description} onChange={e => field('description',e.target.value)} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Tipo<select aria-label="Tipo" className={input} value={draft.type} onChange={e => field('type',e.target.value as Draft['type'])}>{types.map(v => <option key={v} value={v}>{typeLabels[v]}</option>)}</select></label>
          <label className="text-sm">Estado<select aria-label="Estado" className={input} value={draft.status} onChange={e => field('status',e.target.value as Draft['status'])}>{statuses.map(v => <option key={v} value={v}>{statusLabels[v]}</option>)}</select></label>
          <label className="text-sm">Prioridad<select aria-label="Prioridad" className={input} value={draft.priority} onChange={e => field('priority',e.target.value as Draft['priority'])}>{priorities.map(v => <option key={v} value={v}>{priorityLabels[v]}</option>)}</select></label>
          <label className="text-sm">Categoría<select aria-label="Categoría" className={input} value={draft.categoryId ?? ''} onChange={e => field('categoryId',e.target.value || null)}><option value="">Sin categoría</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <div className="sm:col-span-2"><Button variant="secondary" onClick={()=>setCategoryOpen(true)}>+ Nueva categoría</Button>
          {categoryOpen && <InlineCategory actions={actions} finish={id=>{setCategoryOpen(false);if(id)field('categoryId',id)}}/>}</div>
          <p className="sm:col-span-2 text-sm text-accent">{draft.type==='task'?'✓ Tarea · planifica el trabajo y marca su cumplimiento.':draft.type==='event'?'◇ Evento · reserva una fecha y configura avisos.':'▤ Bloque · reserva una franja y vincula tareas desde Horario.'}</p>
        </div>
        <fieldset className="temporal-group">
          <legend>Inicio planificado</legend>
          <p>{draft.type==='task'?'Fecha opcional. Se necesita para asignar horario, día completo, rutina o aviso de inicio.':'Fecha obligatoria para situar la actividad en la agenda.'} {draft.type==='block'?'Indica inicio y fin o marca Todo el día.':'Hora opcional si no indicas fin.'}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Fecha planificada<input name="plannedDate" aria-invalid={invalid==='plannedDate'} type="date" className={input} value={draft.plannedDate ?? ''} onChange={e => field('plannedDate',e.target.value || null)} /></label>
            <label className="text-sm">Hora de inicio<ClockField label="Hora de inicio" clock={data.preferences.clock}  disabled={draft.allDay} className={input} value={draft.startTime ?? ''} change={value=>field('startTime',value || null)}/></label>
          </div>
        </fieldset>
        <fieldset className="temporal-group">
          <legend>Plazo de entrega</legend>
          <p>Opcional. Solo este límite determina el vencimiento. La hora requiere fecha. Si omites la hora, dispones de todo ese día.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Fecha límite<input type="date" className={input} value={draft.deadlineDate ?? ''} onChange={e => field('deadlineDate',e.target.value || null)} /></label>
            <label className="text-sm">Hora límite<ClockField label="Hora límite" clock={data.preferences.clock} name="deadlineTime"  className={input} value={draft.deadlineTime ?? ''} change={value=>field('deadlineTime',value || null)}/>{draft.deadlineTime&&!draft.deadlineDate&&<span className="text-danger">Selecciona una fecha límite para esa hora.</span>}</label>
          </div>
        </fieldset>
        <fieldset className="temporal-group">
          <legend>Fin previsto</legend>
          <p>Indica cuándo esperas terminar de trabajar. Requiere inicio y hora de fin. Deja la fecha vacía para el mismo día o elige una posterior para cruzar medianoche.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Fecha de fin prevista<input name="endDate" type="date" disabled={draft.allDay} className={input} value={draft.endDate??''} onChange={e=>field('endDate',e.target.value||undefined)}/>{draft.endDate && <button type="button" className="text-accent" onClick={()=>field('endDate',undefined)}>Quitar fecha final</button>}</label>
            <label className="text-sm">Hora de fin prevista<ClockField label="Hora de fin" clock={data.preferences.clock} name="endTime"  disabled={draft.allDay} className={input} value={draft.endTime ?? ''} change={value=>field('endTime',value || null)}/></label>
          </div>
        </fieldset>
        <fieldset className="temporal-group">
          <legend>Duración estimada</legend>
          <p>Opcional. Estima el esfuerzo en minutos, independientemente del horario.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Duración estimada (min)<input type="number" min={1} max={1440} className={input} value={draft.estimateMinutes ?? ''} onChange={e => field('estimateMinutes',e.target.value ? Number(e.target.value) : null)} /></label>
          </div>
        </fieldset>
        <label className="inline-flex w-fit min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-accent" checked={draft.allDay}
          onChange={e => {
            const checked=e.target.checked
            if(checked && (draft.startTime||draft.endTime) && !window.confirm('¿Quitar inicio y fin? Los avisos de inicio usarán su hora de referencia. El plazo se conserva.'))return
            setDraft(current=>({...current,allDay:checked,endDate:undefined,startTime:null,endTime:null}))
          }} /> Todo el día</label>
        {conflicts.length > 0 && <p role="status" className="rounded-lg bg-warning/10 p-3 text-sm text-warning">Coincide con {conflicts.map(a => a.title).join(', ')}. Puedes guardar igualmente.</p>}
        <fieldset className="space-y-2 border-t border-line pt-3">
          <legend className="pr-2 text-sm font-semibold">Subtareas</legend>
          {draft.subtasks.map((s, i) => (
            <div className="flex items-center gap-2" key={s.id}>
              <input type="checkbox" className="size-5 shrink-0 accent-accent" aria-label={`Completar subtarea ${i + 1}`} checked={s.done}
                onChange={e => field('subtasks', draft.subtasks.map(v => v.id === s.id ? { ...v, done: e.target.checked } : v))} />
              <input required maxLength={120} className={input} aria-label={`Subtarea ${i + 1}`} value={s.title}
                onChange={e => field('subtasks',draft.subtasks.map(v => v.id === s.id ? { ...v, title: e.target.value } : v))} />
              <Button variant="secondary" aria-label={`Quitar subtarea ${i + 1}`} onClick={() => field('subtasks',draft.subtasks.filter(v => v.id !== s.id))}>×</Button>
            </div>
          ))}
          <Button variant="secondary" onClick={() => field('subtasks',[...draft.subtasks,{ id: crypto.randomUUID(), title: '', done: false }])}>Añadir subtarea</Button>
        </fieldset>
        <ReminderFields original={original} draft={draft} prefs={data.preferences} change={v=>field('reminders',v)}/>
        {(draft.type==='task'||series) && <fieldset className="space-y-2"><legend>Rutina diaria</legend>
          {series && <label>Aplicar cambios<select className="field" value={scope} onChange={e=>setScope(e.target.value)}><option value="one">Solo este día</option><option value="future">Desde este día en adelante</option></select></label>}
          <label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" disabled={Boolean(series)&&scope==='one'} checked={repeat} onChange={e=>setRepeat(e.target.checked)}/>Repetir diariamente</label>
          {repeat && <><label className="block">Último día (opcional)<input type="date" className="field" disabled={Boolean(series)&&scope==='one'} value={until} onChange={e=>setUntil(e.target.value)}/></label><p className="text-sm text-muted">La fecha planificada inicia la serie. Cada día tiene su propio cumplimiento. Para repetir, quita explícitamente cualquier plazo global.</p></>}
        </fieldset>}
        {invalid==='plannedDate' && <p className="text-warning">Revisa la fecha planificada.</p>}
        </div>
        {discard && <Modal confirmation title="¿Descartar los cambios sin guardar?" close={()=>setDiscard(false)}>
          <div className="flex flex-wrap gap-2"><Button data-initial-focus onClick={()=>setDiscard(false)}>Continuar edición</Button>
          <Button variant="danger" onClick={close}>Descartar cambios</Button></div>
        </Modal>}
        <div className="editor-actions flex flex-wrap gap-2">{(error || actions.error) && <p role="alert" className="w-full text-sm text-danger">{actions.error || error}</p>}<Button type="submit" disabled={actions.busy}>Guardar actividad</Button>
          <Button variant="secondary" onClick={requestClose}>Cerrar formulario</Button></div>
      </form>
    </Modal>
  )
}
