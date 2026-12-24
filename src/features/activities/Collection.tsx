import { Bulk } from './Bulk'
import { comparePlans } from '../../domain/planning'
import { useState } from 'react'
import { active, dueState } from '../../domain/activities'
import { priorities, priorityLabels, statuses, statusLabels, type AgendaData } from '../../domain/model'
import Button from '../../shared/components/Button'
import { ActivityList, type RowProps } from './ActivityList'

const input = 'min-h-11 min-w-0 rounded-lg border border-control bg-canvas px-3 py-2 text-sm'
const defaults = { query:'', status:'', priority:'', category:'', date:'', scope:'' }

export default function Collection({ data, row }: { data: AgendaData; row: RowProps }) {
  const [filters,setFilters] = useState(()=>{
    try{return {...defaults,...JSON.parse(sessionStorage.getItem('agenda-list-filters')??'{}')} as typeof defaults}catch{return defaults}
  })
  const query = filters.query.trim().toLocaleLowerCase('es')
  const items = data.activities.filter(a=>active(a)
    && (!query || `${a.title} ${a.description}`.toLocaleLowerCase('es').includes(query))
    && (!filters.status || a.status===filters.status)
    && (!filters.priority || a.priority===filters.priority)
    && (!filters.category || (a.categoryId ?? 'uncategorized')===filters.category)
    && (!filters.date || a.plannedDate===filters.date)
    && (filters.scope==='late' ? dueState(a,row.now,data.preferences.zone)==='Plazo vencido'
      : filters.scope==='undated' ? !a.plannedDate : true))
    .sort(comparePlans)
  function set(key:keyof typeof filters,value:string) { const next={...filters,[key]:value};setFilters(next);sessionStorage.setItem('agenda-list-filters',JSON.stringify(next)) }
  return <div className="space-y-4">
    <div className="grid gap-2 rounded-xl border border-line bg-panel p-3 sm:grid-cols-2 xl:grid-cols-3">
      <input className={input} type="search" aria-label="Buscar actividades" placeholder="Buscar título o descripción" value={filters.query} onChange={e=>set('query',e.target.value)} />
      <select className={input} aria-label="Filtrar por estado" value={filters.status} onChange={e=>set('status',e.target.value)}><option value="">Todos los estados</option>{statuses.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select>
      <select className={input} aria-label="Filtrar por prioridad" value={filters.priority} onChange={e=>set('priority',e.target.value)}><option value="">Todas las prioridades</option>{priorities.map(s=><option key={s} value={s}>{priorityLabels[s]}</option>)}</select>
      <select className={input} aria-label="Filtrar por categoría" value={filters.category} onChange={e=>set('category',e.target.value)}><option value="">Todas las categorías</option><option value="uncategorized">Sin categoría</option>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input className={input} type="date" aria-label="Filtrar por fecha planificada" value={filters.date} onChange={e=>set('date',e.target.value)} />
      <select className={input} aria-label="Filtrar por planificación o vencimiento" value={filters.scope} onChange={e=>set('scope',e.target.value)}><option value="">Todas las fechas</option><option value="late">Plazo vencido</option><option value="undated">Sin fecha</option></select>
      <Button variant="secondary" onClick={()=>{setFilters(defaults);sessionStorage.removeItem('agenda-list-filters')}}>Restablecer filtros</Button>
    </div>
    <p className="text-sm text-muted">{items.length} actividades</p>
    <Bulk key={JSON.stringify(filters)} items={items} actions={row.actions}/>
    <ActivityList items={items} row={row} empty="Ninguna actividad coincide. Ajusta los filtros o crea una tarea." />
  </div>
}
