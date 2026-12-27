import { useCallback, useEffect, useRef, useState } from 'react'
import { IndexedAgenda, type Change } from '../data/repository'
import { maintain } from '../domain/activities'
import { materialize } from '../domain/routines'
import { localDate } from '../domain/dates'
import type { AgendaData } from '../domain/model'

const repository = new IndexedAgenda()
const claimNotices=(now:number)=>repository.claimNotices(now)

export function useAgenda() {
  const [data, setData] = useState<AgendaData>()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now)
  const pending = useRef(false)
  const channel = useRef<BroadcastChannel | null>(null)
  const today = data ? localDate(now, data.preferences.zone) : ''
  const missed = data?.preferences.missed
  const timerRunning = Boolean(data?.timer)

  const load = useCallback(async () => {
    try { setData(await repository.read());setError('') }
    catch (err) { setError(err instanceof Error ? err.message : 'Revisa el almacenamiento y recarga la agenda.') }
  }, [])

  const update = useCallback(async <T,>(change: Change<T>, message = '') => {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { data: next } = await repository.update(change)
      setData(next)
      channel.current?.postMessage('changed')
      setNotice(message)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar los cambios.')
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    const connection = new BroadcastChannel('agenda-eduardo')
    channel.current = connection
    let mounted = true
    let generation = 0
    const refresh = () => {
      const current = ++generation
      void repository.read().then(next => {
        if (mounted && current === generation && !pending.current) setData(next)
      }).catch((err:unknown) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Cierra las pestañas antiguas y recarga la agenda.')
      })
    }
    connection.onmessage = refresh
    const onFocus = () => { refresh(); setNow(Date.now()) }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    refresh()
    return () => {
      mounted = false
      connection.close()
      channel.current = null
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [])

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), timerRunning ? 1000 : 15000)
    return () => clearInterval(interval)
  }, [timerRunning])

  useEffect(() => {
    if (!today) return
    let cancelled = false
    void repository.update(current => maintain(current, Date.now())).then(({ data: next }) => {
      if (!cancelled && !pending.current) {
        setData(next)
        channel.current?.postMessage('changed')
      }
    }).catch(() => { if (!cancelled) setError('No pudimos revisar la papelera y los pendientes.') })
    return () => { cancelled = true }
  }, [today, missed])

  const generate=useCallback(async (from:string,to:string)=>{
    try {
      const {data:next,result:added}=await repository.update(current=>{
        const count=current.activities.length
        materialize(current,from,to,Date.now())
        return current.activities.length!==count
      })
      if(added){if(!pending.current)setData(next);channel.current?.postMessage('changed')}
    } catch {setError('No pudimos cargar las rutinas de este intervalo. Recarga la agenda.')}
  },[])

  async function restore(next: AgendaData, expected?:AgendaData) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const imported = structuredClone(next)
      maintain(imported, Date.now())
      setData(await repository.restore(imported,expected))
      channel.current?.postMessage('changed')
      setNotice('Respaldo restaurado. Puedes descargar la copia anterior desde Configuración.')
      return true
    } catch (err) {
      setError(err instanceof Error?err.message:'No pudimos restaurar el respaldo. Se conservaron los datos anteriores.')
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return { data, now, claimNotices, today, notice, error, busy, update, generate, restore, load, recovery: () => repository.recovery() }
}

export type Agenda = ReturnType<typeof useAgenda>
export type Actions = Pick<Agenda, 'update' | 'busy' | 'error'>
