import type { Activity, AgendaData } from './model'
import { active, getActivity, purge, restoreActivity, trash } from './activities'

export type BulkAction = 'trash'|'restore'|'purge'

export function applyBatch(data:AgendaData, selected:Activity[], action:BulkAction, now:number) {
  const current = selected.map(snapshot=>{
    const item = getActivity(data,snapshot.id)
    if(active(item)!==(action==='trash') || JSON.stringify(item)!==JSON.stringify(snapshot))
      throw new Error('La selección cambió en otra pestaña. Revisa las actividades.')
    return item
  })
  for(const item of current) {
    if(action==='trash') trash(data,item.id,now)
    else if(action==='restore') restoreActivity(data,item.id,now)
    else purge(data,item)
  }
}
