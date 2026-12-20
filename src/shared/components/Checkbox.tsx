import type { ComponentPropsWithoutRef } from 'react'

type CheckboxProps = Pick<ComponentPropsWithoutRef<'input'>, 'checked' | 'onChange' | 'disabled'> & {
  label: string
}

export default function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm hover:text-accent-hover has-disabled:cursor-not-allowed has-disabled:text-muted">
      <input type="checkbox" {...props} className="size-5 cursor-[inherit] accent-accent" />
      {label}
    </label>
  )
}
