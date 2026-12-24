import { noteSchema, quickSchema, type AgendaData, type Entry, type Note, type QuickItem } from './model'
import { dayMs } from './dates'

export const retention = 30 * dayMs

function current<T extends Entry>(items:T[], expected:T) {
  const found=items.find(item=>item.id===expected.id)
  if(!found || JSON.stringify(found)!==JSON.stringify(expected))
    throw new Error('El elemento cambió en otra pestaña. Vuelve a abrirlo.')
  return found
}

function base(now:number) {
  return {id:crypto.randomUUID(),createdAt:now,updatedAt:now,deletedAt:null}
}

export function saveQuick(data:AgendaData, fields:Pick<QuickItem,'title'|'description'|'referenceDate'>, now:number, previous?:QuickItem) {
  const item=previous && current(data.quickItems,previous)
  const parsed=quickSchema.safeParse({
    ...(item??base(now)),kind:'quick',title:fields.title,description:fields.description,
    referenceDate:fields.referenceDate,completedAt:item?.completedAt??null,updatedAt:now,
  })
  if(!parsed.success || item?.deletedAt!=null)throw new Error('Revisa el título y la fecha de referencia.')
  if(item)Object.assign(item,parsed.data)
  else data.quickItems.push(parsed.data)
  return parsed.data
}

export function resolveQuick(data:AgendaData, previous:QuickItem, now:number) {
  const item=current(data.quickItems,previous)
  if(item.deletedAt!==null)throw new Error('Restaura el elemento primero.')
  item.completedAt=item.completedAt===null?now:null
  item.updatedAt=now
}

export function saveNote(data:AgendaData, fields:Pick<Note,'title'|'content'|'categoryId'>, category:string, now:number, previous?:Note) {
  const item=previous && current(data.notes,previous)
  const name=category.trim()
  const existing=data.noteCategories.find(c=>c.name.localeCompare(name,'es',{sensitivity:'accent'})===0)
  const categoryId=name ? existing?.id??crypto.randomUUID() : fields.categoryId
  if(!name && categoryId && !data.noteCategories.some(c=>c.id===categoryId))throw new Error('Revisa la categoría.')
  const parsed=noteSchema.safeParse({
    ...(item??base(now)),kind:'note',title:fields.title,content:fields.content,categoryId,updatedAt:now,
  })
  if(!parsed.success || name.length>120 || item?.deletedAt!=null)throw new Error('Revisa el contenido y la categoría de la nota.')
  if(name && !existing)data.noteCategories.push({id:categoryId!,name})
  if(item)Object.assign(item,parsed.data)
  else data.notes.push(parsed.data)
  return parsed.data
}

export function changeEntry(data:AgendaData, snapshot:Entry, action:'trash'|'restore'|'purge', now:number) {
  const items:Entry[]=snapshot.kind==='quick'?data.quickItems:data.notes
  const item=current(items,snapshot)
  if(action==='trash' && item.deletedAt===null)item.deletedAt=now
  else if(action==='restore' && item.deletedAt!==null && now<item.deletedAt+retention)item.deletedAt=null
  else if(action==='purge' && item.deletedAt!==null){
    items.splice(items.indexOf(item),1)
    return
  } else throw new Error('El elemento ya no está disponible para esa operación.')
  item.updatedAt=now
}

export function chronological(items:QuickItem[]) {
  return items.filter(item=>item.deletedAt===null).sort((a,b)=>a.createdAt-b.createdAt)
}
