import { useState, type FormEvent } from 'react'
import { getActivity, timeFor } from '../../domain/activities'
import { displayDate, duration } from '../../domain/dates'
import type { Activity, AgendaData } from '../../domain/model'
import type { Actions } from '../../app/useAgenda'
import Button from '../../shared/components/Button'
import Modal from '../../shared/components/Modal'

export default function TimeDialog({ item, data, now, today, actions, close }: {
  item: Activity; data: AgendaData; now: number; today: string; actions: Actions; close: () => void
}) {
  const [day,setDay] = useState(today)
  const [minutes,setMinutes] = useState('')
  const [id,setId] = useState<string>()
  const [error,setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = Number(minutes)
    if (!Number.isInteger(value) || value < 1 || value > 1440 || !day) { setError('Indica una fecha y entre 1 y 1440 minutos.'); return }
    const ok = await actions.update(d => {
      const a = getActivity(d,item.id)
      if (a.deletedAt !== null) throw new Error('Restaura la actividad primero.')
      if (id && !a.time.some(t=>t.kind==='manual'&&t.id===id)) throw new Error('El registro cambió en otra pestaña.')
      a.time = a.time.filter(t=>t.id!==id)
      a.time.push({ kind:'manual', id:id ?? crypto.randomUUID(), day, minutes:value })
      a.updatedAt = Date.now()
    },id ? 'Registro corregido' : 'Tiempo registrado')
    if (ok) {setId(undefined);setMinutes('');setError('')}
    else setError('No se pudo guardar el registro.')
  }
  return <Modal title="Registros de tiempo" close={close}>
    <p className="font-semibold wrap-anywhere">{item.title}</p>
    <p className="mb-4 text-sm text-muted">Tiempo acumulado {duration(timeFor(data,item,now))}</p>
    <ul className="mb-5 divide-y divide-line">
      {item.time.map(t=><li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={t.id}>
        <span>{t.kind==='manual' ? `${displayDate(t.day)} · ${t.minutes} min` : `Cronómetro · ${new Intl.DateTimeFormat('es-CO',{ timeZone:data.preferences.zone, dateStyle:'short',timeStyle:'short' }).format(t.start)} · ${duration(t.end-t.start)}`}</span>
        {t.kind==='manual' && <Button variant="secondary" onClick={()=>{setId(t.id);setDay(t.day);setMinutes(String(t.minutes))}}>Corregir</Button>}
      </li>)}
    </ul>
    <form onSubmit={submit} className="space-y-3">
      <h3 className="font-semibold">{id ? 'Corregir registro manual' : 'Registrar tiempo manualmente'}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Fecha del registro<input required type="date" value={day} onChange={e=>setDay(e.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-control bg-canvas px-3" /></label>
        <label className="text-sm">Minutos<input required type="number" min="1" max="1440" value={minutes} onChange={e=>setMinutes(e.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-control bg-canvas px-3" /></label>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <Button type="submit" disabled={actions.busy}>Guardar tiempo</Button>
    </form>
  </Modal>
}
