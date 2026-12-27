import { test,expect } from '@playwright/test'

test('R44–R48 · entorno, pantalla inicial y enlaces directos',async({page})=>{
  await page.goto('/#configuracion')
  const home=page.getByLabel('Pantalla inicial')
  await expect(home).toBeVisible()
  if(process.env.AGENDA_PREVIEW==='1'){
    await expect(page.getByText('Disponible sin conexión',{exact:true})).toBeVisible()
    await expect(page.locator('link[rel=manifest]')).toHaveCount(1)
  }else{
    expect(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length)).toBe(0)
    await expect(page.locator('link[rel=manifest]')).toHaveCount(0)
  }
  for(const [key,label] of Object.entries({dia:'Mi día',actividades:'Todas las actividades',lista:'Lista rápida',notas:'Notas',calendario:'Calendario',last:'Configuración'})){
    await page.goto('/#configuracion')
    await home.selectOption(key)
    await page.goto('/')
    await expect(page.locator('h1')).toHaveText(label)
  }
  await page.goto('/#lista')
  await expect(page.locator('h1')).toHaveText('Lista rápida')
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('Lista rápida')
})
