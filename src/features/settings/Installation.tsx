import { useEffect, useState } from 'react'
import { activate, checkUpdate, install, usePwa } from '../../app/pwa'
import { sections, initialChoice, saveChoice } from '../../app/navigation'
import Button from '../../shared/components/Button'

export default function Installation({busy,dirty}:{busy:boolean;dirty:boolean}) {
  const pwa=usePwa()
  const [home,setHome]=useState(initialChoice)
  const [warning,setWarning]=useState('')
  const [persistent,setPersistent]=useState<boolean>()
  const [storage,setStorage]=useState('')
  useEffect(()=>{
    navigator.storage?.persisted?.().then(setPersistent).catch(()=>setStorage('No se pudo consultar el almacenamiento.'))
  },[])
  async function requestStorage(){
    try{
      const ok=await navigator.storage.persist()
      setPersistent(ok)
      setStorage(ok?'':'El navegador no concedió persistencia. Exporta respaldos periódicamente.')
    }catch{setStorage('El navegador no permite esta solicitud.')}
  }
  return <section className="space-y-3 rounded-xl border border-line bg-panel p-4 text-sm">
    <h2 className="text-base font-semibold">Instalación e inicio</h2>
    <p>Agenda Eduardo · V{__AGENDA_VERSION__} · {pwa.standalone?'Ventana independiente':'Pestaña del navegador'}</p>
    <p className="break-all text-muted">Datos locales en {location.origin} · exclusivos de este perfil.</p>
    <p>Si llegas desde otro puerto o navegador, exporta allí un respaldo e impórtalo aquí antes de trabajar. No hay sincronización entre dispositivos.</p>
    {import.meta.env.PROD?<div className="space-y-2">
      <p role="status" className={pwa.ready?'text-accent':'text-warning'}>{pwa.ready?'Disponible sin conexión':'Uso sin conexión aún sin confirmar'}</p>
      {dirty && (pwa.activated || pwa.waiting) && <p>Termina los cambios pendientes para actualizar.</p>}
      {pwa.message && <p role="status">{pwa.message}</p>}
      <div className="flex flex-wrap gap-2">
        {pwa.prompt && !pwa.standalone && <Button onClick={()=>void install()}>Instalar Agenda Eduardo</Button>}
        {pwa.ready && (pwa.waiting || pwa.activated
          ?<Button disabled={busy || dirty} onClick={activate}>{pwa.activated?'Abrir nueva versión':'Activar actualización'}</Button>
          :<Button variant="secondary" disabled={pwa.checking} onClick={()=>void checkUpdate()}>Buscar actualizaciones</Button>)}
      </div>
    </div>:<p className="text-warning">Desarrollo · instalación y caché sin conexión desactivadas. Exporta aquí antes de cambiar de origen.</p>}
    <label className="block">Pantalla inicial
      <select className="field" value={home} onChange={event=>{
        const next=event.target.value
        if(saveChoice(next)){setHome(next);setWarning('')}
        else setWarning('No se pudo guardar esta preferencia en el navegador.')
      }}>
        {(['dia','actividades','lista','notas','calendario'] as const).map(key=><option key={key} value={key}>{sections[key]}</option>)}
        <option value="last">Última sección utilizada</option>
      </select>
    </label>
    {warning && <p role="alert">{warning}</p>}
    <details>
      <summary className="cursor-pointer py-3 text-accent">Instalar y abrir al iniciar sesión</summary>
      <div className="space-y-2 text-muted">
        <p>En Edge usa el icono de instalación de la barra de direcciones o su menú Aplicaciones. Abre la agenda desde Inicio o crea un acceso directo desde edge://apps.</p>
        <p>En edge://apps abre las opciones de Agenda Eduardo y activa o desactiva el inicio automático al iniciar sesión. Windows abre una ventana. Al cerrarla pueden dejar de emitirse avisos.</p>
        <p>En el teléfono necesitas una dirección HTTPS accesible. En Chrome para Android usa Instalar aplicación. En Safari para iPhone usa Compartir → Añadir a pantalla de inicio.</p>
      </div>
    </details>
    <p className="text-muted">Almacenamiento · {persistent===undefined?'sin confirmar':persistent?'persistente':'normal'}. La persistencia reduce el riesgo de liberación automática. Conserva tus respaldos.</p>
    {persistent===false && typeof navigator.storage?.persist==='function' && <Button variant="secondary" onClick={()=>void requestStorage()}>Solicitar almacenamiento persistente</Button>}
    {storage && <p role="status">{storage}</p>}
  </section>
}
