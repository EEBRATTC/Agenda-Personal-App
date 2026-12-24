import * as z from 'zod'
import { dataSchema, currentData, completeData, type AgendaData } from '../domain/model'

const header = { format: z.literal('agenda-eduardo'), exportedAt: z.iso.datetime() }
const backup = z.discriminatedUnion('version', [
  z.object({...header, version:z.literal(1), data:dataSchema}),
  z.object({...header, version:z.literal(2), data:currentData}),
  z.object({...header, version:z.literal(3), data:currentData}),
  z.object({...header, version:z.literal(4), data:completeData}),
])
export function serialize(data: AgendaData, now = Date.now()) {
  return JSON.stringify({ format: 'agenda-eduardo', version: 4, exportedAt: new Date(now).toISOString(), data }, null, 2)
}

export function parseBackup(text: string) {
  try { return backup.parse(JSON.parse(text)) }
  catch { throw new Error('Respaldo inválido. Comprueba el formato, la versión y las relaciones de los datos.') }
}

export function downloadBackup(data: AgendaData) {
  const url = URL.createObjectURL(new Blob([serialize(data)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `agenda-eduardo-${new Date().toISOString().replace(/[:.]/g,'-')}.json`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
