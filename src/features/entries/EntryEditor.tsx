import { useState, type FormEvent } from 'react'
import type { Entry } from '../../domain/model'
import { saveNote,saveQuick } from '../../domain/entries'
import Modal from '../../shared/components/Modal'
import Button from '../../shared/components/Button'
import type { EntryProps } from './Entries'

type Props = EntryProps & {item:Entry|null; close:()=>void; saved?:()=>void}

export default function EntryEditor({item,data,actions,close,saved}:Props) {
  const quick=item?.kind==='quick'
  const initialBody=quick?item.description:item?.content??''
  const initialOption=quick?item.referenceDate:item?.categoryId
  const [title,setTitle]=useState(item?.title??'')
  const [body,setBody]=useState(initialBody)
  const [option,setOption]=useState(initialOption??'')
  const [category,setCategory]=useState('')
  const [confirm,setConfirm]=useState(false)
  function requestClose(){
    if(actions.busy)return
    if(title!==(item?.title??'') || body!==initialBody || option!==(initialOption??'') || category)setConfirm(true)
    else close()
  }
  async function submit(event:FormEvent){
    event.preventDefault()
    const ok=await actions.update(d=>{
      if(quick)saveQuick(d,{title,description:body,referenceDate:option||null},Date.now(),item)
      else saveNote(d,{title,content:body,categoryId:option||null},category,Date.now(),item??undefined)
    })
    if(ok){saved?.();close()}
  }
  return <Modal title={quick?'Editar elemento':item?'Editar nota':'Nueva nota'} close={requestClose}>
    <form className="space-y-4" onSubmit={submit}>
      <label className="block">{quick?'Título':'Título (opcional)'}
        <input className="field" data-initial-focus required={quick} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/>
      </label>
      <label className="block">{quick?'Descripción (opcional)':'Contenido'}
        <textarea className="field" required={!quick} rows={quick?4:8} maxLength={quick?4000:100000} value={body} onChange={e=>setBody(e.target.value)}/>
      </label>
      {quick?<label className="block">Fecha de referencia (opcional)
        <input className="field" type="date" value={option} onChange={e=>setOption(e.target.value)}/>
        <span className="text-xs text-muted">Informativa, sin vencimiento.</span>
      </label>:<>
        <label className="block">Categoría de nota
          <select className="field" disabled={Boolean(category.trim())} value={option} onChange={e=>setOption(e.target.value)}>
            <option value="">Sin categoría</option>
            {data.noteCategories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="block">Nueva categoría (opcional)
          <input className="field" maxLength={120} value={category} onChange={e=>setCategory(e.target.value)} placeholder="Se asignará al guardar"/>
        </label>
      </>}
      {actions.error && <p role="alert" className="text-danger">{actions.error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={actions.busy || !(quick?title:body).trim()}>{quick?'Guardar elemento':'Guardar nota'}</Button>
        <Button variant="secondary" onClick={requestClose}>Cancelar</Button>
      </div>
    </form>
    {confirm && <Modal confirmation title="¿Descartar los cambios sin guardar?" close={()=>setConfirm(false)}>
      <div className="flex flex-wrap gap-2">
        <Button data-initial-focus onClick={()=>setConfirm(false)}>Continuar edición</Button>
        <Button variant="danger" onClick={close}>Descartar</Button>
      </div>
    </Modal>}
  </Modal>
}
