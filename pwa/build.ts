import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

// La lista explícita excluye respaldos, mapas de fuentes y cualquier otro archivo local.
export function offlineBuild(): Plugin {
  return {
    name: 'agenda-offline',
    apply: 'build',
    transformIndexHtml(){
      return [{tag:'link',attrs:{rel:'manifest',href:'/agenda.webmanifest'},injectTo:'head'}]
    },
    writeBundle(options, bundle) {
      const dir = options.dir!
      const files = ['index.html', 'agenda.webmanifest', 'agenda-192.png', 'agenda-512.png',
        'agenda-mask.png', 'agenda-180.png',
        ...Object.keys(bundle).filter(file => /^assets\/.*\.(css|js|woff2)$/.test(file))]
      const assets = Object.fromEntries(files.sort().map(file => [
        '/' + file, 'sha256-' + createHash('sha256').update(readFileSync(resolve(dir,file))).digest('base64')
      ]))
      const source = readFileSync('pwa/worker.js','utf8')
      const list = JSON.stringify(assets)
      const revision = createHash('sha256').update(list + source).digest('hex').slice(0,20)
      writeFileSync(resolve(dir,'sw.js'), 'const RELEASE = "'+revision+'", PRECACHE = '+list+'\n'+source)
    },
  }
}
