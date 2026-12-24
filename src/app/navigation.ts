import { useEffect, useState } from 'react'

export const sections = {
  dia: 'Mi día', actividades: 'Todas las actividades', calendario: 'Calendario',
  lista:'Lista rápida', notas:'Notas',
  proximas: 'Próximas', eventos:'Eventos', historial: 'Historial', papelera: 'Papelera',
  categorias: 'Categorías', avisos: 'Recordatorios', configuracion: 'Configuración',
}
export type Section = keyof typeof sections
function fromHash(): Section {
  const hash = window.location.hash.slice(1)
  return Object.hasOwn(sections,hash) ? hash as Section : 'dia'
}

export function useSection() {
  const [section,setSection] = useState(fromHash)
  useEffect(() => {
    const read = () => setSection(fromHash())
    window.addEventListener('hashchange',read)
    return () => window.removeEventListener('hashchange',read)
  },[])
  return section
}
