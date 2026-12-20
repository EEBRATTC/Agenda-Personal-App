import { useState, type FormEvent } from 'react'
import { overlaps, saveActivity } from '../../domain/activities'
import { draftSchema, emptyDraft, offsets, priorities, priorityLabels, statuses, statusLabels, toDraft, types, typeLabels,
  type Activity, type AgendaData, type Draft } from '../../domain/model'
import Button from '../../shared/components/Button'
import Modal from '../../shared/components/Modal'
import type { Actions } from '../../app/useAgenda'

const offsetLabels = ['En el momento', '5 minutos antes', '15 minutos antes', '30 minutos antes', '1 hora antes', '1 día antes']
const input = 'mt-1 min-h-11 w-full rounded-lg border border-control bg-canvas px-3 py-2 text-ink'
type Props = { data: AgendaData; item?: Activity; date: string | null; close: () => void; actions: Actions }

export default function ActivityForm({ data, item, date, close, actions }: Props) {
  const [original] = useState(() => item ? toDraft(item) : emptyDraft(date))
  const [draft, setDraft] = useState(original)
  const [error, setError] = useState('')
  const [discard, setDiscard] = useState(false)
  const conflicts = data.activities.filter(a => a.id !== item?.id && overlaps(draft,a))
  const dirty = JSON.stringify(original) !== JSON.stringify(draft)

  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setError('')
    setDraft(current => ({ ...current, [key]: value }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    const parsed = draftSchema.safeParse(draft)
    if (!parsed.success) {
      setError(!draft.title.trim() ? 'Escribe un título.' : parsed.error.issues[0].message)
      return
    }
    const ok = await actions.update(current => saveActivity(current, parsed.data, Date.now(), item?.id, item), item ? 'Cambios guardados' : 'Actividad creada')
    if (ok) close()
    else setError('No se guardaron los cambios. Conservamos lo que escribiste.')
  }

  const requestClose = () => { if (!actions.busy) { if (dirty) setDiscard(true); else close() } }

  return (
    <Modal title={item ? 'Editar actividad' : 'Nueva actividad'} close={requestClose}>
      <form className="space-y-5" onSubmit={save}>
        <label className="block text-sm">Título
          <input data-initial-focus required maxLength={120} className={input} value={draft.title} onChange={e => field('title',e.target.value)} />
        </label>
        <label className="block text-sm">Descripción
          <textarea rows={3} maxLength={4000} className={input} value={draft.description} onChange={e => field('description',e.target.value)} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Tipo<select aria-label="Tipo" className={input} value={draft.type} onChange={e => field('type',e.target.value as Draft['type'])}>{types.map(v => <option key={v} value={v}>{typeLabels[v]}</option>)}</select></label>
          <label className="text-sm">Estado<select aria-label="Estado" className={input} value={draft.status} onChange={e => field('status',e.target.value as Draft['status'])}>{statuses.map(v => <option key={v} value={v}>{statusLabels[v]}</option>)}</select></label>
          <label className="text-sm">Prioridad<select aria-label="Prioridad" className={input} value={draft.priority} onChange={e => field('priority',e.target.value as Draft['priority'])}>{priorities.map(v => <option key={v} value={v}>{priorityLabels[v]}</option>)}</select></label>
          <label className="text-sm">Categoría<select aria-label="Categoría" className={input} value={draft.categoryId ?? ''} onChange={e => field('categoryId',e.target.value || null)}><option value="">Sin categoría</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="text-sm">Fecha planificada<input type="date" className={input} value={draft.plannedDate ?? ''} onChange={e => field('plannedDate',e.target.value || null)} /></label>
          <label className="text-sm">Fecha límite<input type="date" className={input} value={draft.deadlineDate ?? ''} onChange={e => field('deadlineDate',e.target.value || null)} /></label>
          <label className="text-sm">Hora de inicio<input type="time" disabled={draft.allDay} className={input} value={draft.startTime ?? ''} onChange={e => field('startTime',e.target.value || null)} /></label>
          <label className="text-sm">Hora de fin<input type="time" disabled={draft.allDay} className={input} value={draft.endTime ?? ''} onChange={e => field('endTime',e.target.value || null)} /></label>
          <label className="text-sm">Hora límite<input type="time" className={input} value={draft.deadlineTime ?? ''} onChange={e => field('deadlineTime',e.target.value || null)} /></label>
          <label className="text-sm">Duración estimada (min)<input type="number" min={1} max={1440} className={input} value={draft.estimateMinutes ?? ''} onChange={e => field('estimateMinutes',e.target.value ? Number(e.target.value) : null)} /></label>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-accent" checked={draft.allDay}
          onChange={e => setDraft(current => ({ ...current, allDay: e.target.checked, startTime: null, endTime: null }))} /> Todo el día</label>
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
        <fieldset className="space-y-2 border-t border-line pt-3">
          <legend className="pr-2 text-sm font-semibold">Recordatorios</legend>
          <p className="text-sm text-muted">Si la actividad no tiene hora, se toma como referencia las 09:00.</p>
          {draft.reminders.map((r,i) => <div key={r.id} className="flex flex-wrap items-center gap-2">
            <select className="min-h-11 rounded-lg border border-control bg-canvas px-3" aria-label={`Anticipación ${i + 1}`} value={r.offset}
              onChange={e => field('reminders',draft.reminders.map(v => v.id === r.id ? { ...v, offset: Number(e.target.value) as typeof offsets[number] } : v))}>
              {offsets.map((o,j) => <option key={o} value={o} disabled={o !== r.offset && draft.reminders.some(other => other.offset === o)}>{offsetLabels[j]}</option>)}</select>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="accent-accent" checked={r.important}
              onChange={e => field('reminders',draft.reminders.map(v => v.id === r.id ? { ...v, important: e.target.checked } : v))} /> Importante</label>
            <Button variant="secondary" aria-label={`Quitar recordatorio ${i + 1}`} onClick={() => field('reminders',draft.reminders.filter(v => v.id !== r.id))}>×</Button>
          </div>)}
          <Button variant="secondary" disabled={draft.reminders.length >= offsets.length} onClick={() => {
            const offset = offsets.find(o => !draft.reminders.some(r => r.offset === o))
            if (offset !== undefined) field('reminders',[...draft.reminders,{ id: crypto.randomUUID(), offset, important: false, snoozedUntil: null, confirmedAt: null }])
          }}>Añadir recordatorio</Button>
        </fieldset>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {discard && <div className="space-y-2 rounded-lg border border-warning/40 p-3" role="alert">
          <p>¿Descartar los cambios sin guardar?</p>
          <div className="flex flex-wrap gap-2"><Button variant="danger" onClick={close}>Descartar cambios</Button>
            <Button variant="secondary" onClick={() => setDiscard(false)}>Continuar edición</Button></div>
        </div>}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={actions.busy}>Guardar actividad</Button>
          <Button variant="secondary" onClick={requestClose}>Cerrar formulario</Button></div>
      </form>
    </Modal>
  )
}
