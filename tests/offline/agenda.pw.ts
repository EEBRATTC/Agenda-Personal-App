import { test, expect, chromium, type Page } from '@playwright/test'
import { build, createServer, preview, type ViteDevServer, type PreviewServer } from 'vite'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { emptyData, emptyDraft } from '../../src/domain/model'
import { saveActivity, startTimer } from '../../src/domain/activities'
import { saveQuick, saveNote } from '../../src/domain/entries'
import { startSeries } from '../../src/domain/routines'
import { serialize } from '../../src/data/backup'

const host='127.0.0.1'
const port=4286
const origin='http://'+host+':'+port
const source='http://'+host+':4285'
const servers=new Set<PreviewServer|ViteDevServer>()
async function serve(port:number,outDir='dist'){
  const server=await preview({build:{outDir},preview:{port,host,strictPort:true,headers:{'Cache-Control':'no-store'}}})
  servers.add(server)
}
async function stop(){
  for(const server of servers){
    server.httpServer?.closeAllConnections()
    await server.close()
    servers.delete(server)
  }
}
test.afterEach(stop)
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const ready=(p:Page)=>expect(p.getByText('Disponible sin conexión',{exact:true})).toBeVisible({timeout:12000})
async function capture(page:Page,file:string){
  if(process.env.AGENDA_SCREENSHOTS)await page.screenshot({path:join(process.env.AGENDA_SCREENSHOTS,file+'.png')})
}
async function restore(page:Page,buffer:Buffer){
  await page.getByLabel('Seleccionar respaldo JSON').setInputFiles({name:'ensayo.json',mimeType:'application/json',buffer})
  await button(page,'Confirmar restauración').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function download(page:Page){
  const pending=page.waitForEvent('download')
  await button(page,'Exportar respaldo').click()
  return readFile(await (await pending).path())
}
function fixture(){
  const data=emptyData()
  const now=Date.now()
  const category={id:crypto.randomUUID(),color:'teal' as const,name:'Ensayo'}
  data.categories.push(category)
  const task=saveActivity(data,{...emptyDraft('2026-12-20'),categoryId:category.id,title:'Ensayo local'},now)
  startSeries(data,task,'2026-12-20')
  task.time.push({id:crypto.randomUUID(),kind:'manual',day:'2026-12-20',seconds:39})
  startTimer(data,task.id,now)
  saveNote(data,{title:'Ruta',content:'Conservar el mapa',categoryId:null},'Excursión',now)
  saveQuick(data,{title:'Agua',description:'',referenceDate:null},now)
  data.independent.push({id:crypto.randomUUID(),message:'Ensayo sin red',date:'2020-01-01',hour:'09:00',confirmedAt:null,snoozedUntil:null,important:false})
  return data
}

test('R44–R48, R50–R52 · traslado, arranque en frío y avisos sin servidores',async({browserName},info)=>{
  expect(browserName).toBe('chromium')
  const dev=await createServer({cacheDir:'node_modules/.cache/agenda-dev-test',server:{host,port:4285,strictPort:true}})
  servers.add(dev)
  await dev.listen()
  await serve(port)
  const profile=info.outputPath('perfil')
  const open=()=>chromium.launchPersistentContext(profile,{channel:'msedge',viewport:{width:1280,height:900}})
  let context=await open()
  try{
    const page=context.pages()[0]
    await page.goto(source+'/#configuracion')
    await expect(page.getByText(/Desarrollo · instalación/)).toBeVisible()
    const initial=fixture()
    await restore(page,Buffer.from(serialize(initial)))
    const file=await download(page)
    expect(JSON.parse(file.toString()).data).toEqual(initial)
    await page.goto(origin+'/#configuracion')
    await ready(page)
    expect(JSON.parse((await download(page)).toString()).data.notes).toEqual([])
    const cdp=await context.newCDPSession(page)
    const report=await cdp.send('Page.getAppManifest')
    expect(report.errors.filter(e=>e.critical)).toEqual([])
    expect(JSON.parse(report.data!)).toMatchObject({id:'/',scope:'/',start_url:'/',display:'standalone',name:'Agenda Eduardo'})
    const errors=await cdp.send('Page.getInstallabilityErrors')
    expect(errors.installabilityErrors).toEqual([])
    const assets=await page.evaluate(async()=>{
      const key=(await caches.keys()).find(k=>k.startsWith('agenda-eduardo-shell-'))!
      return (await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname)
    })
    expect(assets).toContain('/index.html')
    expect(assets.every(s=>/^\/(index\.html|agenda\.webmanifest|agenda-(192|180|mask|512)\.png|assets\/[\w-]+\.(css|js))$/.test(s))).toBe(true)
    for(const size of [180,192,512,'mask']){
      const png=await readFile('dist/agenda-'+size+'.png')
      expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual(Array(2).fill(size==='mask'?512:size))
    }
    await page.getByLabel('Pantalla inicial').selectOption('notas')
    await page.getByText('Instalar y abrir al iniciar sesión').click()
    await capture(page,'instalacion')
    await restore(page,file)
    await expect(page.getByLabel('Avisos recién vencidos')).toBeVisible()
    await context.setOffline(true)
    const response=await page.reload()
    expect(response?.fromServiceWorker()).toBe(true)
    await ready(page)
    expect(JSON.parse((await download(page)).toString()).data).toEqual(initial)
    await context.close()
    await stop()
    for(const url of [source,origin])await expect(fetch(url)).rejects.toThrow()
    console.log('Ambos servidores detenidos. Perfil cerrado. Reinicio de Edge.')
    context=await open()
    const cold=context.pages()[0]
    const resources:string[]=[]
    cold.on('response',response=>{
      if(['document','script','stylesheet'].includes(response.request().resourceType())){
        expect(response.fromServiceWorker()).toBe(true)
        resources.push(response.url())
      }
    })
    const navigation=await cold.goto(origin)
    expect(navigation?.fromServiceWorker()).toBe(true)
    await expect(cold.locator('h1')).toHaveText('Notas')
    expect(resources.length).toBeGreaterThanOrEqual(3)
    expect(resources.every(url=>url.startsWith(origin+'/'))).toBe(true)
    await context.setOffline(true)
    await expect(cold.locator('main article')).toContainText('Conservar el mapa')
    await button(cold,'Editar').click()
    await cold.getByRole('textbox',{name:'Contenido'}).fill('Editada sin servidor')
    await button(cold,'Guardar nota').click()
    await expect(cold.locator('main article')).toContainText('Editada sin servidor')
    await cold.goto(origin+'/#lista')
    await cold.getByLabel('Nuevo elemento').fill('Fruta')
    await button(cold,'Añadir').click()
    await expect(cold.locator('main li')).toHaveCount(2)
    await cold.goto(origin+'/#calendario')
    await expect(cold.locator('h1')).toHaveText('Calendario')
    await cold.goto(origin+'/#actividades')
    await expect(button(cold,'Ensayo local').first()).toBeVisible()
    await cold.goto(origin+'/#configuracion')
    await ready(cold)
    const saved=JSON.parse((await download(cold)).toString()).data
    expect(saved.notes[0].content).toBe('Editada sin servidor')
    expect(saved.timer).toEqual(initial.timer)
    expect(saved.activities).toEqual(initial.activities)
    expect(saved.quickItems).toHaveLength(2)
    await restore(cold,file)
    expect(JSON.parse((await download(cold)).toString()).data).toEqual(initial)
    await cold.setViewportSize({width:390,height:844})
    await cold.evaluate(()=>window.scrollTo(0,0))
    await capture(cold,'movil')
    const other=await context.newPage()
    await other.goto(origin+'/#dia')
    await expect(other.locator('h1')).toHaveText('Mi día')
    await expect(other.getByLabel('Avisos recién vencidos')).toHaveCount(0)
    await expect(cold.getByLabel('Avisos recién vencidos')).toHaveCount(0)
    const pending=JSON.parse(file.toString())
    pending.data.independent[0].id=crypto.randomUUID()
    pending.data.independent[0].message='Recordatorio local offline'
    await cold.goto(origin+'/#configuracion')
    await restore(cold,Buffer.from(JSON.stringify(pending)))
    await expect.poll(async()=> (await cold.getByLabel('Avisos recién vencidos').count())+
      (await other.getByLabel('Avisos recién vencidos').count())).toBe(1)
    await other.close()
    await cold.goto(origin+'/#notas')
    await button(cold,'Nueva nota').click()
    await cold.getByRole('textbox',{name:'Contenido'}).fill('Ensayo táctil')
    for(const [width,height] of [[360,740],[844,390],[390,470]]){
      await cold.setViewportSize({width,height})
      expect(await cold.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
      await button(cold,'Guardar nota').scrollIntoViewIfNeeded()
      await expect(button(cold,'Guardar nota')).toBeInViewport()
    }
  }finally{await context.close()}
})

test('R49 · dos compilaciones, descarga fallida, borrador, cronómetro y limpieza',async({page,context},info)=>{
  await serve(port)
  await page.goto(origin+'/#configuracion')
  await ready(page)
  const data=fixture()
  data.independent=[]
  await restore(page,Buffer.from(serialize(data)))
  await page.evaluate(()=>caches.open('otra-aplicacion').then(()=>true))
  const keys=()=>page.evaluate(()=>caches.keys())
  const original=(await keys()).find(k=>k.startsWith('agenda-eduardo-shell-'))
  const editor=await context.newPage()
  await editor.goto(origin+'/#notas')
  await button(editor,'Nueva nota').click()
  const field=editor.getByRole('textbox',{name:'Contenido'})
  await field.fill('Borrador durante la actualización')
  await stop()
  await button(page,'Buscar actualizaciones').click()
  await expect(page.getByText(/No se pudo descargar/)).toBeVisible()
  expect(await keys()).toContain(original)
  const outDir=info.outputPath('compilacion-b')
  await build({build:{outDir},define:{__AGENDA_VERSION__:JSON.stringify('0.2.0-ensayo')},logLevel:'error'})
  await serve(port,outDir)
  await button(page,'Buscar actualizaciones').click()
  const activate=button(page,'Activar actualización')
  await expect(activate).toBeVisible({timeout:12000})
  await activate.click()
  await expect(page.getByText(/cierra las demás ventanas/)).toBeVisible()
  await expect(field).toHaveValue('Borrador durante la actualización')
  await button(editor,'Guardar nota').click()
  await expect(editor.getByRole('article')).toHaveCount(2)
  await editor.close()
  await page.evaluate(()=>window.scrollTo(0,0))
  await capture(page,'actualizacion')
  await page.getByLabel('Zona horaria').fill('Europe/Madrid')
  await expect(activate).toBeDisabled()
  await page.getByLabel('Zona horaria').fill('America/Bogota')
  await activate.click()
  const reload=button(page,'Abrir nueva versión')
  await expect(reload).toBeVisible()
  page.once('dialog',d=>d.accept())
  await reload.click()
  await expect(page.locator('main').getByText(/0.2.0-ensayo/)).toBeVisible()
  const restored=JSON.parse((await download(page)).toString()).data
  expect(restored.timer).toEqual(data.timer)
  expect(restored.activities).toEqual(data.activities)
  expect(restored.notes).toHaveLength(2)
  expect(await keys()).not.toContain(original)
  expect(await keys()).toContain('otra-aplicacion')
})

test('R52 · aviso en ventana minimizada de Edge de ensayo',async({page,context})=>{
  await serve(port)
  await page.goto(origin+'/#configuracion')
  await ready(page)
  const session=await context.newCDPSession(page)
  const {windowId}=await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'minimized'}})
  try{
    const {bounds}=await session.send('Browser.getWindowBounds',{windowId})
    test.skip(bounds.windowState!=='minimized','Edge no emula minimización en este entorno')
    await context.setOffline(true)
    await restore(page,Buffer.from(serialize(fixture())))
    await expect(page.getByLabel('Avisos recién vencidos')).toContainText('Ensayo sin red')
    expect((await session.send('Browser.getWindowBounds',{windowId})).bounds.windowState).toBe('minimized')
  }finally{
    await session.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}})
  }
})
