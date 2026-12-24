import { useEffect, useId, useRef, type ReactNode } from 'react'

export default function Modal({ title, children, close, fixedActions=false, confirmation=false }: { title: string; children: ReactNode; close: () => void; fixedActions?:boolean; confirmation?:boolean }) {
  const titleId=useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element?.showModal()
    element?.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    return () => {
      element?.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  return (
    <dialog ref={dialog} role={confirmation?'alertdialog':undefined} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); event.stopPropagation(); close() }}
      className={(fixedActions?'editor-dialog ':'')+"m-auto max-h-[90dvh] w-[min(42rem,calc(100%-2rem))] overflow-auto rounded-xl border border-line bg-panel p-5 text-ink backdrop:bg-black/65 sm:p-6"}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 id={titleId} className="min-w-0 text-xl font-semibold wrap-anywhere">{title}</h2>
        <button type="button" onClick={close} aria-label="Cerrar diálogo" className="min-h-11 min-w-11 rounded-lg text-xl text-muted hover:bg-raised">×</button>
      </div>
      {children}
    </dialog>
  )
}
