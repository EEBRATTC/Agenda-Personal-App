import { addDays, atTime, dayMs, localDate, minute } from './dates'
import { draftSchema, type Activity, type AgendaData, type Draft, type Status } from './model'

export const trashDays = 30
export const active = (a: Activity) => a.deletedAt === null
export const open = (a: Activity) => active(a) && a.status !== 'done' && a.status !== 'cancelled'
export const expiresAt = (a: Activity) => (a.deletedAt ?? 0) + trashDays * dayMs

export function getActivity(data: AgendaData, id: string) {
  const activity = data.activities.find(a => a.id === id)
  if (!activity) throw new Error('La actividad ya no existe.')
  return activity
}

export function saveActivity(data: AgendaData, draft: Draft, now: number, id?: string, expected?: Activity) {
  const parsed = draftSchema.safeParse(draft)
  if (!parsed.success) throw new Error(!draft.title.trim() ? 'Escribe un título.' : parsed.error.issues[0].message)
  const previous = id ? getActivity(data, id) : undefined
  if (previous && !active(previous)) throw new Error('La actividad se encuentra en la papelera.')
  if (previous && expected && JSON.stringify(previous) !== JSON.stringify(expected)) throw new Error('La actividad cambió en otra pestaña. Cierra y vuelve a abrir el formulario.')
  if (draft.categoryId && !data.categories.some(c => c.id === draft.categoryId)) throw new Error('La categoría ya no existe.')
  if (previous && draft.status !== 'running' && data.timer?.activityId === id) stopTimer(data, now, false)
  const sameTime = previous?.plannedDate === draft.plannedDate && previous?.startTime === draft.startTime
  const reminders = parsed.data.reminders.map(r => {
    const existing = sameTime && previous?.reminders.find(old => old.id === r.id && old.offset === r.offset)
    return { ...r, snoozedUntil: existing ? existing.snoozedUntil : null, confirmedAt: existing ? existing.confirmedAt : null }
  })
  const activity: Activity = {
    ...parsed.data, reminders, id: previous?.id ?? crypto.randomUUID(),
    createdAt: previous?.createdAt ?? now, updatedAt: now, deletedAt: null, time: previous?.time ?? [],
    completedAt: draft.status === 'done' ? previous?.completedAt ?? now : null,
    cancelledAt: draft.status === 'cancelled' ? previous?.cancelledAt ?? now : null,
  }
  if (previous) data.activities[data.activities.indexOf(previous)] = activity
  else data.activities.push(activity)
  return activity
}

export function changeStatus(data: AgendaData, id: string, status: Status, now: number) {
  const a = getActivity(data, id)
  if (!active(a)) throw new Error('Restaura la actividad primero.')
  if (a.status === status) return
  if (data.timer?.activityId === id && status !== 'running') stopTimer(data, now, false)
  a.status = status
  a.updatedAt = now
  a.completedAt = status === 'done' ? now : null
  a.cancelledAt = status === 'cancelled' ? now : null
}

export function duplicate(data: AgendaData, id: string, now: number) {
  const a = getActivity(data, id)
  if (!active(a)) throw new Error('Restaura la actividad primero.')
  return saveActivity(data, { ...a, title: a.title.slice(0,112) + ' (copia)', status: 'pending',
    subtasks: a.subtasks.map(s => ({ ...s, id: crypto.randomUUID(), done: false })),
    reminders: a.reminders.map(r => ({ ...r, id: crypto.randomUUID(), snoozedUntil: null, confirmedAt: null })),
  }, now)
}

export function replan(activity: Activity, date: string, now: number) {
  activity.plannedDate = date
  activity.updatedAt = now
  for (const r of activity.reminders) {
    r.snoozedUntil = null
    r.confirmedAt = null
  }
}

export function trash(data: AgendaData, id: string, now: number) {
  const a = getActivity(data, id)
  if (!active(a)) return
  if (data.timer?.activityId === id) stopTimer(data, now)
  a.deletedAt = now
  a.updatedAt = now
}

export function restoreActivity(data: AgendaData, id: string, now: number) {
  const a = getActivity(data, id)
  if (active(a) || expiresAt(a) <= now) throw new Error('La actividad ya no se puede restaurar.')
  a.deletedAt = null
  a.updatedAt = now
}

export function maintain(data: AgendaData, now: number) {
  const today = localDate(now, data.preferences.zone)
  for (const a of data.activities) {
    if (data.preferences.missed === 'move' && open(a) && a.plannedDate && a.plannedDate < today) replan(a, today, now)
  }
  data.activities = data.activities.filter(a => active(a) || expiresAt(a) > now)
}

export function stopTimer(data: AgendaData, now: number, pause = true) {
  if (!data.timer) return
  const { activityId, start } = data.timer
  const a = getActivity(data, activityId)
  if (now > start) a.time.push({ id: crypto.randomUUID(), kind: 'timer', start, end: now })
  a.updatedAt = now
  data.timer = null
  if (pause && a.status === 'running') a.status = 'paused'
}

export function stopActivityTimer(data: AgendaData, id: string, now: number, finish = false) {
  if (data.timer?.activityId !== id) throw new Error('El cronómetro activo cambió en otra pestaña.')
  stopTimer(data, now, !finish)
  if (finish) changeStatus(data, id, 'pending', now)
}

export function startTimer(data: AgendaData, id: string, now: number, replace?: string) {
  const a = getActivity(data, id)
  if (!open(a)) throw new Error('Reabre la actividad para iniciar el cronómetro.')
  if (data.timer?.activityId === id) return
  if (data.timer) {
    if (data.timer.activityId !== replace) throw new Error('Hay otro cronómetro activo. Confirma el cambio de actividad.')
    stopTimer(data, now)
  }
  const mostRecent = data.activities.reduce((last, a) =>
    a.time.reduce((max, t) => t.kind === 'timer' ? Math.max(max, t.end) : max, last), 0)
  if (now < mostRecent) throw new Error('El reloj del equipo es anterior al último registro.')
  changeStatus(data, id, 'running', now)
  data.timer = { activityId: id, start: now }
}

export function timeFor(data: AgendaData, a: Activity, now: number, date?: string) {
  const zone = data.preferences.zone
  const from = date ? atTime(date, '00:00', zone) : 0
  const to = date ? atTime(addDays(date, 1), '00:00', zone) : Infinity
  const interval = (start: number, end: number) => Math.max(0, Math.min(end, to) - Math.max(start, from))
  return a.time.reduce((sum, t) => sum + (t.kind === 'timer' ? interval(t.start,t.end)
    : !date || date === t.day ? t.minutes * minute : 0), 0)
    + (data.timer?.activityId === a.id ? interval(data.timer.start, now) : 0)
}

export function overlaps(draft: Draft, other: Activity) {
  if (!open(other) || !draft.plannedDate || draft.plannedDate !== other.plannedDate
    || draft.type === 'task' || other.type === 'task') return false
  if (draft.allDay || other.allDay) return true
  if (!draft.startTime || !other.startTime) return false
  const end = draft.endTime
  const otherEnd = other.endTime
  if (!end && !otherEnd) return draft.startTime === other.startTime
  if (!end) return draft.startTime >= other.startTime && draft.startTime < otherEnd!
  if (!otherEnd) return other.startTime >= draft.startTime && other.startTime < end
  return draft.startTime < otherEnd && other.startTime < end
}

export function deadline(a: Activity, zone: string) {
  if (!a.deadlineDate) return null
  return a.deadlineTime ? atTime(a.deadlineDate, a.deadlineTime, zone) : atTime(addDays(a.deadlineDate,1), '00:00', zone)
}

export function dueState(a: Activity, now: number, zone: string) {
  if (!open(a)) return null
  const limit = deadline(a, zone)
  if (limit !== null && limit <= now) return 'Plazo vencido'
  if (limit !== null && limit - now <= dayMs) return 'Próxima a vencer'
  if (a.plannedDate && a.plannedDate < localDate(now,zone)) return 'Planificación pasada'
  return null
}

export function stats(data: AgendaData, date: string, now: number) {
  const planned = data.activities.filter(a => active(a) && a.plannedDate === date && a.status !== 'cancelled')
  const done = planned.filter(a => a.status === 'done').length
  return { planned: planned.length, done, percent: planned.length ? Math.round(100 * done / planned.length) : 0,
    pending: planned.filter(a => a.status === 'pending').length, running: planned.filter(a => a.status === 'running').length,
    paused: planned.filter(a => a.status === 'paused').length,
    late: data.activities.filter(a => dueState(a, now, data.preferences.zone) === 'Plazo vencido').length,
    time: data.activities.filter(active).reduce((sum,a) => sum + timeFor(data,a,now,date), 0) }
}
