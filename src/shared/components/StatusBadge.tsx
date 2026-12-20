import type { ReactNode } from 'react'

const tones = {
  neutral: 'bg-muted/12 text-muted',
  info: 'bg-info/12 text-info',
  warning: 'bg-warning/10 text-warning',
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
}

type StatusBadgeProps = {
  tone: keyof typeof tones
  icon: ReactNode
  label: string
}

export default function StatusBadge({ tone, icon, label }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium ${tones[tone]}`}>
      {icon}
      {label}
    </span>
  )
}
