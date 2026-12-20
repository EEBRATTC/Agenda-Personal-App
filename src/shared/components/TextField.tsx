import { useId, type ComponentPropsWithRef } from 'react'

type TextFieldProps = Pick<ComponentPropsWithRef<'input'>,
  'value' | 'onChange' | 'disabled' | 'maxLength' | 'placeholder' | 'ref'
> & { label: string; error?: string }

export default function TextField({ label, error, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">{label}</label>
      <input
        {...props}
        id={id}
        type="text"
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-11 w-full rounded-lg border border-control bg-canvas px-3 py-2 text-base placeholder:text-muted hover:border-muted focus:border-accent disabled:cursor-not-allowed disabled:bg-raised disabled:text-muted aria-invalid:border-danger motion-safe:transition-colors motion-safe:duration-200"
      />
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  )
}
