import * as z from 'zod'

export const statuses = ['pending', 'running', 'paused', 'done', 'cancelled'] as const
export const priorities = ['urgent', 'high', 'medium', 'low', 'none'] as const
export const views = ['list', 'schedule', 'priority'] as const
export const types = ['task', 'event', 'block'] as const
export const offsets = [0, 5, 15, 30, 60, 1440] as const
export const categoryColors = ['teal', 'blue', 'violet', 'amber', 'green', 'red'] as const
export const statusLabels = { pending: 'Pendiente', running: 'En progreso', paused: 'Pausada', done: 'Completada', cancelled: 'Cancelada' }
export const priorityLabels = { urgent: 'Urgente', high: 'Alta', medium: 'Media', low: 'Baja', none: 'Sin prioridad' }
export const viewLabels = { list: 'Lista', schedule: 'Horario', priority: 'Prioridad' }
export const typeLabels = { task: 'Tarea', event: 'Evento', block: 'Bloque de tiempo' }
export const colorLabels = { teal: 'Turquesa', blue: 'Azul', violet: 'Violeta', amber: 'Ámbar', green: 'Verde', red: 'Rojo' }

const id = z.uuid()
const day = z.iso.date()
const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const instant = z.number().int().min(0).max(8.64e15 - 86400000 * 31)
const name = z.string().trim().min(1).max(120)

export const categorySchema = z.object({ id, name, color: z.enum(categoryColors) })
const subtaskSchema = z.object({ id, title: name, done: z.boolean() })
const offset = z.union([z.literal(0), z.literal(5), z.literal(15), z.literal(30), z.literal(60), z.literal(1440)])
const reminderSchema = z.object({
  id, offset, important: z.boolean(), snoozedUntil: instant.nullable(),
  confirmedAt: instant.nullable(),
})
const timeRecordSchema = z.discriminatedUnion('kind', [
  z.object({ id, kind: z.literal('timer'), start: instant, end: instant }).refine(t => t.end > t.start),
  z.object({ id, kind: z.literal('manual'), day, minutes: z.number().int().min(1).max(1440) }),
])

export const draftSchema = z.object({
  title: name, description: z.string().max(4000), type: z.enum(types),
  status: z.enum(statuses), priority: z.enum(priorities), categoryId: id.nullable(),
  plannedDate: day.nullable(), startTime: hour.nullable(), endTime: hour.nullable(),
  deadlineDate: day.nullable(), deadlineTime: hour.nullable(), allDay: z.boolean(),
  estimateMinutes: z.number().int().min(1).max(1440).nullable(),
  subtasks: z.array(subtaskSchema), reminders: z.array(reminderSchema),
}).superRefine((a, ctx) => {
  const issue = (key: string, message: string) => ctx.addIssue({ code: 'custom', path: [key], message })
  if (a.type !== 'task' && !a.plannedDate) issue('plannedDate', 'Selecciona una fecha planificada.')
  if ((a.startTime || a.endTime || a.allDay || a.reminders.length) && !a.plannedDate) issue('plannedDate', 'El horario y los avisos necesitan una fecha.')
  if (a.allDay && (a.startTime || a.endTime)) issue('startTime', 'Quita las horas para usar Todo el día.')
  if (a.endTime && (!a.startTime || a.endTime <= a.startTime)) issue('endTime', 'La hora de fin debe ser posterior a la de inicio.')
  if (a.deadlineTime && !a.deadlineDate) issue('deadlineDate', 'Selecciona una fecha límite para esa hora.')
  if (a.reminders.some((r, i) => a.reminders.slice(0,i).some(other => other.offset === r.offset))) issue('reminders', 'Usa un intervalo distinto por aviso.')
})

const activitySchema = z.object({
  ...draftSchema.shape, id, createdAt: instant, updatedAt: instant,
  completedAt: instant.nullable(), cancelledAt: instant.nullable(), deletedAt: instant.nullable(),
  time: z.array(timeRecordSchema),
}).superRefine((activity, ctx) => {
  for (const issue of draftSchema.safeParse(activity).error?.issues ?? []) {
    ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message })
  }
  if ((activity.status === 'done') !== (activity.completedAt !== null)
    || (activity.status === 'cancelled') !== (activity.cancelledAt !== null)) {
    ctx.addIssue({ code: 'custom', message: 'Fechas de estado incoherentes' })
  }
})

export const preferenceSchema = z.object({
  view: z.enum(views), missed: z.enum(['keep', 'move', 'ask']),
  clock: z.enum(['24', '12']), zone: z.string().min(1).max(100).refine(zone => {
    try { new Intl.DateTimeFormat('es', { timeZone: zone }); return true } catch { return false }
  }), reminders: z.boolean(),
})

export const dataSchema = z.object({
  activities: z.array(activitySchema), categories: z.array(categorySchema), preferences: preferenceSchema,
  timer: z.object({ activityId: id, start: instant }).nullable(),
}).superRefine((data, ctx) => {
  const allIds = [...data.categories.map(c => c.id), ...data.activities.flatMap(a =>
    [a.id, ...a.subtasks.map(s => s.id), ...a.reminders.map(r => r.id), ...a.time.map(t => t.id)])]
  const categoryIds = new Set(data.categories.map(c => c.id))
  const active = data.activities.find(a => a.id === data.timer?.activityId)
  const periods = data.activities.flatMap(a => a.time.filter(t => t.kind === 'timer')).sort((a,b) => a.start - b.start)
  const overlap = periods.some((period, i) => i > 0 && period.start < periods[i - 1].end)
  if (new Set(allIds).size !== allIds.length
    || data.activities.some(a => a.categoryId && !categoryIds.has(a.categoryId))
    || (data.timer && (!active || active.deletedAt !== null || active.status !== 'running' || periods.some(t => t.end > data.timer!.start)))
    || overlap) {
    ctx.addIssue({ code: 'custom', message: 'Hay identificadores duplicados, relaciones inválidas o cronómetros solapados.' })
  }
})

export type Activity = z.infer<typeof activitySchema>
export type Draft = z.infer<typeof draftSchema>
export type Category = z.infer<typeof categorySchema>
export type Preferences = z.infer<typeof preferenceSchema>
export type AgendaData = z.infer<typeof dataSchema>
export type Status = Activity['status']
export type View = Preferences['view']

export function emptyData(): AgendaData {
  return { activities: [], categories: [], timer: null, preferences: {
    view: 'list', missed: 'keep', clock: '24', zone: 'America/Bogota', reminders: true,
  } }
}

export function emptyDraft(date: string | null = null): Draft {
  return { title: '', description: '', type: 'task', status: 'pending', priority: 'none', categoryId: null,
    plannedDate: date, startTime: null, endTime: null, deadlineDate: null, deadlineTime: null,
    allDay: false, estimateMinutes: null, subtasks: [], reminders: [] }
}

export function toDraft(activity: Activity): Draft {
  return z.object(draftSchema.shape).parse(activity)
}
