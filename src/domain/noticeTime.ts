import { atTime, minute } from './dates'
import type { Draft } from './model'

export function noticeTime(a: Draft, r: Draft['reminders'][number], zone: string) {
  const limit=r.reference==='deadline'
  const day=limit?a.deadlineDate:a.plannedDate
  const hour=limit?(a.deadlineTime || r.referenceTime):(a.startTime || r.referenceTime || '09:00')
  return day && hour ? atTime(day,hour,zone)-r.offset*minute : null
}
