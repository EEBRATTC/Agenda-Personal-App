import { changeStatus, dueState, duplicate, getActivity, replan } from '../../domain/activities'
import { displayDate, displayTime } from '../../domain/dates'
import { priorityLabels, statusLabels, typeLabels, type Activity, type AgendaData } from '../../domain/model'
import StatusBadge from '../../shared/components/StatusBadge'
import Icon, { type IconName } from '../../shared/components/Icon'
import type { Actions } from '../../app/useAgenda'

const statusLook = {
  pending: ['neutral','clock'], running: ['info','play'], paused: ['warning','pause'],
  done: ['success','check'], cancelled: ['danger','cancel'],
} as const
const priorityStyle = { urgent: 'text-danger', high:'text-warning', medium:'text-info', low:'text-accent', none:'text-muted' }
import { categoryStyle } from '../settings/categoryStyle'

export type RowProps = { data: AgendaData; now: number; actions: Actions; edit: (item: Activity) => void;
  time: (item: Activity) => void; start: (item: Activity) => void; remove: (item: Activity) => void; today: string }

export function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{text}</p>
}

function Action({ children, onClick, disabled }: { children: string; onClick: () => void; disabled: boolean }) {
  return <button type="button" disabled={disabled} onClick={onClick}
    className="min-h-10 rounded-lg border border-line px-3 text-sm hover:bg-raised disabled:opacity-60">{children}</button>
}

export function ActivityRow({ item, data, now, actions, edit, time, start, remove, today }: RowProps & { item: Activity }) {
  const category = data.categories.find(c => c.id === item.categoryId)
  const [tone, icon] = statusLook[item.status]
  const mark = dueState(item, now, data.preferences.zone)
  const status = (value: Activity['status'], message: string) => void actions.update(d => changeStatus(d,item.id,value,Date.now()),message)
  const isDone = item.status === 'done'
  const closed = isDone || item.status === 'cancelled'

  return (
    <li className="min-w-0 px-3 py-3 sm:px-4">
      <div className="flex min-w-0 items-start gap-3">
        {item.status === 'cancelled' ? <span className="grid size-11 shrink-0 place-items-center text-muted"><Icon name="cancel" /></span>
          : <label className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-raised">
              <input aria-label={`${isDone ? 'Reabrir' : 'Completar'} ${item.title}`} className="size-5 accent-accent"
                type="checkbox" checked={isDone} disabled={actions.busy} onChange={() => status(isDone?'pending':'done',isDone?'Actividad reabierta':'Actividad completada')} />
            </label>}
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => edit(item)} className={`block min-h-8 text-left font-semibold wrap-anywhere hover:text-accent ${isDone ? 'text-muted line-through' : ''}`}>{item.title}</button>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>{typeLabels[item.type]}</span>
            {item.plannedDate && <span>{displayDate(item.plannedDate,{day:'numeric',month:'short'})}</span>}
            {item.allDay && <span>Todo el día</span>}
            {item.startTime && <span>{displayTime(item.startTime,data.preferences.clock)}{item.endTime && ` – ${displayTime(item.endTime,data.preferences.clock)}`}</span>}
            {category && <span className="inline-flex max-w-full items-center gap-1.5 wrap-anywhere"><i className={`size-2 shrink-0 rounded-full ${categoryStyle[category.color]}`} />{category.name}</span>}
            <span className={priorityStyle[item.priority]}>{priorityLabels[item.priority]}</span>
            {item.subtasks.length > 0 && <span>{item.subtasks.filter(s=>s.done).length}/{item.subtasks.length} subtareas</span>}
            {item.deadlineDate && <span>Límite {displayDate(item.deadlineDate,{day:'numeric',month:'short'})}{item.deadlineTime && ` · ${displayTime(item.deadlineTime,data.preferences.clock)}`}</span>}
            {mark && <span className={mark==='Plazo vencido'?'text-danger':'text-warning'}>{mark}</span>}
          </div>
        </div>
        <StatusBadge label={statusLabels[item.status]} tone={tone} icon={<Icon name={icon as IconName} size={15} />} />
      </div>
      <details className="mt-1 ml-14">
        <summary className="w-fit cursor-pointer rounded-sm text-sm text-muted hover:text-ink">Acciones<span className="sr-only"> de {item.title}</span></summary>
        <div className="mt-2 flex flex-wrap gap-2">
          <Action onClick={() => edit(item)} disabled={actions.busy}>Editar</Action>
          <Action onClick={() => time(item)} disabled={actions.busy}>Registros de tiempo</Action>
          {!closed && <Action onClick={() => start(item)} disabled={actions.busy || data.timer?.activityId===item.id}>{item.status === 'paused' ? 'Reanudar cronómetro' : 'Iniciar cronómetro'}</Action>}
          {!closed && item.status === 'running' && <Action onClick={() => status('paused','Actividad pausada')} disabled={actions.busy}>Pausar</Action>}
          {!closed && <Action onClick={() => status('cancelled','Actividad cancelada')} disabled={actions.busy}>Cancelar actividad</Action>}
          {item.status === 'cancelled' && <Action onClick={() => status('pending','Actividad reabierta')} disabled={actions.busy}>Reabrir</Action>}
          <Action onClick={() => void actions.update(d=>duplicate(d,item.id,Date.now()),'Copia creada')} disabled={actions.busy}>Duplicar</Action>
          {!closed && item.plannedDate && item.plannedDate < today && <Action onClick={() => void actions.update(d=>replan(getActivity(d,item.id),today,Date.now()),'Actividad movida a hoy')} disabled={actions.busy}>Mover a hoy</Action>}
          <Action onClick={() => remove(item)} disabled={actions.busy}>Enviar a papelera</Action>
        </div>
        {item.description && <p className="mt-2 whitespace-pre-wrap text-sm wrap-anywhere text-muted">{item.description}</p>}
      </details>
    </li>
  )
}

export function ActivityList({ items, row, empty }: { items: Activity[]; row: RowProps; empty: string }) {
  return items.length ? <ul className="min-w-0 divide-y divide-line rounded-xl border border-line bg-panel">
    {items.map(item => <ActivityRow key={item.id} item={item} {...row} />)}</ul> : <Empty text={empty} />
}
