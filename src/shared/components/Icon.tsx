const paths = {
  list:'M3 6l1 1 2-2m3 1h12M3 12l1 1 2-2m3 1h12M3 18l1 1 2-2m3 1h12',
  note:'M5 3h14v12l-6 6H5ZM13 21v-6h6M9 8h6m-6 4h3',
  agenda: 'M7 3v4m10-4v4M3 10h18M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM9 15l2 2 4-4',
  moon: 'M21 13a9 9 0 0 1-10-10A9 9 0 1 0 21 13Z',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  controls: 'M3 7h4m6 0h8M3 17h9m6 0h3M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  send: 'M21 3 3 10l8 3 3 8 7-18Zm0 0L11 13',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7',
  bell: 'M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 20q2 3 4 0',
  info: 'M12 11v5m0-9v.2',
  warning: 'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v4m0 4v.2',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  clock: 'M12 7v5l3 2',
  play: 'm10 8 6 4-6 4Z',
  pause: 'M10 9v6m4-6v6',
  check: 'm8 12 3 3 5-6',
  cancel: 'm9 9 6 6m0-6-6 6',
  palette: 'M21 11a9 9 0 1 0-9 10c4 0-1-6 4-6h1q4 0 4-4ZM7 11h.3M10 7h.3M15 8h.3',
}

export type IconName = keyof typeof paths

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" className="shrink-0" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {['info', 'clock', 'play', 'pause', 'check', 'cancel'].includes(name) && (
        <circle cx="12" cy="12" r="9.5" />
      )}
      <path d={paths[name]} />
    </svg>
  )
}
