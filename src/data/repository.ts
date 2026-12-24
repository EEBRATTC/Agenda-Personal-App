import { remindersFor } from '../domain/reminders'
import { completeData, dataSchema, emptyData, type AgendaData } from '../domain/model'

export type Change<T> = (data: AgendaData) => T
export interface AgendaRepository {
  read(): Promise<AgendaData>
  update<T>(change: Change<T>): Promise<{ data: AgendaData; result: T }>
  restore(data: AgendaData, expected?:AgendaData): Promise<AgendaData>
  recovery(): Promise<AgendaData | undefined>
}

export class IndexedAgenda implements AgendaRepository {
  private connection?: Promise<IDBDatabase>
  private readonly name: string

  constructor(name = 'agenda-eduardo') { this.name = name }

  private openError(name:string) {
    switch(name){
      case 'VersionError': return new Error('Versión incompatible: esta base es más reciente que la aplicación. Abre la versión actual de Agenda Eduardo.')
      case 'QuotaExceededError': return new Error('Espacio de almacenamiento insuficiente. Libera espacio del dispositivo y reintenta.')
      case 'SecurityError': case 'NotAllowedError': return new Error('El navegador denegó el almacenamiento de este sitio. Revisa sus permisos.')
      default: return new Error('Fallo de almacenamiento ('+name+'). Reintenta desde este mismo perfil y origen.')
    }
  }

  private async connect() {
    try {
      return await this.open()
    } catch(error) {
      // Solo se repite la apertura. Nunca se repite una escritura del usuario.
      if (!(error instanceof DOMException) || error.name!=='AbortError') throw error
      try { return await this.open() }
      catch(retry) {
        if(retry instanceof DOMException && retry.name==='AbortError')
          throw new Error('Apertura de IndexedDB · esquema 4 · AbortError tras dos intentos. Cierra las demás pestañas del sitio y reintenta.',{cause:retry})
        throw retry
      }
    }
  }

  private open() {
    this.connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      let request:IDBOpenDBRequest
      try {
        if(typeof indexedDB==='undefined'){reject(this.openError('No disponible'));return}
        request=indexedDB.open(this.name,4)
      }
      catch(error){
        if(error instanceof DOMException && error.name==='AbortError')reject(error)
        else reject(new Error('Apertura · '+this.openError(error instanceof DOMException?error.name:'No disponible').message))
        return
      }
      let abandoned=false
      let migrationError=''
      let phase='apertura'
      request.onupgradeneeded = event => {
        phase='migración '+event.oldVersion+' → 4'
        const transaction = request.transaction!
        transaction.onabort=()=>{
          migrationError ||= phase+' · '+(transaction.error?.name??'AbortError')+' al actualizar. Se conserva la versión anterior. Cierra las otras pestañas y reintenta.'
        }
        const stores=request.result.objectStoreNames
        if(event.oldVersion && !stores.contains('agenda')){
          migrationError='Migración interrumpida · falta el almacén agenda. Se conserva la base original.'
          request.transaction!.abort()
          return
        }
        if(!stores.contains('deliveries')) request.result.createObjectStore('deliveries')
        if (event.oldVersion === 0) request.result.createObjectStore('agenda')
        else {
          const store = transaction.objectStore('agenda')
          if(store.keyPath!==null || transaction.objectStore('deliveries').keyPath!==null){
            migrationError=phase+' · esquema incompatible (keyPath). Conserva la base y solicita revisión.'
            transaction.abort()
            return
          }
          for (const key of ['current','recovery']) {
            const read = store.get(key)
            read.onerror=()=>{migrationError ||= phase+' · lectura de '+key+' · '+read.error?.name}
            read.onsuccess = () => {
              if (read.result === undefined) return
              const parsed = dataSchema.safeParse(read.result)
              if (parsed.success) {
                const save=store.put(parsed.data,key)
                save.onerror=()=>{migrationError ||= phase+' · escritura de '+key+' · '+save.error?.name}
              }
              else {
                const issue=parsed.error.issues[0]
                const field=String(issue.path[0]??'estructura')
                migrationError='Migración interrumpida · '+phase+' · '+key+' · '+field+' ('+issue.code+'). Conserva la base y revisa el respaldo.'
                transaction.abort()
              }
            }
          }
        }
      }
      request.onerror = () => {
        if(migrationError) return reject(new Error(migrationError))
        if(phase==='apertura' && request.error?.name==='AbortError')return reject(request.error)
        reject(new Error(phase+' · '+this.openError(request.error?.name??'UnknownError').message))
      }
      request.onblocked = () => {abandoned=true;reject(new Error('Actualización bloqueada por una conexión abierta. Cierra las otras pestañas de la agenda y pulsa Reintentar.'))}
      request.onsuccess = () => {
        const database = request.result
        if(abandoned){database.close();return}
        if(!database.objectStoreNames.contains('agenda') || !database.objectStoreNames.contains('deliveries')) {
          database.close()
          reject(new Error('Esquema 4 incompleto. Conserva los datos y solicita revisión.'))
          return
        }
        database.onclose=()=>{this.connection=undefined}
        database.onversionchange = () => { database.close(); this.connection = undefined }
        resolve(database)
      }
    }).catch(error => { this.connection = undefined; throw error })
    return this.connection
  }

  private async get(key: string): Promise<AgendaData | undefined> {
    const database = await this.connect()
    return new Promise((resolve,reject) => {
      const tx=database.transaction('agenda','readonly')
      const req=tx.objectStore('agenda').get(key)
      let readError=''
      req.onerror=()=>{readError=req.error?.name??'UnknownError'}
      tx.oncomplete=()=>{
        if(req.result===undefined) return resolve(undefined)
        const parsed=completeData.safeParse(req.result)
        if(parsed.success) resolve(req.result)
        else reject(new Error('Lectura de '+key+' · esquema 4 · '+parsed.error.issues[0].code+'. Conserva los datos y revisa la copia de recuperación.'))
      }
      tx.onabort=()=>{
        // Un reintento de lectura debe solicitar una conexión nueva.
        database.close()
        this.connection=undefined
        reject(new Error('Lectura de '+key+' · '+(readError||tx.error?.name||'AbortError')+' · esquema 4. Reintenta sin borrar los datos.'))
      }
    })
  }

  async read() { return await this.get('current') ?? emptyData() }
  recovery() { return this.get('recovery') }

  private async write<T>(apply: (data: AgendaData, store: IDBObjectStore) => { data: AgendaData; result: T }) {
    const database = await this.connect()
    return new Promise<{data: AgendaData; result: T}>((resolve, reject) => {
      const transaction = database.transaction('agenda', 'readwrite')
      const store = transaction.objectStore('agenda')
      const get = store.get('current')
      let next: {data: AgendaData; result: T}
      let failure: unknown
      get.onsuccess = () => {
        try {
          const current:AgendaData = get.result===undefined ? emptyData() : get.result
          // La validación puede reordenar propiedades. Conservamos el objeto leído
          // para comparar el borrador con la misma representación en cada pestaña.
          if(!completeData.safeParse(current).success)throw new Error('Escritura detenida · agenda incompatible con el esquema 4.')
          next = apply(current,store)
          if(!completeData.safeParse(next.data).success)throw new Error('Escritura detenida · los cambios no cumplen el esquema 4.')
          store.put(next.data, 'current')
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
      transaction.oncomplete = () => resolve(next)
      transaction.onabort = () => reject(failure ?? new Error('Escritura de agenda · '+(transaction.error?.name??'AbortError')))
    })
  }

  // Los dos almacenes se bloquean juntos: solo una pestaña reclama cada vencimiento.
  async claimNotices(now:number) {
    const db=await this.connect()
    return new Promise<ReturnType<typeof remindersFor>>((resolve,reject)=>{
      const tx=db.transaction(['agenda','deliveries'],'readwrite')
      const ledger=tx.objectStore('deliveries')
      const read=tx.objectStore('agenda').get('current')
      const claimed:ReturnType<typeof remindersFor>=[]
      read.onsuccess=()=>{
        if(!read.result)return
        for(const notice of remindersFor(read.result,now).filter(n=>n.state==='Pendiente')){
          const req=ledger.get(notice.reminder.id)
          req.onsuccess=()=>{
            if(req.result===notice.due)return
            ledger.put(notice.due,notice.reminder.id)
            claimed.push(notice)
          }
        }
      }
      tx.oncomplete=()=>resolve(claimed)
      tx.onabort=()=>reject(tx.error??new Error('No se pudieron coordinar los avisos.'))
    })
  }

  update<T>(change: Change<T>) {
    return this.write(data => ({ data, result: change(data) }))
  }

  async restore(data: AgendaData, expected?:AgendaData) {
    const saved = await this.write((previous, store) => {
      if(expected && JSON.stringify(previous)!==JSON.stringify(expected))throw new Error('La agenda cambió durante la vista previa. Selecciona de nuevo el archivo.')
      store.put(previous, 'recovery')
      return { data, result: undefined }
    })
    return saved.data
  }
}
