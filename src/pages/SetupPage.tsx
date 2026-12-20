import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import Button from '../shared/components/Button'
import Checkbox from '../shared/components/Checkbox'
import Icon, { type IconName } from '../shared/components/Icon'
import StatusBadge from '../shared/components/StatusBadge'
import TextField from '../shared/components/TextField'

const initialText = 'Revisar la planificación semanal'
const initialNotices = {
  info: 'Tu próxima reunión comienza en 15 minutos.',
  warning: 'El plazo de entrega vence en 10 minutos.',
}

const states = [
  ['Pendiente', 'neutral', 'clock'],
  ['En progreso', 'info', 'play'],
  ['Pausada', 'warning', 'pause'],
  ['Completada', 'success', 'check'],
  ['Cancelada', 'danger', 'cancel'],
] as const

const swatches = [
  ['Principal', 'bg-accent'],
  ['Secundario', 'bg-highlight'],
  ['Éxito', 'bg-success'],
  ['Advertencia', 'bg-warning'],
  ['Error', 'bg-danger'],
  ['Información', 'bg-info'],
] as const

function Panel({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-line bg-panel p-5 sm:p-6">
      <h2 className="mb-5 flex items-center gap-3 text-lg font-semibold tracking-tight">
        <span className="text-accent"><Icon name={icon} size={22} /></span>
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function SetupPage() {
  const [text, setText] = useState(initialText)
  const [important, setImportant] = useState(false)
  const [notices, setNotices] = useState(initialNotices)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const preview = useRef<HTMLDivElement>(null)

  function showNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!text.trim()) {
      setError('Escribe un mensaje para ver el aviso.')
      input.current?.focus()
      return
    }
    const tone = important ? 'warning' : 'info'
    setNotices({ ...notices, [tone]: text.trim() })
    setFeedback(important ? 'Aviso importante actualizado' : 'Aviso informativo actualizado')
    requestAnimationFrame(() => preview.current?.scrollIntoView({ block: 'nearest' }))
  }

  function reset() {
    setText(initialText)
    setImportant(false)
    setNotices(initialNotices)
    setError('')
    setFeedback('Ejemplos restablecidos')
  }

  function clearText() {
    setText('')
    setError('')
    setFeedback('')
    input.current?.focus()
  }

  return (
    <>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-accent p-2 text-canvas"><Icon name="agenda" size={22} /></span>
            <span className="text-lg font-semibold tracking-tight">Agenda Eduardo</span>
            <span className="hidden rounded-md bg-raised px-2 py-1 text-xs font-medium text-muted sm:block">V0.0</span>
          </div>
          <span className="flex items-center gap-2 text-sm text-muted">
            <Icon name="moon" size={18} /> <span>Tema oscuro</span>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="text-title font-semibold tracking-tight">Sistema de diseño</h1>
            <p className="mt-2 text-muted">Escribe un mensaje y prueba cómo se ve en cada tipo de aviso.</p>
          </div>
          <Button variant="secondary" onClick={reset}>
            <Icon name="reset" size={18} /> Restablecer
          </Button>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Panel icon="controls" title="Controles">
            <form onSubmit={showNotice}>
              <TextField
                ref={input}
                label="Mensaje de prueba"
                placeholder="Escribe un mensaje"
                maxLength={100}
                value={text}
                onChange={event => {
                  setText(event.target.value)
                  setError('')
                  setFeedback('')
                }}
                error={error}
              />
              <div className="mt-2 mb-4">
                <Checkbox
                  label="Marcar como importante"
                  checked={important}
                  onChange={event => {
                    setImportant(event.target.checked)
                    setFeedback('')
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button type="submit"><Icon name="send" size={18} /> Mostrar aviso</Button>
                <Button variant="danger" aria-label="Borrar texto" disabled={!text} onClick={clearText}>
                  <Icon name="trash" size={18} /> Borrar
                </Button>
              </div>
            </form>
          </Panel>

          <Panel icon="bell" title="Avisos">
            <div ref={preview} className="grid gap-3" role="status" aria-atomic="true">
              {(['info', 'warning'] as const).map(tone => (
                <div key={tone} className={`flex gap-3 rounded-lg border p-4 ${tone === 'info'
                  ? 'border-info/30 bg-info/8 text-info'
                  : 'border-warning/30 bg-warning/8 text-warning'}`}>
                  <Icon name={tone} />
                  <div className="min-w-0">
                    <h3 className="font-semibold leading-5">{tone === 'info' ? 'Informativo' : 'Importante'}</h3>
                    <p className="mt-1 text-sm leading-5 wrap-anywhere text-ink">{notices[tone]}</p>
                  </div>
                </div>
              ))}
              {feedback && <p className="text-sm text-muted">{feedback}</p>}
            </div>
          </Panel>
        </div>

        <div className="mt-5 grid gap-5">
          <Panel icon="layers" title="Estados de actividad">
            <ul className="flex flex-wrap gap-3">
              {states.map(([label, tone, icon]) => (
                <li key={label}><StatusBadge label={label} tone={tone} icon={<Icon name={icon} size={17} />} /></li>
              ))}
            </ul>
          </Panel>
          <Panel icon="palette" title="Paleta de color">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {swatches.map(([label, color]) => (
                <li key={label} className="text-sm text-muted">
                  <div className={`mb-2 h-9 rounded-lg ${color}`} />
                  {label}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </main>
    </>
  )
}
