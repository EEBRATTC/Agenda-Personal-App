import { useState } from 'react'
import { categoryColors, categorySchema, colorLabels, type Category } from '../../domain/model'
import type { Actions } from '../../app/useAgenda'
import Button from '../../shared/components/Button'

export default function InlineCategory({actions,finish}:{actions:Actions;finish:(id?:string)=>void}) {
  const [name,setName]=useState(''),[color,setColor]=useState<Category['color']>('teal')
  const [error,setError]=useState('')
  async function add(){
    const parsed=categorySchema.safeParse({id:crypto.randomUUID(),name,color})
    if(!parsed.success){setError('Escribe un nombre válido.');return}
    if(await actions.update(d=>{
      if(d.categories.some(c=>c.name.toLowerCase()===parsed.data.name.toLowerCase())) throw new Error('Ya existe una categoría con ese nombre.')
      d.categories.push(parsed.data)
    })) finish(parsed.data.id)
  }
  return <fieldset className="space-y-2 rounded-lg border border-line p-3"><legend>Nueva categoría</legend>
    <label>Nombre de categoría<input className="field" maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Color<select className="field" value={color} onChange={e=>setColor(e.target.value as Category['color'])}>{categoryColors.map(c=><option value={c} key={c}>{colorLabels[c]}</option>)}</select></label>
    {(error||actions.error)&&<p role="alert">{error||actions.error}</p>}
    <Button disabled={actions.busy} onClick={()=>void add()}>Crear categoría</Button> <Button variant="secondary" onClick={()=>finish()}>Cancelar categoría</Button>
  </fieldset>
}
