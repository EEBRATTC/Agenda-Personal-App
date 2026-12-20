import { emptyData, type AgendaData } from '../domain/model'

export type Change<T> = (data: AgendaData) => T
export interface AgendaRepository {
  read(): Promise<AgendaData>
  update<T>(change: Change<T>): Promise<{ data: AgendaData; result: T }>
  restore(data: AgendaData): Promise<AgendaData>
  recovery(): Promise<AgendaData | undefined>
}

export class IndexedAgenda implements AgendaRepository {
  private connection?: Promise<IDBDatabase>
  private readonly name: string

  constructor(name = 'agenda-eduardo') { this.name = name }

  private connect() {
    this.connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.name, 1)
      request.onupgradeneeded = event => {
        if (event.oldVersion === 0) request.result.createObjectStore('agenda')
      }
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(new Error('Cierra las otras pestañas para actualizar la base local.'))
      request.onsuccess = () => {
        const database = request.result
        database.onversionchange = () => { database.close(); this.connection = undefined }
        resolve(database)
      }
    }).catch(error => { this.connection = undefined; throw error })
    return this.connection
  }

  private async get(key: string): Promise<AgendaData | undefined> {
    const database = await this.connect()
    return new Promise((resolve,reject) => {
      const req = database.transaction('agenda','readonly').objectStore('agenda').get(key)
      req.onsuccess = () => resolve(req.result as AgendaData | undefined)
      req.onerror = () => reject(req.error)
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
          next = apply((get.result as AgendaData | undefined) ?? emptyData(), store)
          store.put(next.data, 'current')
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
      transaction.oncomplete = () => resolve(next)
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('No se pudo guardar.'))
    })
  }

  update<T>(change: Change<T>) {
    return this.write(data => ({ data, result: change(data) }))
  }

  async restore(data: AgendaData) {
    const saved = await this.write((previous, store) => {
      store.put(previous, 'recovery')
      return { data, result: undefined }
    })
    return saved.data
  }
}
