import { useEffect, useState } from 'react'

export const sections = {
  dia: 'Mi día', actividades: 'Todas las actividades', calendario: 'Calendario',
  lista:'Lista rápida', notas:'Notas',
  proximas: 'Próximas', eventos:'Eventos', historial: 'Historial', papelera: 'Papelera',
  categorias: 'Categorías', avisos: 'Recordatorios', configuracion: 'Configuración',
}
export type Section = keyof typeof sections
const homeKey='agenda-start'
const lastKey='agenda-last'
function readChoice(key:string) {
  try{return localStorage.getItem(key)??'dia'}catch{return 'dia'}
}
export function initialChoice(){return readChoice(homeKey)}
export function saveChoice(value:string){
  try{localStorage.setItem(homeKey,value);return true}catch{return false}
}
function fromHash(): Section {
  const choice=initialChoice()
  const hash = window.location.hash.slice(1) || (choice==='last'?readChoice(lastKey):choice)
  return Object.hasOwn(sections,hash) ? hash as Section : 'dia'
}

export function useSection() {
  const [section,setSection] = useState(fromHash)
  useEffect(() => {
    const read = () => setSection(fromHash())
    window.addEventListener('hashchange',read)
    return () => window.removeEventListener('hashchange',read)
  },[])
  useEffect(()=>{
    try{localStorage.setItem(lastKey,section)}catch{/* Navegación sin persistencia. */}
  },[section])
  return section
}
