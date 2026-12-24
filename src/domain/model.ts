import * as z from 'zod'

export const statuses = ['pending', 'running', 'paused', 'done', 'cancelled'] as const
export const priorities = ['urgent', 'high', 'medium', 'low', 'none'] as const
export const views = ['list', 'schedule', 'priority'] as const
export const types = ['task', 'event', 'block'] as const
export const offsets = [0, 5, 15, 30, 60, 1440] as const
export const categoryColors = ['teal', 'blue', 'violet', 'amber', 'green', 'red', 'pink', 'orange', 'cyan', 'slate'] as const
export const statusLabels = { pending: 'Pendiente', running: 'En progreso', paused: 'Pausada', done: 'Completada', cancelled: 'Cancelada' }
export const priorityLabels = { urgent: 'Urgente', high: 'Alta', medium: 'Media', low: 'Baja', none: 'Sin prioridad' }
export const viewLabels = { list: 'Lista', schedule: 'Horario', priority: 'Prioridad' }
export const typeLabels = { task: 'Tarea', event: 'Evento', block: 'Bloque de tiempo' }
export const colorLabels = { teal: 'Turquesa', blue: 'Azul', violet: 'Violeta', amber: 'Ámbar', green: 'Verde', red: 'Rojo', pink:'Rosa', orange:'Naranja', cyan:'Cian', slate:'Pizarra' }

const id = z.uuid()
const day = z.iso.date()
const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const instant = z.number().int().min(0).max(8.64e15 - 86400000 * 31)
const name = z.string().trim().min(1).max(120)

export const categorySchema = z.object({ id, name, color: z.enum(categoryColors) })
const subtaskSchema = z.object({ id, title: name, done: z.boolean() })
const offset = z.union([z.literal(0), z.literal(5), z.literal(15), z.literal(30), z.literal(60), z.literal(1440)])
export const reminderSchema = z.object({
  id, offset, reference:z.enum(['start','deadline']).optional(), referenceTime:hour.optional(), important: z.boolean(), snoozedUntil: instant.nullable(),
  confirmedAt: instant.nullable(),
})
const timeRecordSchema = z.discriminatedUnion('kind', [
  z.object({ id, kind: z.literal('timer'), start: instant, end: instant }).refine(t => t.end > t.start),
  z.object({ id, kind: z.literal('manual'), day, minutes: z.number().int().min(1).max(1440).optional(), seconds:z.number().int().positive().max(86400).optional(), start:instant.optional() }).refine(t=>(t.minutes===undefined)!==(t.seconds===undefined)),
])

export const draftSchema = z.object({
  title: name, description: z.string().max(4000), type: z.enum(types),
  status: z.enum(statuses), priority: z.enum(priorities), categoryId: id.nullable(),
  endDate: day.optional(), plannedDate: day.nullable(), startTime: hour.nullable(), endTime: hour.nullable(),
  deadlineDate: day.nullable(), deadlineTime: hour.nullable(), allDay: z.boolean(),
  estimateMinutes: z.number().int().min(1).max(1440).nullable(),
  subtasks: z.array(subtaskSchema), reminders: z.array(reminderSchema),
}).superRefine((a, ctx) => {
  const issue = (key: string, message: string) => ctx.addIssue({ code: 'custom', path: [key], message })
  if (a.type !== 'task' && !a.plannedDate) issue('plannedDate', 'Selecciona una fecha planificada.')
  if ((a.startTime || a.endTime || a.allDay || a.reminders.some(r=>r.reference!=='deadline')) && !a.plannedDate) issue('plannedDate', 'El horario y los avisos de inicio necesitan una fecha planificada.')
  if (a.allDay && (a.startTime || a.endTime)) issue('startTime', 'Quita las horas para usar Todo el día.')
  if(a.endDate && (!a.plannedDate || !a.startTime || !a.endTime || a.endDate<a.plannedDate)) issue('endDate','Indica un inicio y un fin completos, en orden cronológico.')
  if (a.endTime && (!a.startTime || ((!a.endDate || a.endDate===a.plannedDate) && a.endTime <= a.startTime))) issue('endTime', 'La hora de fin debe ser posterior a la de inicio.')
  if (a.deadlineTime && !a.deadlineDate) issue('deadlineTime', 'Selecciona una fecha límite para esa hora.')
  if (a.reminders.some(r=>r.reference==='deadline' && (!a.deadlineDate || !(a.deadlineTime || r.referenceTime)))) issue('reminders','El aviso de límite necesita fecha límite y una hora de referencia.')
  if (a.reminders.some((r, i) => a.reminders.slice(0,i).some(other => other.offset === r.offset && (other.reference ?? 'start') === (r.reference ?? 'start') && (r.reference !== 'deadline' || a.deadlineTime || other.referenceTime === r.referenceTime)))) issue('reminders', 'Usa un intervalo distinto por aviso.')
})

const activitySchema = z.object({
  ...draftSchema.shape, reviewed:z.object({day,plan:day}).optional(), blockId:id.optional(), seriesId:id.optional(), originalDate:day.optional(), id, createdAt: instant, updatedAt: instant,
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
  tone:z.enum(['soft','standard','strong','alarm']).optional(), volume:z.number().int().min(0).max(100).optional(),
  sound:z.boolean().default(false), browserNotices:z.boolean().default(false), mode:z.enum(['full','minimal']).default('full'), reminderTime:hour.default('09:00'), view: z.enum(views), missed: z.enum(['keep', 'move', 'ask']),
  clock: z.enum(['24', '12']), zone: z.string().min(1).max(100).refine(zone => {
    try { new Intl.DateTimeFormat('es', { timeZone: zone }); return true } catch { return false }
  }), reminders: z.boolean(),
})

export const independentSchema = z.object({id, message:name, date:day, hour, important:z.boolean(), snoozedUntil:instant.nullable(), confirmedAt:instant.nullable()})
const seriesSchema = z.object({id, start:day, end:day.nullable(), template:draftSchema, skipped:z.array(day)})
const entryFields = { id, createdAt:instant, updatedAt:instant, deletedAt:instant.nullable() }
export const quickSchema = z.object({
  ...entryFields, kind:z.literal('quick'), title:name, description:z.string().max(4000),
  referenceDate:day.nullable(), completedAt:instant.nullable(),
})
export const noteSchema = z.object({
  ...entryFields, kind:z.literal('note'), title:z.string().trim().max(120),
  content:z.string().max(100000).refine(value=>Boolean(value.trim())), categoryId:id.nullable(),
})
const noteCategorySchema = z.object({id,name})
export type QuickItem = z.infer<typeof quickSchema>
export type Note = z.infer<typeof noteSchema>
export type Entry = QuickItem | Note

export const dataSchema = z.object({
  quickItems:z.array(quickSchema).default([]),
  notes:z.array(noteSchema).default([]),
  noteCategories:z.array(noteCategorySchema).default([]),
  series:z.array(seriesSchema).default([]), independent:z.array(independentSchema).default([]), activities: z.array(activitySchema), categories: z.array(categorySchema), preferences: preferenceSchema,
  timer: z.object({ activityId: id, start: instant }).nullable(),
}).superRefine((data, ctx) => {
  const noteIds = new Set(data.noteCategories.map(c=>c.id))
  if(noteIds.size!==data.noteCategories.length || data.notes.some(note=>note.categoryId && !noteIds.has(note.categoryId)))
    ctx.addIssue({code:'custom',message:'Categoría de nota inválida.'})
  const allIds = [...noteIds,...data.quickItems.map(a=>a.id),...data.notes.map(a=>a.id),...data.series.map(s=>s.id), ...data.independent.map(r=>r.id), ...data.categories.map(c => c.id), ...data.activities.flatMap(a =>
    [a.id, ...a.subtasks.map(s => s.id), ...a.reminders.map(r => r.id), ...a.time.map(t => t.id)])]
  const categoryIds = new Set(data.categories.map(c => c.id))
  const active = data.activities.find(a => a.id === data.timer?.activityId)
  const periods = data.activities.flatMap(a => a.time.filter(t => t.kind === 'timer')).sort((a,b) => a.start - b.start)
  const overlap = periods.some((period, i) => i > 0 && period.start < periods[i - 1].end)
  const byId = new Map(data.activities.map(a=>[a.id,a]))
  const seriesIds = new Set(data.series.map(s=>s.id))
  const occurrences = data.activities.filter(a=>a.seriesId).map(a=>a.seriesId+'|'+a.originalDate)
  if (new Set(occurrences).size!==occurrences.length || data.series.some(s=>s.template.type!=='task' || s.template.deadlineDate || (s.template.categoryId && !categoryIds.has(s.template.categoryId))) ||
      data.activities.some(a=>(a.blockId && (a.type!=='task'||byId.get(a.blockId)?.type!=='block')) || (!!a.seriesId !== !!a.originalDate) || (a.seriesId && !seriesIds.has(a.seriesId)))) {
    ctx.addIssue({code:'custom',message:'Relación de bloque o rutina inválida.'})
  }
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
// Los valores de migración solo deben suplir campos ausentes en el formato anterior.
export const currentData = dataSchema.safeExtend({
  series: dataSchema.shape.series.unwrap(),
  independent: dataSchema.shape.independent.unwrap(),
  preferences: preferenceSchema.safeExtend({
    mode: preferenceSchema.shape.mode.unwrap(),
    reminderTime: preferenceSchema.shape.reminderTime.unwrap(),
  }),
})
export const completeData=currentData.safeExtend({
  quickItems:dataSchema.shape.quickItems.unwrap(),
  notes:dataSchema.shape.notes.unwrap(),
  noteCategories:dataSchema.shape.noteCategories.unwrap(),
})

export type AgendaData = z.infer<typeof dataSchema>
export type Status = Activity['status']
export type View = Preferences['view']

export function emptyData(): AgendaData {
  return { quickItems:[], notes:[], noteCategories:[], series:[], independent:[], activities: [], categories: [], timer: null, preferences: {
    sound:false, browserNotices:false, mode:'full', reminderTime:'09:00', view: 'list', missed: 'keep', clock: '24', zone: 'America/Bogota', reminders: true,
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
