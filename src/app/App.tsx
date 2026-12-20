import { useState, type FormEvent } from 'react'
import { sections, useSection, type Section } from './navigation'
import { useAgenda } from './useAgenda'
import { active, expiresAt, getActivity, open, replan, restoreActivity, saveActivity, startTimer, stopActivityTimer, timeFor, trash } from '../domain/activities'
import { addDays, dayMs, displayDate, duration } from '../domain/dates'
import { emptyDraft, type Activity } from '../domain/model'
import { remindersFor } from '../domain/reminders'
import ActivityForm from '../features/activities/ActivityForm'
import { ActivityList, Empty, type RowProps } from '../features/activities/ActivityList'
import Collection from '../features/activities/Collection'
import Calendar from '../features/calendar/Calendar'
import Reminders from '../features/reminders/Reminders'
import Settings, { Categories } from '../features/settings/Settings'
import TimeDialog from '../features/time/TimeDialog'
import MyDayPage, { DailyProgress } from '../pages/MyDayPage'
import Button from '../shared/components/Button'
import Icon, { type IconName } from '../shared/components/Icon'
import Modal from '../shared/components/Modal'

const symbols: Record<Section,IconName> = { dia:'agenda', actividades:'layers', calendario:'agenda', proximas:'clock',
  historial:'check', papelera:'trash', categorias:'palette', avisos:'bell', configuracion:'controls' }
const mobile = ['dia','actividades','calendario','avisos'] as const
type Dialog = { kind:'edit'; item?: Activity } | { kind:'time'|'delete'|'timer'; item: Activity; current?: string }

function Brand() {
  return <div className="flex items-center gap-2.5 font-semibold tracking-tight">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-canvas"><Icon name="agenda" size={21} /></span>
    <span>Agenda Eduardo</span>
  </div>
}

function DateBar({ date, today, select }: { date: string; today: string; select: (date:string)=>void }) {
  return <div className="flex flex-wrap items-center gap-2">
    <button type="button" className="size-11 rounded-lg border border-line bg-panel text-xl hover:bg-raised" aria-label="Día anterior" onClick={()=>select(addDays(date,-1))}>‹</button>
    <input className="min-h-11 min-w-0 rounded-lg border border-line bg-panel px-2 text-sm" type="date" aria-label="Fecha seleccionada" value={date} onChange={e=>{if(e.target.value)select(e.target.value)}} />
    <button type="button" className="size-11 rounded-lg border border-line bg-panel text-xl hover:bg-raised" aria-label="Día siguiente" onClick={()=>select(addDays(date,1))}>›</button>
    <button type="button" className="min-h-11 rounded-lg border border-line px-3 text-sm hover:bg-raised" onClick={()=>select(today)}>Hoy</button>
  </div>
}

export default function App() {
  const agenda = useAgenda()
  const { data, today, now, update, busy } = agenda
  const section = useSection()
  const [selected,setSelected] = useState('')
  const [title,setTitle] = useState('')
  const [formError,setFormError] = useState('')
  const [dialog,setDialog] = useState<Dialog>()
  const [menu,setMenu] = useState(false)
  const [dismissed,setDismissed] = useState('')
  const [undoTrash,setUndoTrash] = useState<string>()
  const date = selected || today
  const close = () => setDialog(undefined)

  if (!data) return <main className="mx-auto max-w-xl space-y-4 p-6"><Brand />
    <p role={agenda.error?'alert':'status'} className="text-muted">{agenda.error || 'Abriendo tu agenda…'}</p>
    {agenda.error && <Button onClick={()=>void agenda.load()}>Reintentar</Button>}</main>

  const addDate = section==='actividades' ? null : date
  const pending = remindersFor(data,now).filter(r=>r.state==='Pendiente')
  const upcoming = data.activities.filter(a=>open(a)&&a.plannedDate&&a.plannedDate>today)
    .sort((a,b)=>(a.plannedDate!+(a.startTime??'')).localeCompare(b.plannedDate!+(b.startTime??'')))
  const missed = data.activities.filter(a=>open(a)&&a.plannedDate&&a.plannedDate<today)
  const running = data.activities.find(a=>a.id===data.timer?.activityId)
  const current = dialog && 'item' in dialog ? data.activities.find(a=>a.id===dialog.item?.id) : undefined

  function navigate(key: Section) {
    setMenu(false)
    if (section!==key) {
      setTitle('')
      setFormError('')
      window.scrollTo(0,0)
    }
  }

  function begin(item: Activity) {
    if (data?.timer && data.timer.activityId!==item.id) setDialog({kind:'timer',item,current:data.timer.activityId})
    else void update(d=>startTimer(d,item.id,Date.now()),'Cronómetro iniciado')
  }

  function timerStrip(item: Activity) {
    return <TimerStrip item={item} text={duration(timeFor(data!,item,now))}
      pause={()=>void update(d=>stopActivityTimer(d,item.id,Date.now()),'Cronómetro pausado')}
      end={()=>void update(d=>stopActivityTimer(d,item.id,Date.now(),true),'Tiempo guardado')} />
  }

  async function quick(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) {setFormError('Escribe el título de la actividad.');return}
    const ok = await update(d=>saveActivity(d,{...emptyDraft(addDate),title},Date.now()),'Actividad creada')
    if (ok){setTitle('');setFormError('')}
  }

  const row: RowProps = {
    data, now, today, actions:agenda, edit:item=>setDialog({kind:'edit',item}), time:item=>setDialog({kind:'time',item}), start:begin,
    remove:item=>void update(d=>trash(d,item.id,Date.now()),'Enviada a la papelera').then(ok=>{if(ok)setUndoTrash(item.id)}),
  }
  const nav = (key:Section, compact=false) => <a key={key} href={`#${key}`} onClick={()=>navigate(key)} aria-current={section===key?'page':undefined}
    className={`flex min-h-11 items-center rounded-lg ${compact?'flex-col justify-center gap-1 px-1 text-[0.68rem]':'gap-3 px-3 text-sm'} ${section===key?'bg-accent/12 font-semibold text-accent':'text-muted hover:bg-raised hover:text-ink'}`}>
    <Icon name={symbols[key]} size={18} /><span>{compact&&key==='actividades'?'Actividades':compact&&key==='avisos'?'Avisos':sections[key]}</span>
    {key==='avisos'&&pending.length>0&&<span className="rounded-full bg-warning/12 px-1.5 text-xs text-warning">{pending.length}</span>}
  </a>
  const showDates = section==='dia'||section==='calendario'
  const showQuick = showDates||section==='actividades'
  const missedKey = today+missed.map(a=>a.id).sort().join(',')

  return <div className="min-h-dvh lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)]">
    <a href="#contenido" onClick={e=>{e.preventDefault();document.getElementById('contenido')?.focus()}} className="sr-only z-40 focus:not-sr-only focus:absolute focus:m-2 focus:rounded-lg focus:bg-panel focus:p-3">Saltar al contenido</a>
    <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-panel/65 px-3 py-6 lg:flex">
      <div className="px-2"><Brand /></div>
      <nav aria-label="Secciones" className="mt-8 grid gap-1 overflow-y-auto pb-2">{(Object.keys(sections) as Section[]).map(k=>nav(k))}</nav>
      <div className="mt-auto border-t border-line px-2 pt-4 text-xs text-muted"><span className="mr-1.5 inline-block size-2 rounded-full bg-accent" />Agenda local</div>
    </aside>
    <header className="flex items-center justify-between gap-3 border-b border-line bg-panel px-4 py-3 lg:hidden">
      <Brand /><a href="#avisos" onClick={()=>navigate('avisos')} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-muted" aria-label={`Recordatorios, ${pending.length} pendientes`}><Icon name="bell" />{pending.length>0 && <span>{pending.length}</span>}</a>
    </header>
    <div className="mx-auto w-full max-w-[105rem] min-w-0 xl:grid xl:grid-cols-[minmax(0,1fr)_18rem] 2xl:grid-cols-[minmax(0,1fr)_21rem]">
      <main id="contenido" tabIndex={-1} className="min-w-0 space-y-5 px-4 pt-6 pb-24 outline-none sm:px-7 sm:pt-8 lg:pb-10 2xl:px-9">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            {showDates && <p className="mb-1 text-sm text-muted first-letter:uppercase">{displayDate(date)}</p>}
            <h1 className="text-title font-semibold tracking-tight">{sections[section]}</h1>
          </div>
          {showDates && <DateBar date={date} today={today} select={setSelected} />}
        </header>
        {agenda.error && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm text-danger">{agenda.error}</p>}
        {agenda.notice && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-accent/25 bg-accent/8 p-3 text-sm text-accent">
          <p role="status">{agenda.notice}</p>
          {undoTrash && agenda.notice==='Enviada a la papelera' && <Button variant="secondary" disabled={busy}
            onClick={()=>void update(d=>restoreActivity(d,undoTrash,Date.now()),'Actividad restaurada').then(ok=>{if(ok)setUndoTrash(undefined)})}>Deshacer</Button>}
        </div>}
        {running && <div className="xl:hidden">{timerStrip(running)}</div>}
        {section==='dia'&&pending.some(n=>n.reminder.important)&&<div className="xl:hidden"><Reminders data={data} now={now} actions={agenda} compact /></div>}
        {section==='dia'&&<DailyProgress data={data} date={date} now={now} />}
        {showQuick && <section className="rounded-xl border border-line bg-panel p-3 sm:p-4" aria-label="Creación rápida">
          <form onSubmit={quick} className="flex flex-wrap gap-2">
            <input className="min-h-11 min-w-36 flex-1 rounded-lg border border-control bg-canvas px-3 outline-offset-2"
              aria-label="Título de la actividad" placeholder="¿Qué necesitas hacer?" value={title} maxLength={120}
              onChange={e=>{setTitle(e.target.value);setFormError('')}} />
            <Button type="submit" disabled={busy}>＋ Añadir</Button>
            <Button variant="secondary" onClick={()=>setDialog({kind:'edit'})}>Formulario completo</Button>
          </form>
          {formError&&<p role="alert" className="mt-2 text-sm text-danger">{formError}</p>}
        </section>}
        {section==='dia'&&data.preferences.missed==='ask'&&missed.length>0&&dismissed!==missedKey&&<section className="space-y-2 rounded-xl border border-warning/40 bg-warning/8 p-3">
          <p>Hay {missed.length} actividades planificadas en días anteriores. ¿Moverlas a hoy?</p>
          <div className="flex flex-wrap gap-2"><Button onClick={()=>void update(d=>{
            for(const a of d.activities) if(open(a)&&a.plannedDate&&a.plannedDate<today) replan(a,today,Date.now())
          },'Pendientes movidos a hoy')}>Mover a hoy</Button>
          <Button variant="secondary" onClick={()=>setDismissed(missedKey)}>Mantener pendientes</Button></div>
        </section>}
        {section==='dia'&&<MyDayPage data={data} date={date} row={row} />}
        {section==='actividades'&&<Collection data={data} row={row} />}
        {section==='calendario'&&<><Calendar date={date} today={today} activities={data.activities} select={setSelected} large /><MyDayPage data={data} date={date} row={row} daily={false} /></>}
        {section==='proximas'&&<ActivityList items={upcoming} row={row} empty="Todavía no tienes actividades planificadas para días futuros." />}
        {section==='historial'&&<ActivityList items={data.activities.filter(a=>active(a)&&!open(a)).sort((a,b)=>(b.completedAt??b.cancelledAt??0)-(a.completedAt??a.cancelledAt??0))} row={row} empty="Aquí aparecerán las actividades completadas o canceladas." />}
        {section==='avisos'&&<Reminders data={data} now={now} actions={agenda} />}
        {section==='categorias'&&<Categories data={data} agenda={agenda} />}
        {section==='configuracion'&&<Settings data={data} agenda={agenda} />}
        {section==='papelera'&&<div className="space-y-3"><p className="text-sm text-muted">Puedes restaurar una actividad durante 30 días.</p>
          {!data.activities.some(a=>!active(a))&&<Empty text="Tu papelera está vacía." />}
          {data.activities.filter(a=>!active(a)).map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel p-4">
            <div className="min-w-0"><h2 className="font-semibold wrap-anywhere">{a.title}</h2><p className="text-sm text-muted">{Math.max(0,Math.ceil((expiresAt(a)-now)/dayMs))} días para recuperar</p></div>
            <div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={busy || expiresAt(a)<=now} onClick={()=>void update(d=>restoreActivity(d,a.id,Date.now()),'Actividad restaurada')}>Restaurar</Button>
              <Button variant="danger" onClick={()=>setDialog({kind:'delete',item:a})}>Eliminar definitivamente</Button></div>
          </article>)}
        </div>}
      </main>
      <aside aria-label="Resumen de planificación" className="hidden min-w-0 space-y-6 border-l border-line bg-panel/35 px-4 py-8 xl:block 2xl:px-6">
        <Calendar key={date.slice(0,7)} date={date} today={today} activities={data.activities} select={d=>{setSelected(d);window.location.hash='dia'}} />
        {running && timerStrip(running)}
        <section className="space-y-2 border-t border-line pt-4"><h2 className="font-semibold">Próximas actividades</h2>
          {!upcoming.length&&<p className="text-sm text-muted">Aún no hay actividades futuras.</p>}
          {upcoming.slice(0,3).map(a=><button key={a.id} type="button" className="block w-full rounded-lg px-2 py-2 text-left hover:bg-raised" onClick={()=>row.edit(a)}>
            <span className="block wrap-anywhere">{a.title}</span><span className="text-sm text-muted">{displayDate(a.plannedDate!,{day:'numeric',month:'short'})}</span></button>)}
          {upcoming.length>0&&<a className="text-sm text-accent hover:underline" href="#proximas" onClick={()=>navigate('proximas')}>Ver próximas</a>}
        </section>
        {section!=='avisos'&&<section className="space-y-3 border-t border-line pt-4"><h2 className="font-semibold">Recordatorios</h2><Reminders data={data} now={now} actions={agenda} compact /></section>}
      </aside>
    </div>
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-panel px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden" aria-label="Navegación móvil">
      {menu&&<div className="grid max-h-[45dvh] grid-cols-2 gap-1 overflow-auto border-b border-line p-2">{(Object.keys(sections) as Section[]).filter(k=>!mobile.some(v=>v===k)).map(k=>nav(k))}</div>}
      <div className="grid grid-cols-5 gap-1">{mobile.map(k=>nav(k,true))}<button type="button" className="min-h-11 rounded-lg text-xs text-muted" aria-expanded={menu} onClick={()=>setMenu(!menu)}>•••<span className="block">Más</span></button></div>
    </nav>
    {dialog?.kind==='edit'&&<ActivityForm data={data} item={dialog.item} date={addDate} actions={agenda} close={close} />}
    {dialog?.kind==='time'&&current&&<TimeDialog item={current} data={data} now={now} today={today} actions={agenda} close={close} />}
    {dialog?.kind==='timer'&&<Modal title="Cambiar cronómetro activo" close={close}>
      <p className="mb-4">Pausa el cronómetro anterior y empieza a medir el tiempo de esta actividad.</p>
      <Button disabled={busy} onClick={()=>void update(d=>startTimer(d,dialog.item.id,Date.now(),dialog.current),'Cronómetro anterior pausado').then(ok=>{if(ok)close()})}>Pausar anterior e iniciar</Button>
      {agenda.error&&<p role="alert" className="mt-2 text-danger">{agenda.error}</p>}
    </Modal>}
    {dialog?.kind==='delete'&&<Modal title="Eliminar definitivamente" close={close}>
      <p className="mb-4 wrap-anywhere">¿Eliminar «{dialog.item.title}» y sus registros de la base local?</p>
      <Button variant="danger" disabled={busy} onClick={()=>void update(d=>{
        if(active(getActivity(d,dialog.item.id)))throw new Error('La actividad ya fue restaurada.')
        d.activities=d.activities.filter(a=>a.id!==dialog.item.id)
      },'Actividad eliminada definitivamente').then(ok=>{if(ok)close()})}>Confirmar eliminación definitiva</Button>
      {agenda.error&&<p role="alert" className="mt-2 text-danger">{agenda.error}</p>}
    </Modal>}
  </div>
}

function TimerStrip({ item, text, pause, end }: { item:Activity; text:string; pause:()=>void; end:()=>void }) {
  return <section className="space-y-2 rounded-xl border border-accent/35 bg-accent/7 p-3" aria-label="Cronómetro activo">
    <p className="flex items-center gap-2 text-sm text-accent"><Icon name="clock" size={17} />Cronómetro activo</p>
    <p className="wrap-anywhere">{item.title}</p><p className="text-xl font-semibold tabular-nums">{text}</p>
    <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={pause}>Pausar</Button><Button variant="secondary" onClick={end}>Finalizar</Button></div>
  </section>
}
