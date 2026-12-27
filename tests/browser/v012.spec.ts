import { chromium, test, expect, type BrowserContext, type Page } from '@playwright/test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { emptyData, emptyDraft, type AgendaData } from '../../src/domain/model'
import { saveActivity } from '../../src/domain/activities'
import { atTime } from '../../src/domain/dates'

const day='2026-12-22',next='2026-12-23',now=atTime(day,'12:00','America/Bogota')
const main=(p:Page)=>p.getByRole('main')
const dialog=(p:Page)=>p.getByRole('dialog')
const btn=(p:Page,name:string)=>main(p).getByRole('button',{name,exact:true})
async function shot(page:Page,name:string){
  const dir=process.env.AGENDA_SCREENSHOTS
  if(dir)await page.screenshot({path:join(dir,'v012-'+name+'.png')})
}
async function blank(page:Page){
  await page.route('**/fixture-origin',route=>route.fulfill({contentType:'text/html',body:'<title>Laboratorio</title>'}))
  await page.goto('/fixture-origin')
}
async function seed(page:Page,data:unknown,version=2){
  await blank(page)
  await page.evaluate(({data,version})=>new Promise<void>((resolve,reject)=>{
    const req=indexedDB.open('agenda-eduardo',version)
    req.onupgradeneeded=()=>req.result.createObjectStore('agenda')
    req.onsuccess=()=>{const db=req.result,tx=db.transaction('agenda','readwrite');tx.objectStore('agenda').put(data,'current');tx.oncomplete=()=>{db.close();resolve()}}
    req.onerror=()=>reject(req.error)
  }),{data,version})
}
async function open(page:Page,data:AgendaData,section='#dia'){
  await seed(page,data);await page.clock.setFixedTime(now);await page.goto('/'+section)
  await expect(main(page).getByRole('heading',{level:1})).toBeVisible()
}
test('R18 y R19 · pie visible, tres salidas, foco y borrador en móvil',async({page})=>{
  await page.setViewportSize({width:360,height:740});await open(page,emptyData())
  await btn(page,'Formulario completo').click()
  const d=dialog(page),save=d.getByRole('button',{name:'Guardar actividad'})
  const title=d.getByLabel('Título',{exact:true})
  await title.fill('Borrador de ensayo')
  await d.getByRole('button',{name:'Añadir subtarea'}).click()
  await d.getByLabel('Subtarea 1',{exact:true}).fill('Paso conservado')
  await expect(save).toBeInViewport({ratio:1});await shot(page,'formulario-movil')
  for(const exit of ['Cerrar formulario','Cerrar diálogo','Escape']){
    if(exit==='Escape')await page.keyboard.press('Escape')
    else await d.getByRole('button',{name:exit,exact:true}).click()
    const confirm=page.getByRole('alertdialog')
    await expect(confirm).toBeInViewport({ratio:1})
    const safe=confirm.getByRole('button',{name:'Continuar edición'})
    await expect(safe).toBeFocused()
    if(exit==='Cerrar formulario')await shot(page,'descarte')
    await safe.press('Enter')
    await expect(title).toHaveValue('Borrador de ensayo')
    await expect(d.getByLabel('Subtarea 1',{exact:true})).toHaveValue('Paso conservado')
  }
  await save.click();await expect(btn(page,'Borrador de ensayo')).toBeVisible()
})
test('R20–R23 · tres carriles, dos jornadas, estado y navegación entre pestañas',async({page,context})=>{
  const data=emptyData()
  for(const [title,startTime,endTime] of [['Taller A','16:50','17:00'],['Taller B','16:53','16:59'],['Taller C','16:54','16:58']])
    saveActivity(data,{...emptyDraft(day),title,startTime,endTime},now)
  await open(page,data)
  await btn(page,'Formulario completo').click()
  const d=dialog(page)
  await d.getByLabel('Título',{exact:true}).fill('Turno nocturno')
  await d.getByLabel('Hora de inicio').fill('23:50');await d.getByLabel('Hora de fin').fill('00:51')
  await d.getByRole('button',{name:'Guardar actividad'}).click()
  await expect(d.getByRole('alert')).toContainText('posterior')
  await d.getByLabel('Fecha de fin prevista').fill(next)
  await d.getByRole('button',{name:'Guardar actividad'}).click()
  await expect(d).toHaveCount(0)
  await btn(page,'Horario').click()
  const lanes=main(page).getByRole('heading',{name:/3 carriles simultáneos/})
  const schedule = page.getByRole('region',{name:'Horario del día'})
  const order = await schedule.innerText()
  expect(order.indexOf('Ahora')).toBeGreaterThanOrEqual(0)
  expect(order.indexOf('Ahora')).toBeLessThan(order.indexOf('Taller A'))
  await lanes.scrollIntoViewIfNeeded();await expect(lanes).toBeVisible()
  await lanes.evaluate(e=>e.scrollIntoView({block:'start'}));await shot(page,'carriles-escritorio')
  await page.setViewportSize({width:390,height:844});await lanes.evaluate(e=>e.scrollIntoView({block:'start'}));await shot(page,'carriles-movil')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(main(page).getByText(/61 min/)).toBeVisible()
  const second=await context.newPage();await second.clock.setFixedTime(now);await second.goto('/')
  await expect(btn(second,'Lista')).toHaveAttribute('aria-pressed','true')
  await btn(second,'Prioridad').click();await expect(btn(page,'Horario')).toHaveAttribute('aria-pressed','true')
  await page.getByLabel('Fecha seleccionada').fill(next)
  await expect(btn(page,'Turno nocturno')).toBeVisible()
  await expect(main(page).getByText('0 de 0 actividades completadas')).toBeVisible()
  await page.getByLabel('Cambiar estado de Turno nocturno').selectOption('done')
  await expect(main(second).getByText('1 de 4 actividades completadas')).toBeVisible()
  await page.reload();await expect(page.getByLabel('Fecha seleccionada')).toHaveValue(next);await expect(btn(page,'Horario')).toHaveAttribute('aria-pressed','true')
  await page.goto('/#actividades')
  await second.goto('/#actividades')
  await page.getByRole('searchbox').fill('Turno')
  await second.getByRole('searchbox').fill('Taller')
  await expect(btn(page,'Taller A')).toHaveCount(0)
  await expect(btn(second,'Taller A')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('searchbox')).toHaveValue('Turno')
  await expect(second.getByRole('searchbox')).toHaveValue('Taller')
})
test('R21 · cambio desde la fila conserva subtareas, tiempo e historial', async ({page}) => {
  const data = emptyData()
  const task = saveActivity(data,{
    ...emptyDraft(day), title:'Ensayo de estados', status:'running',
    subtasks:[{id:crypto.randomUUID(), title:'Paso sin marcar', done:false}],
  },now)
  data.timer = {activityId:task.id, start:now-45000}
  await open(page,data,'#actividades')
  const status = page.getByLabel('Cambiar estado de Ensayo de estados')
  await expect(status.locator('option')).toHaveCount(5)
  page.once('dialog',prompt=>prompt.dismiss())
  await status.selectOption('done')
  await expect(status).toHaveValue('running')
  page.once('dialog',prompt=>prompt.accept())
  await status.selectOption('done')
  await expect(status).toHaveValue('done')
  await page.goto('/#historial')
  await expect(main(page).getByText('0/1 subtareas')).toBeVisible()
  await main(page).getByText('Acciones',{exact:false}).first().click()
  await btn(page,'Registros de tiempo').click()
  await expect(dialog(page).getByText('Tiempo acumulado 0:00:45')).toBeVisible()
  await page.keyboard.press('Escape')
  await status.selectOption('pending')
  await expect(status).toHaveCount(0)
  await page.goto('/#actividades')
  for (const value of ['running','paused','cancelled','pending']) {
    await status.selectOption(value)
    await expect(status).toHaveValue(value)
  }
})
test('R24 y R25 · segundos, hora final, borrado selectivo y restauración',async({page})=>{
  const data=emptyData(),a=saveActivity(data,{...emptyDraft(day),title:'Medir'},now)
  a.time.push({id:crypto.randomUUID(),kind:'timer',start:now-120000,end:now-60000})
  await open(page,data);await main(page).getByRole('listitem').getByText('Acciones').click();await btn(page,'Registros de tiempo').click()
  const d=dialog(page)
  await d.getByLabel('Inicio del trabajo').fill('23:59')
  await d.getByLabel('Minutos').fill('90')
  await expect(d.getByText('Duración · 1:30:00')).toBeVisible()
  await d.getByLabel('Minutos').fill('')
  await d.getByLabel('Segundos').fill('75')
  await expect(d.getByText(/60 s .*15 s/)).toBeVisible()
  await expect(d.getByText(/Fin del trabajo/)).toContainText(/0:00:15/)
  await d.getByRole('button',{name:'Guardar tiempo'}).click()
  await expect(d.getByText('Tiempo acumulado 0:02:15')).toBeVisible()
  await shot(page,'tiempo')
  const remove=d.getByRole('listitem').filter({hasText:'Cronómetro'}).getByRole('button',{name:'Eliminar registro'})
  page.once('dialog',e=>e.dismiss());await remove.click()
  await expect(d.getByRole('listitem')).toHaveCount(2)
  page.once('dialog',e=>e.accept());await remove.click()
  await expect(d.getByText('Tiempo acumulado 0:01:15')).toBeVisible()
  await page.keyboard.press('Escape');await expect(main(page).getByText('0:01:00',{exact:true})).toBeVisible()
  await page.goto('/#configuracion');const waiting=page.waitForEvent('download');await btn(page,'Exportar respaldo').click()
  const path=await (await waiting).path(),file=JSON.parse(await readFile(path,'utf8'))
  expect(file.data.activities[0].time).toHaveLength(1);expect(file.data.activities[0].time[0].seconds).toBe(75)
  await page.getByLabel('Seleccionar respaldo JSON').setInputFiles(path);await d.getByRole('button',{name:'Confirmar restauración'}).click()
  await expect(d).toHaveCount(0);await page.goto('/#dia');await page.getByLabel('Fecha seleccionada').fill(next)
  await expect(main(page).getByText('0:00:15',{exact:true})).toBeVisible()
})
test('R27 · selección individual, vencida confirmada y conservación tras recarga',async({page})=>{
  const data=emptyData();data.preferences.missed='ask'
  for(const title of ['Mover esta','Conservar esta'])saveActivity(data,{...emptyDraft('2026-12-20'),title,deadlineDate:'2026-12-21'},now)
  await open(page,data)
  const panel=page.getByRole('region',{name:'Revisar pendientes'})
  await panel.getByRole('button',{name:'Seleccionar todas'}).click();await panel.getByRole('button',{name:'Ninguna'}).click()
  await panel.getByLabel(/Mover esta/).check();await expect(panel).toContainText('Mover a hoy · 1 / Conservar fecha · 1')
  await shot(page,'pendientes')
  page.once('dialog',e=>e.dismiss());await panel.getByText('Aplicar decisión').click();await expect(panel).toBeVisible()
  page.once('dialog',e=>e.accept());await panel.getByText('Aplicar decisión').click();await expect(panel).toHaveCount(0)
  await page.reload();await expect(main(page).getByText('0 de 1 actividades completadas')).toBeVisible();await expect(panel).toHaveCount(0)
  await expect(btn(page,'Conservar esta')).toBeVisible()
})
test('R26 · aviso y señal de sistema reclamados una sola vez para dos pestañas',async({page,context})=>{
  await context.addInitScript(()=>{
    Object.defineProperty(window,'Notification',{configurable:true,value:class {
      static permission='granted'
      constructor(){sessionStorage.setItem('ensayo-envios',String(Number(sessionStorage.getItem('ensayo-envios'))+1))}
    }})
  })
  const data=emptyData();data.preferences.browserNotices=true
  data.independent.push({id:crypto.randomUUID(),message:'Aviso de laboratorio',date:day,hour:'12:01',important:true,confirmedAt:null,snoozedUntil:null})
  await seed(page,data);await page.clock.install({time:now});await page.goto('/')
  const other=await context.newPage();await other.clock.install({time:now});await other.goto('/#actividades')
  await expect(main(other).getByRole('heading',{level:1})).toBeVisible()
  await Promise.all([page.clock.fastForward(75000),other.clock.fastForward(75000)])
  const banner=(p:Page)=>p.getByLabel('Avisos recién vencidos')
  await expect.poll(async()=>await banner(page).count()+await banner(other).count()).toBe(1)
  const winner=await banner(page).count()?page:other
  await expect(banner(winner)).toContainText('Aviso importante')
  await shot(winner,'aviso')
  const sends=(p:Page)=>p.evaluate(()=>Number(sessionStorage.getItem('ensayo-envios')))
  expect(await sends(page)+await sends(other)).toBe(1)
  await winner.reload();await expect(main(winner).getByRole('heading',{level:1})).toBeVisible()
  expect(await sends(page)+await sends(other)).toBe(1)
})
async function blocked(context:BrowserContext){
  const older=await context.newPage()
  await seed(older,emptyData())
  await older.evaluate(()=>new Promise<void>(resolve=>{
    const req=indexedDB.open('agenda-eduardo',2);req.onsuccess=()=>{window.addEventListener('release-test-db',()=>req.result.close(),{once:true});resolve()}
  }))
  const page=await context.newPage();await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('conexión abierta')
  await older.evaluate(()=>window.dispatchEvent(new Event('release-test-db')))
  await page.getByRole('button',{name:'Reintentar'}).click()
  await expect(main(page).getByRole('heading',{name:'Mi día'})).toBeVisible()
  // Un upgrade posterior debe poder cerrar todas las conexiones del intento y del reintento.
  await older.evaluate(()=>new Promise<void>((resolve,reject)=>{
    const req=indexedDB.open('agenda-eduardo',5)
    req.onblocked=()=>reject(new Error('Conexión huérfana'))
    req.onsuccess=()=>{req.result.close();resolve()}
  }))
  await page.reload();await expect(page.getByRole('alert')).toContainText('Versión incompatible')
}
test('R28 · bloqueo real, reintento y versión superior en Edge',async({context})=>{await blocked(context)})
test('R28 · migración inválida conserva la versión y el contenido original',async({page})=>{
  await seed(page,{activities:'muestra dañada'})
  await page.goto('/');await expect(page.getByRole('alert')).toContainText('Migración interrumpida')
  expect(await page.evaluate(()=>new Promise(resolve=>{
    const req=indexedDB.open('agenda-eduardo',2)
    req.onsuccess=()=>{const db=req.result,read=db.transaction('agenda').objectStore('agenda').get('current');read.onsuccess=()=>{db.close();resolve(read.result)}}
  }))).toEqual({activities:'muestra dañada'})
})
test('R28 · bloqueo inducido y recuperación en Brave aislado',async({baseURL})=>{
  const exe=join(process.env.LOCALAPPDATA??'','BraveSoftware','Brave-Browser','Application','brave.exe')
  test.skip(!existsSync(exe),'Brave no está disponible en este equipo')
  const browser=await chromium.launch({executablePath:exe})
  try{
    await blocked(await browser.newContext({baseURL}))
    const page=await browser.newPage({baseURL})
    await page.addInitScript(()=>{
      const original=IDBFactory.prototype.open
      let attempts=0
      IDBFactory.prototype.open=function(name:string,version?:number) {
        const req=original.call(this,name,version)
        if(name==='agenda-eduardo' && ++attempts===1) {
          queueMicrotask(()=>req.addEventListener('upgradeneeded',()=>req.transaction?.abort()))
        }
        return req
      }
    })
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('migración 0 → 4')
    await page.getByRole('button',{name:'Reintentar'}).click()
    await expect(main(page).getByRole('heading',{name:'Mi día'})).toBeVisible()
  }finally{await browser.close()}
})

test('R26 · preferencias, permiso concedido de Edge y prueba local de sonido',async({page,context,baseURL})=>{
  await context.grantPermissions(['notifications'],{origin:baseURL})
  await open(page,emptyData(),'#configuracion')
  await expect(main(page).getByText('Permiso del navegador · concedido')).toBeVisible()
  await btn(page,'Activar notificaciones del navegador').click()
  await expect(btn(page,'Desactivar notificaciones del navegador')).toBeVisible()
  await page.getByLabel('Sonido al vencer').click()
  await expect(page.getByLabel('Sonido al vencer')).toBeChecked()
  await btn(page,'Probar sonido').click()
  await expect(main(page).getByText('Tono de prueba emitido en esta pestaña.')).toBeVisible()
  await page.reload();await expect(page.getByLabel('Sonido al vencer')).toBeChecked()
  await btn(page,'Desactivar notificaciones del navegador').click()
  await expect(btn(page,'Activar notificaciones del navegador')).toBeVisible()
  await page.getByLabel('Sonido al vencer').click()
  await expect(page.getByLabel('Sonido al vencer')).not.toBeChecked()
})
test('R26 · el rechazo y la ausencia de API mantienen disponible el aviso interno',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'Notification',{configurable:true,value:class {
    static permission='default'
    static requestPermission(){this.permission='denied';return Promise.resolve('denied')}
  }}))
  await open(page,emptyData(),'#configuracion')
  await expect(main(page).getByText('Permiso del navegador · sin decidir')).toBeVisible()
  await btn(page,'Activar notificaciones del navegador').click()
  await expect(main(page).getByText('Permiso del navegador · denegado')).toBeVisible()
  await expect(btn(page,'Activar notificaciones del navegador')).toBeDisabled()
  await page.evaluate(()=>{Reflect.deleteProperty(window,'Notification');window.dispatchEvent(new Event('focus'))})
  await expect(main(page).getByText('Permiso del navegador · no disponible')).toBeVisible()
})
test('R31 · geometría de cinco intervalos en tres pantallas',async({page})=>{
  const data=emptyData()
  for(const [title,startTime,endTime] of [['Estudio','17:00','20:00'],['Taller','18:00','20:00'],['Lectura','17:00','19:00'],['Notas','19:00','20:00'],['Repaso','19:00','21:00']])
    saveActivity(data,{...emptyDraft(day),title,startTime,endTime},now)
  await open(page,data)
  await page.clock.setFixedTime(atTime(day,'18:30','America/Bogota'))
  await page.reload()
  await btn(page,'Horario').click()
  const axis=page.getByLabel('Eje horario')
  for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:900})
    await axis.evaluate(element=>element.scrollIntoView({block:'center'}))
    const bars=axis.locator('.time-span')
    await expect(bars).toHaveCount(5)
    const box=(title:string)=>axis.getByRole('button',{name:new RegExp(title)}).boundingBox()
    const a=await box('Estudio'),c=await box('Lectura'),d=await box('Notas'),e=await box('Repaso')
    expect(a!.height).toBeCloseTo(d!.height*3)
    expect(c!.x).toBe(d!.x)
    expect(c!.y+c!.height).toBeCloseTo(d!.y)
    expect(e!.y+e!.height).toBeGreaterThan(a!.y+a!.height)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.mouse.move(0,0)
    if(process.env.AGENDA_SCREENSHOTS)await page.screenshot({path:join(process.env.AGENDA_SCREENSHOTS,'v013-horario-'+width+'.png')})
  }
})
test('R33 · alarma, volumen y silencio independientes',async({page})=>{
  await open(page,emptyData(),'#configuracion')
  const tone=page.getByLabel('Sonido del aviso')
  await tone.selectOption('alarm')
  await expect(tone).toHaveValue('alarm')
  await page.getByRole('slider').press('End')
  await expect(main(page).getByText(/Volumen · 100/)).toBeVisible()
  await btn(page,'Probar sonido').click()
  await page.reload()
  await expect(tone).toHaveValue('alarm')
  await expect(page.getByRole('slider')).toHaveValue('100')
  await tone.selectOption('silent')
  await expect(btn(page,'Probar sonido')).toBeDisabled()
})
test('R34 y R36 · filtrar, enviar, identificar, restaurar y purgar',async({page})=>{
  const data=emptyData()
  for(const title of ['Grupo A','Grupo B','Excluida'])saveActivity(data,{...emptyDraft(day),title,description:'Detalle ficticio'},now)
  await open(page,data,'#actividades')
  await page.getByRole('searchbox').fill('Grupo')
  async function batch(label:string) {
    await btn(page,'Seleccionar varias').click()
    await btn(page,'Seleccionar todas las visibles').click()
    page.once('dialog',prompt=>prompt.accept())
    await btn(page,label+' (2)').click()
    await expect(main(page).getByText('Operación completada')).toBeVisible()
    await expect(page.getByLabel('Selección múltiple')).toHaveCount(0)
  }
  await batch('Enviar a papelera')
  await btn(page,'Restablecer filtros').click()
  await expect(btn(page,'Excluida')).toBeVisible()
  await page.goto('/#papelera')
  await main(page).getByText('Ver detalle').first().click()
  await expect(main(page).getByText(/Plan ·/).first()).toBeVisible()
  await batch('Restaurar')
  await page.goto('/#actividades')
  await page.getByRole('searchbox').fill('Grupo')
  await batch('Enviar a papelera')
  await page.goto('/#papelera')
  await batch('Eliminar definitivamente')
  await expect(main(page).getByText('Tu papelera está vacía.')).toBeVisible()
})
test('R35 y R37 · periodo, conversión, quitar dependencias y cancelar',async({page})=>{
  const data=emptyData()
  data.preferences.clock='12'
  saveActivity(data,{...emptyDraft(day),title:'Jornada',startTime:'23:50',endDate:next,endTime:'00:51'},now)
  await open(page,data)
  await btn(page,'Jornada').click()
  const d=dialog(page)
  const start=d.getByLabel('Hora de inicio',{exact:true})
  await expect(start).toHaveValue('11:50')
  await expect(d.getByLabel('Periodo de hora de inicio')).toHaveValue('pm')
  await expect(d.getByLabel('Hora de fin',{exact:true})).toHaveValue('12:51')
  const remove=d.getByRole('button',{name:'Quitar hora de inicio'})
  page.once('dialog',prompt=>prompt.dismiss())
  await remove.click()
  await expect(start).toHaveValue('11:50')
  page.once('dialog',prompt=>prompt.accept())
  await remove.click()
  await expect(d.getByLabel('Fecha de fin prevista')).toHaveValue('')
  await d.getByRole('button',{name:'Guardar actividad'}).click()
  await expect(d).toHaveCount(0)
})
test('R29 · almacén de entregas ya creado y fallo transitorio de apertura',async({page})=>{
  await blank(page)
  await page.evaluate(()=>new Promise<void>(resolve=>{
    const req=indexedDB.open('agenda-eduardo',2)
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('agenda')
      req.result.createObjectStore('deliveries')
    }
    req.onsuccess=()=>{req.result.close();resolve()}
  }))
  await page.addInitScript(()=>{
    const original=IDBFactory.prototype.open
    let count=0
    IDBFactory.prototype.open=function(name:string,version?:number){
      if(name==='agenda-eduardo' && ++count===1){
        const request=new EventTarget() as IDBOpenDBRequest
        Object.defineProperty(request,'error',{value:new DOMException('Ensayo','AbortError')})
        queueMicrotask(()=>request.onerror?.call(request,new Event('error')))
        return request
      }
      return original.call(this,name,version)
    }
  })
  await page.goto('/')
  await expect(main(page).getByRole('heading',{name:'Mi día'})).toBeVisible()
})
test('R30 · turno pendiente con plazo vencido y traslado confirmado',async({page})=>{
  const data=emptyData()
  saveActivity(data,{...emptyDraft(day),title:'Guardia',startTime:'23:50',endDate:next,endTime:'01:50',deadlineDate:next,deadlineTime:'01:59'},now)
  await seed(page,data)
  await page.clock.setFixedTime(atTime(next,'15:30','America/Bogota'))
  await page.goto('/')
  const card=main(page).getByRole('listitem').filter({has:page.getByRole('button',{name:'Guardia',exact:true})})
  await expect(card).toHaveCount(1)
  await expect(card).toContainText('Horario previsto finalizado')
  await expect(card).toContainText('Plazo vencido')
  await expect(card).not.toContainText('Vence hoy')
  await card.getByText('Acciones').click()
  page.once('dialog',prompt=>prompt.accept())
  await btn(page,'Mover a hoy').click()
  await expect(card).toContainText(/Hasta 24.*dic/)
  await expect(card).toContainText('120 min')
  await expect(card).toContainText('Plazo vencido')
})
