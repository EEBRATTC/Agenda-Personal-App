// Las fechas de calendario se operan en UTC solo como calendario, sin convertirlas en instantes de agenda.
export const minute = 60_000
export const dayMs = 1440 * minute
const formatters = new Map<string, Intl.DateTimeFormat>()

function parts(now: number, zone: string) {
  let formatter = formatters.get(zone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    formatters.set(zone, formatter)
  }
  return Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, p.value]))
}

export function localDate(now: number, zone: string) {
  const p = parts(now, zone)
  return `${p.year}-${p.month}-${p.day}`
}

export function localTime(now: number, zone: string) {
  const p = parts(now, zone)
  return `${p.hour}:${p.minute}`
}

export function atTime(date: string, hour: string, zone: string) {
  const target = Date.parse(`${date}T${hour}:00Z`)
  const asUtc = (instant: number) => Date.parse(`${localDate(instant, zone)}T${localTime(instant, zone)}:00Z`)
  const candidates = [target - dayMs, target, target + dayMs].map(sample => target - (asUtc(sample) - sample))
  const exact = candidates.filter(time => asUtc(time) === target)
  if (exact.length) return Math.min(...exact)
  // En un salto horario, se desplaza hacia delante por la duración del salto.
  return Math.min(...candidates.filter(time => asUtc(time) > target))
}

export function addDays(date: string, quantity: number) {
  return new Date(Date.parse(date) + quantity * dayMs).toISOString().slice(0,10)
}

export function addMonths(date: string, quantity: number) {
  const first = new Date(`${date.slice(0,7)}-01T00:00:00Z`)
  first.setUTCMonth(first.getUTCMonth() + quantity)
  return first.toISOString().slice(0,10)
}

export function displayDate(date: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'full' }) {
  return new Intl.DateTimeFormat('es-CO', { ...options, timeZone: 'UTC' }).format(new Date(date))
}

export function displayTime(time: string, clock: '24' | '12') {
  if (clock === '24') return time
  const [hour, mins] = time.split(':').map(Number)
  return `${hour % 12 || 12}:${String(mins).padStart(2,'0')} ${hour < 12 ? 'a. m.' : 'p. m.'}`
}

export function duration(ms: number) {
  const seconds = Math.floor(Math.max(0, ms) / 1000)
  const mins = Math.floor(seconds / 60)
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`
}

export function normalizeHour(input:string,clock:'12'|'24',period:'am'|'pm') {
  const parts=/^(\d{1,2})(?::([0-5]\d))?$/.exec(input)
  if(!parts)return null
  let hour=Number(parts[1])
  if(clock==='12'){
    if(hour<1 || hour>12)return null
    hour=hour%12+(period==='pm'?12:0)
  }else if(hour>23)return null
  return String(hour).padStart(2,'0')+':'+(parts[2]??'00')
}
