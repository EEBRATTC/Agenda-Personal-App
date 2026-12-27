import { useState, type FormEvent } from 'react'
import type { Actions } from '../../app/useAgenda'
import { dayMs, displayDate } from '../../domain/dates'
import { changeEntry, chronological, resolveQuick, retention, saveQuick } from '../../domain/entries'
import type { AgendaData, Entry, Note, QuickItem } from '../../domain/model'
import Button from '../../shared/components/Button'
import EntryEditor from './EntryEditor'

export type EntryProps = {data:AgendaData; actions:Actions}

function timestamp(data:AgendaData, instant:number) {
  const {zone,clock}=data.preferences
  return new Intl.DateTimeFormat('es-CO',{
    dateStyle:'medium',timeStyle:'medium',timeZone:zone,hour12:clock==='12',
  }).format(instant)
}

function EntryActions({item,actions,edit}:{item:Entry;actions:Actions;edit:()=>void}) {
  return <div className="flex flex-wrap items-center gap-4 text-sm">
    <button className="min-h-11 text-accent" onClick={edit}>Editar</button>
    <button className="min-h-11 text-muted hover:text-danger" disabled={actions.busy}
      onClick={()=>void actions.update(d=>changeEntry(d,item,'trash',Date.now()),'Enviado a la papelera')}>Enviar a papelera</button>
  </div>
}

export function QuickList({data,actions}:EntryProps) {
  const [title,setTitle]=useState('')
  const [editing,setEditing]=useState<QuickItem>()
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('all')
  const items=chronological(data.quickItems)
  const resolved=items.filter(a=>a.completedAt!==null).length
  const shown=items.filter(a=>
    (filter==='all' || (filter==='done')===(a.completedAt!==null)) &&
    (a.title+' '+a.description).toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es')))
  async function add(event:FormEvent) {
    event.preventDefault()
    const input=event.currentTarget.querySelector('input')
    const ok=await actions.update(d=>saveQuick(d,{title,description:'',referenceDate:null},Date.now()))
    if(ok){
      setTitle('')
      input?.focus()
      setQuery('')
      setFilter('all')
    }
  }
  return <>
    <form className="flex gap-2" onSubmit={add}>
      <input className="field flex-1" aria-label="Nuevo elemento" placeholder="Anota un pendiente o una idea" required
        readOnly={actions.busy} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/>
      <Button type="submit" disabled={actions.busy || !title.trim()}>Añadir</Button>
    </form>
    <div className="grid gap-2 sm:grid-cols-[1fr_11rem]">
      <input className="field" type="search" aria-label="Buscar en la lista" placeholder="Buscar en la lista" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className="field" aria-label="Filtrar lista" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="all">Todos</option><option value="open">Pendientes</option><option value="done">Resueltos</option>
      </select>
    </div>
    <p className="text-sm text-muted" role="status"><strong className="text-accent">{items.length-resolved} {items.length-resolved===1?'pendiente':'pendientes'}</strong> · {resolved} {resolved===1?'resuelto':'resueltos'}</p>
    <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
      {shown.map(item=><li key={item.id} className="flex flex-wrap items-start justify-between gap-x-3 p-4">
        <div className="flex min-w-0 flex-auto gap-3 sm:flex-1">
          <label className="-mx-2 flex min-h-11 cursor-pointer items-start px-2 pt-1">
            <input type="checkbox" className="size-5 accent-accent" aria-label={'Resolver '+item.title}
              disabled={actions.busy} checked={item.completedAt!==null}
              onChange={()=>void actions.update(d=>resolveQuick(d,item,Date.now()))}/>
          </label>
          <div className="min-w-0 space-y-1 wrap-anywhere">
            <h2 className={item.completedAt!==null?'text-muted line-through':'font-semibold'}>{item.title}</h2>
            <p className="text-xs text-muted">Creado · {timestamp(data,item.createdAt)}</p>
            {item.completedAt!==null && <p className="text-xs text-accent">Resuelto · {timestamp(data,item.completedAt)}</p>}
            {item.referenceDate && <p className="text-sm">Referencia · {displayDate(item.referenceDate)}</p>}
            {item.description && <p className="whitespace-pre-wrap text-sm">{item.description}</p>}
          </div>
        </div>
        <EntryActions item={item} actions={actions} edit={()=>setEditing(item)}/>
      </li>)}
    </ul>
    {!shown.length && <p className="text-muted">{items.length?'Sin coincidencias.':'Tu lista está vacía.'}</p>}
    {editing && <EntryEditor data={data} actions={actions} item={editing} close={()=>setEditing(undefined)}/>}
  </>
}

export function Notes({data,actions}:EntryProps) {
  const [editing,setEditing]=useState<Note|null>()
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('')
  const shown=data.notes.filter(note=>note.deletedAt===null &&
    (!category || (note.categoryId??'none')===category) &&
    (note.title+' '+note.content).toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es')))
  return <>
    <div className="grid items-center gap-2 sm:grid-cols-[1fr_12rem_auto]">
      <input className="field" type="search" aria-label="Buscar notas" placeholder="Buscar en título y contenido" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className="field" aria-label="Filtrar notas por categoría" value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">Todas las categorías</option><option value="none">Sin categoría</option>
        {data.noteCategories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <Button onClick={()=>setEditing(null)}>Nueva nota</Button>
    </div>
    {!shown.length && <p className="text-muted">No hay notas en esta vista.</p>}
    <div className="grid items-start gap-4 md:grid-cols-2">
      {shown.map(item=><article key={item.id} className="min-w-0 space-y-3 rounded-xl border border-line bg-panel p-5 wrap-anywhere">
        <p className="text-xs font-semibold text-accent">{data.noteCategories.find(c=>c.id===item.categoryId)?.name??'Sin categoría'}</p>
        {item.title && <h2 className="text-lg font-semibold">{item.title}</h2>}
        <p className="max-h-80 overflow-auto whitespace-pre-wrap text-sm leading-6">{item.content}</p>
        <div className="space-y-1 border-t border-line pt-3 text-xs text-muted">
          <p>Creada · {timestamp(data,item.createdAt)}</p><p>Modificada · {timestamp(data,item.updatedAt)}</p>
        </div>
        <EntryActions actions={actions} item={item} edit={()=>setEditing(item)}/>
      </article>)}
    </div>
    {editing!==undefined && <EntryEditor item={editing} data={data} actions={actions} close={()=>setEditing(undefined)}
      saved={()=>{setQuery('');setCategory('')}}/>}
  </>
}

export function EntryTrash({data,actions,now}:EntryProps & {now:number}) {
  const items=[...data.quickItems,...data.notes].filter(item=>item.deletedAt!==null)
  return <>{items.map(item=>{
    const remaining=item.deletedAt!+retention-now
    const label=item.kind==='quick'?'Lista rápida':'Nota'
    const body=item.kind==='quick'?item.description:item.content
    return <article key={item.id} className="space-y-2 rounded-xl border border-line bg-panel p-4 wrap-anywhere">
      <p className="text-sm text-accent">{label}</p>
      <h2 className="font-semibold">{item.title||body.slice(0,100)}</h2>
      {body && <details><summary className="cursor-pointer py-2">Ver detalle</summary><p className="whitespace-pre-wrap">{body}</p></details>}
      <p className="text-xs text-muted">Creación · {timestamp(data,item.createdAt)} · Eliminación · {timestamp(data,item.deletedAt!)} · {Math.max(0,Math.ceil(remaining/dayMs))} días para recuperar</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={remaining<=0 || actions.busy} onClick={()=>void actions.update(d=>changeEntry(d,item,'restore',Date.now()),'Elemento restaurado')}>Restaurar</Button>
        <Button variant="danger" disabled={actions.busy} onClick={()=>{
          if(window.confirm('¿Eliminar definitivamente este elemento? Esta operación es irreversible.'))
            void actions.update(d=>changeEntry(d,item,'purge',Date.now()),'Elemento eliminado')
        }}>Eliminar definitivamente</Button>
      </div>
    </article>
  })}</>
}
