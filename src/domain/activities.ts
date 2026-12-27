import { retention } from './entries'
import { addDays, atTime, dayMs, localDate } from './dates'
import { draftSchema, type Activity, type AgendaData, type Draft, type Status } from './model'

import { interval, occupies, shiftedEnd } from './intervals'
import { manualMs } from './timeRecords'
import { planIssue } from './planning'
import { noticeTime } from './noticeTime'

export const trashDays = 30
export const active = (a: Activity) => a.deletedAt === null
export const open = (a: Activity) => active(a) && a.status !== 'done' && a.status !== 'cancelled'
export const expiresAt = (a: Activity) => (a.deletedAt ?? 0) + trashDays * dayMs

export function getActivity(data: AgendaData, id: string) {
  const activity = data.activities.find(a => a.id === id)
  if (!activity) throw new Error('La actividad ya no existe.')
  return activity
}

export function saveActivity(data: AgendaData, draft: Draft, now: number, id?: string, expected?: Activity, confirmed = false) {
  const parsed = draftSchema.safeParse(draft)
  if (!parsed.success) throw new Error(!draft.title.trim() ? 'Escribe un título.' : parsed.error.issues[0].message)
  const previous = id ? getActivity(data, id) : undefined
  if (previous && !active(previous)) throw new Error('La actividad se encuentra en la papelera.')
  if (previous && expected && JSON.stringify(previous) !== JSON.stringify(expected)) throw new Error('La actividad cambió en otra pestaña. Cierra y vuelve a abrir el formulario.')
  if (draft.categoryId && !data.categories.some(c => c.id === draft.categoryId)) throw new Error('La categoría ya no existe.')
  const issue = planIssue(draft,previous,now,data.preferences.zone)
  if (issue && !(confirmed && issue.confirm)) throw new Error(issue.message)
  const reminders = parsed.data.reminders.map(r => {
    const old = previous?.reminders.find(other=>other.id===r.id)
    const referenceTime = r.reference==='deadline' ? r.referenceTime : r.referenceTime ?? (old ? '09:00' : data.preferences.reminderTime)
    const next = {...r, referenceTime}
    const existing = previous && old && (old.reference??'start')===(r.reference??'start') &&
      old.offset===r.offset && noticeTime(previous,old,data.preferences.zone)===noticeTime(draft,next,data.preferences.zone) ? old : undefined
    return { ...next, snoozedUntil: existing ? existing.snoozedUntil : null, confirmedAt: existing ? existing.confirmedAt : null }
  })
  const activity: Activity = {
    ...previous, ...parsed.data, reminders, id: previous?.id ?? crypto.randomUUID(),
    createdAt: previous?.createdAt ?? now, updatedAt: now, deletedAt: null, time: previous?.time ?? [],
    status:previous?.status??'pending', completedAt:previous?.completedAt??null, cancelledAt:previous?.cancelledAt??null,
  }
  if (activity.type!=='task') delete activity.blockId
  if (previous?.type==='block' && activity.type!=='block') {
    for (const task of data.activities) if(task.blockId===activity.id) delete task.blockId
  }
  if (previous) data.activities[data.activities.indexOf(previous)] = activity
  else data.activities.push(activity)
  changeStatus(data,activity.id,draft.status,now)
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

export function replan(activity: Activity, date: string, now: number, zone='America/Bogota', confirmed=false) {
  const endDate=shiftedEnd(activity,date)
  const issue=planIssue({...activity,plannedDate:date,endDate},activity,now,zone)
  if(issue && !(confirmed && issue.confirm)) throw new Error(issue.message)
  if(date===activity.plannedDate) return
  activity.endDate=endDate
  delete activity.reviewed
  activity.plannedDate = date
  activity.updatedAt = now
  for (const r of activity.reminders) {
    if (r.reference==='deadline') continue
    r.snoozedUntil = null
    r.confirmedAt = null
  }
}

export function trash(data: AgendaData, id: string, now: number) {
  const a = getActivity(data, id)
  if (!active(a)) return
  if (data.timer?.activityId === id) stopTimer(data, now, false)
  a.deletedAt = now
  a.updatedAt = now
}

export function restoreActivity(data: AgendaData, id: string, now: number) {
  const a = getActivity(data, id)
  if (active(a) || expiresAt(a) <= now) throw new Error('La actividad ya no se puede restaurar.')
  a.deletedAt = null
  a.updatedAt = now
}

export function planEnded(a:Activity, now:number, zone:string) {
  return Boolean(a.endTime && (interval(a,zone)?.end ?? Infinity)<=now)
}

export const needsReview=(a:Activity,today:string,now=0,zone='America/Bogota')=>open(a) && !a.seriesId && a.plannedDate && a.plannedDate<today &&
  (!occupies(a,today) || planEnded(a,now,zone)) && !(a.reviewed?.day===today && a.reviewed.plan===a.plannedDate)

export function canMoveToToday(a: Activity, today: string, now: number, zone: string) {
  if (!open(a) || a.seriesId || !a.plannedDate || a.plannedDate>=today || occupies(a,today) || (a.endDate && a.endDate>today)) return false
  const limit=deadline(a,zone)
  const proposed = {...a, plannedDate: today, endDate: shiftedEnd(a, today)}
  return (limit===null || limit>now) && !planIssue(proposed,a,now,zone)
}

export function maintain(data: AgendaData, now: number) {
  const today = localDate(now, data.preferences.zone)
  for (const a of data.activities) {
    if (data.preferences.missed === 'move' && canMoveToToday(a,today,now,data.preferences.zone)) replan(a, today, now,data.preferences.zone)
  }
  data.quickItems=data.quickItems.filter(item=>item.deletedAt===null || item.deletedAt+retention>now)
  data.notes=data.notes.filter(item=>item.deletedAt===null || item.deletedAt+retention>now)
  for (const a of [...data.activities]) if (!active(a) && expiresAt(a)<=now) purge(data,a)
}

export function purge(data:AgendaData, item:Activity) {
  if (active(item)) throw new Error('Envía la actividad a la papelera primero.')
  const series=data.series.find(s=>s.id===item.seriesId)
  if(series && item.originalDate && !series.skipped.includes(item.originalDate)) series.skipped.push(item.originalDate)
  for(const task of data.activities) if(task.blockId===item.id) delete task.blockId
  data.activities=data.activities.filter(a=>a.id!==item.id)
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
    : t.start!==undefined ? interval(t.start,t.start+manualMs(t)) : !date || date === t.day ? manualMs(t) : 0), 0)
    + (data.timer?.activityId === a.id ? interval(data.timer.start, now) : 0)
}

export function overlaps(draft: Draft, other: Activity, zone='America/Bogota') {
  if(!open(other))return false
  const a=interval(draft,zone), b=interval(other,zone)
  if(!a || !b)return false
  return a.start<Math.max(b.end,b.start+1) && b.start<Math.max(a.end,a.start+1)
}

export function deadline(a: Activity, zone: string) {
  if (!a.deadlineDate) return null
  return a.deadlineTime ? atTime(a.deadlineDate, a.deadlineTime, zone) : atTime(addDays(a.deadlineDate,1), '00:00', zone)
}

export function dueState(a: Activity, now: number, zone: string) {
  const limit = deadline(a, zone)
  if(a.completedAt!==null && limit!==null) {
    const late=a.deadlineTime ? a.completedAt>limit : a.completedAt>=limit
    return late?'Completada fuera de plazo':'Completada en plazo'
  }
  if (!open(a)) return null
  if (limit !== null && limit <= now) return 'Plazo vencido'
  if(a.deadlineDate===localDate(now,zone))return 'Vence hoy'
  if (limit !== null && limit - now <= dayMs) return 'Plazo próximo a vencer'
  if (!a.endTime && a.plannedDate && a.plannedDate < localDate(now,zone) && !occupies(a,localDate(now,zone))) return 'Planificación pasada'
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
