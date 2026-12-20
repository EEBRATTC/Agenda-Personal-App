import { open } from './activities'
import { atTime, minute } from './dates'
import type { AgendaData } from './model'

export function remindersFor(data: AgendaData, now: number) {
  const zone = data.preferences.zone
  return data.activities.flatMap(activity => activity.reminders.flatMap(reminder => {
    if (!activity.plannedDate) return []
    const due = reminder.snoozedUntil ?? atTime(activity.plannedDate, activity.startTime ?? '09:00', zone) - reminder.offset * minute
    const state = reminder.confirmedAt !== null ? 'Confirmado'
      : !open(activity) ? 'Archivado'
      : due <= now && data.preferences.reminders ? 'Pendiente' : 'Programado'
    return [{ activity, reminder, due, state }]
  })).sort((a,b) => Number(b.reminder.important) - Number(a.reminder.important) || a.due - b.due)
}
