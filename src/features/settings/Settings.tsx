import Installation from './Installation'
import ClockField from '../../shared/components/ClockField'
import { ChannelSettings } from '../reminders/Delivery'
import { useState, type FormEvent } from 'react'
import type { Agenda } from '../../app/useAgenda'
import { downloadBackup, parseBackup } from '../../data/backup'
import { categoryColors, categorySchema, colorLabels, preferenceSchema, viewLabels, views, type AgendaData, type Category, type Preferences } from '../../domain/model'
import Button from '../../shared/components/Button'
import Modal from '../../shared/components/Modal'
import { categoryStyle } from './categoryStyle'

const control = 'block min-h-11 w-full rounded-lg border border-control bg-canvas px-3 py-2'
const card = 'space-y-3 rounded-xl border border-line bg-panel p-4 sm:p-5'

export function Categories({ data, agenda }: { data: AgendaData; agenda: Agenda }) {
  const [id,setId] = useState<string>()
  const [name,setName] = useState('')
  const [color,setColor] = useState<Category['color']>('teal')
  const [remove,setRemove] = useState<Category>()
  const [error,setError] = useState('')
  function clear(){ setId(undefined);setName('');setColor('teal');setError('') }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const parsed = categorySchema.safeParse({ id:id ?? crypto.randomUUID(), name, color })
    if (!parsed.success) {setError('Escribe un nombre válido.');return}
    const ok = await agenda.update(d => {
      if (d.categories.some(c=>c.id!==id && c.name.toLowerCase()===parsed.data.name.toLowerCase())) throw new Error('Ya existe una categoría con ese nombre.')
      if (id && !d.categories.some(c=>c.id===id)) throw new Error('La categoría fue eliminada.')
      d.categories = [...d.categories.filter(c=>c.id!==id),parsed.data]
    },id?'Categoría actualizada':'Categoría creada')
    if(ok) clear()
  }
  return <section className={card} aria-label="Categorías">
    <form onSubmit={submit} className="space-y-3">
      <h2 className="font-semibold">{id ? 'Editar categoría' : 'Nueva categoría'}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Nombre de categoría<input required maxLength={120} className={control} value={name} onChange={e=>setName(e.target.value)} /></label>
        <label className="text-sm">Color<select className={control} value={color} onChange={e=>setColor(e.target.value as Category['color'])}>
          {categoryColors.map(c=><option key={c} value={c}>{colorLabels[c]}</option>)}</select></label>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={agenda.busy}>{id?'Guardar categoría':'Crear categoría'}</Button>
      {id && <Button variant="secondary" onClick={clear}>Cancelar edición</Button>}</div>
    </form>
    <ul className="divide-y divide-line">
      {data.categories.map(c=><li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
        <span className="inline-flex min-w-0 items-center gap-2 wrap-anywhere"><i className={`size-3 shrink-0 rounded-full ${categoryStyle[c.color]}`} />{c.name}</span>
        <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={()=>{setId(c.id);setName(c.name);setColor(c.color)}}>Editar</Button>
        <Button variant="danger" onClick={()=>setRemove(c)}>Eliminar</Button></div>
      </li>)}
    </ul>
    {remove && <Modal title="Eliminar categoría" close={()=>setRemove(undefined)}>
      <p className="mb-4 wrap-anywhere">¿Eliminar «{remove.name}»? Sus actividades quedarán sin categoría.</p>
      <Button variant="danger" disabled={agenda.busy} onClick={()=>void agenda.update(d=>{
        d.categories = d.categories.filter(c=>c.id!==remove.id)
        for(const s of d.series) if(s.template.categoryId===remove.id)s.template.categoryId=null
        for(const a of d.activities) if(a.categoryId===remove.id){a.categoryId=null;a.updatedAt=Date.now()}
      },'Categoría eliminada').then(ok=>{if(ok){setRemove(undefined);if(id===remove.id)clear()}})}>Confirmar eliminación</Button>
    </Modal>}
  </section>
}

export default function Settings({data,agenda}: {data:AgendaData;agenda:Agenda}) {
  const [backup,setBackup] = useState<(ReturnType<typeof parseBackup> & {previous:AgendaData})>()
  const [error,setError] = useState('')
  const [zone,setZone] = useState(data.preferences.zone)
  function preference<K extends keyof Preferences>(key:K,value:Preferences[K]) {
    return agenda.update(d=>{d.preferences=preferenceSchema.parse({...d.preferences,[key]:value})},'Preferencia guardada')
  }

  return <div className="space-y-4">
    <Installation busy={agenda.busy} dirty={zone!==data.preferences.zone || Boolean(backup)}/>
    <section className={card}>
      <h2 className="font-semibold">Jornada y visualización</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Modo de agenda<select className={control} value={data.preferences.mode} onChange={e=>void preference('mode',e.target.value as Preferences['mode'])}><option value="full">Completo</option><option value="minimal">Minimalista</option></select></label>
        <label className="text-sm">Hora predeterminada para avisos de inicio<ClockField label="Hora predeterminada para avisos de inicio" clock={data.preferences.clock} required className={control} value={data.preferences.reminderTime} change={value=>{if(value)void preference('reminderTime',value)}}/><span className="text-muted">Se aplica a nuevos avisos sin hora de inicio. Los guardados conservan su referencia.</span></label>
        <label className="text-sm">Vista predeterminada<select disabled={agenda.busy} className={control} value={data.preferences.view} onChange={e=>void preference('view',e.target.value as Preferences['view'])}>
          {views.map(v=><option key={v} value={v}>{viewLabels[v]}</option>)}</select></label>
        <label className="text-sm">Pendientes de días anteriores<select disabled={agenda.busy} className={control} value={data.preferences.missed} onChange={e=>void preference('missed',e.target.value as Preferences['missed'])}>
          <option value="keep">Conservar pendientes</option><option value="move">Mover al siguiente día disponible</option><option value="ask">Preguntarme</option></select></label>
        <label className="text-sm">Formato horario<select disabled={agenda.busy} className={control} value={data.preferences.clock} onChange={e=>void preference('clock',e.target.value as Preferences['clock'])}>
          <option value="24">24 horas</option><option value="12">12 horas</option></select></label>
        <form className="flex items-end gap-2" onSubmit={e=>{
          e.preventDefault()
          if(!preferenceSchema.safeParse({...data.preferences,zone}).success){setError('Usa una zona válida, por ejemplo America/Bogota.');return}
          setError(''); void preference('zone',zone)
        }}>
          <label className="min-w-0 flex-1 text-sm">Zona horaria<input required maxLength={100} className={control} value={zone} onChange={e=>setZone(e.target.value)} /></label>
          <Button type="submit" variant="secondary" disabled={agenda.busy}>Aplicar</Button>
        </form>
      </div>
      <p className="text-sm text-muted">Las rutinas conservan su día original. Mover solo reprograma actividades puntuales con plazos compatibles.</p>
      <label className="flex min-h-11 items-center gap-2"><input className="accent-accent" type="checkbox" disabled={agenda.busy}
        checked={data.preferences.reminders} onChange={e=>void preference('reminders',e.target.checked)} /> Mostrar recordatorios internos</label>
    </section>
    <section className={card}>
      <h2 className="font-semibold">Respaldo local</h2>
      <p className="text-sm text-muted">Exporta una copia JSON antes de cambiar de navegador o borrar sus datos. La copia puede contener información privada.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={()=>downloadBackup(data)}>Exportar respaldo</Button>
        <Button variant="secondary" onClick={()=>void agenda.recovery().then(snapshot=>{
          if(snapshot)downloadBackup(snapshot);else setError('Todavía no hay una copia anterior a una restauración.')
        }).catch(()=>setError('No se pudo leer la copia anterior.'))}>Descargar copia anterior</Button>
      </div>
      <label className="block text-sm">Seleccionar respaldo JSON
        <input type="file" accept=".json,application/json" className="mt-2 block w-full file:mr-3 file:rounded-lg file:bg-raised file:px-3 file:py-2 file:text-ink"
          onChange={async e=>{
            const file=e.target.files?.[0]; e.target.value=''; setError('');setBackup(undefined)
            if(!file)return
            try{if(file.size>25*1024*1024)throw new Error('El respaldo supera 25 MB.');setBackup({...parseBackup(await file.text()),previous:data})}
            catch(err){setError(err instanceof Error?err.message:'No pudimos leer el archivo.')}
          }} />
      </label>
      {error && <p className="text-danger" role="alert">{error}</p>}
    </section>
    <ChannelSettings data={data} agenda={agenda}/>
    <Categories data={data} agenda={agenda} />
    {backup && <Modal title="Restaurar respaldo" close={()=>setBackup(undefined)}>
      <p>Formato {backup.version} · {backup.data.activities.length} actividades · {backup.data.categories.length} categorías</p>
      <p>{backup.data.quickItems.length} elementos rápidos · {backup.data.notes.length} notas · {backup.data.noteCategories.length} categorías de notas</p>
      <p className="my-3 text-sm text-muted">La restauración sustituye la agenda de este navegador. Guardaremos una copia recuperable de la agenda anterior.</p>
      <Button variant="danger" disabled={agenda.busy} onClick={()=>void agenda.restore(backup.data,backup.previous).then(ok=>{if(ok)setBackup(undefined);else setError('No se pudo restaurar el archivo.')})}>Confirmar restauración</Button>
      {agenda.error && <p role="alert" className="mt-2 text-danger">{agenda.error}</p>}
    </Modal>}
  </div>
}
