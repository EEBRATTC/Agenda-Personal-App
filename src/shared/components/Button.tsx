import type { ComponentPropsWithoutRef } from 'react'

const variants = {
  primary: 'bg-accent text-canvas hover:bg-accent-hover active:bg-accent-active',
  secondary: 'border border-control bg-raised text-ink hover:border-muted active:bg-panel',
  danger: 'border border-danger/70 text-danger hover:bg-danger/10 active:bg-danger/15',
}

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'className'> & {
  variant?: keyof typeof variants
}

export default function Button({ variant = 'primary', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold motion-safe:transition-colors motion-safe:duration-200 disabled:pointer-events-none disabled:border-line disabled:bg-raised disabled:text-muted ${variants[variant]}`}
      {...props}
    />
  )
}
