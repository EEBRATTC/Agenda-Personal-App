import { normalizeHour } from '../../domain/dates'
import { useState } from 'react'

type Props = {
  label:string
  clock:'12'|'24'
  value:string
  change:(value:string)=>void
  name?:string
  required?:boolean
  disabled?:boolean
  className:string
}

export default function ClockField({label,clock,value,change,...props}:Props) {
  const twelve = clock==='12'
  const [partial,setPartial] = useState<string>()
  const [period,setPeriod] = useState('am')
  const hour = Number(value.slice(0,2))
  const meridian = value ? (hour>=12?'pm':'am') : period
  const shown = twelve && value ? String(hour%12 || 12).padStart(2,'0')+value.slice(2) : value
  const pattern = twelve ? '(0?[1-9]|1[0-2])(:[0-5][0-9])?' : '([01]?[0-9]|2[0-3])(:[0-5][0-9])?'
  function input(raw:string,half=meridian,finish=false) {
    if (!raw) {
      setPartial(props.required?'':undefined)
      change('')
      return
    }
    const normalized=normalizeHour(raw,clock,half==='pm'?'pm':'am')
    if (!normalized || (!finish && !raw.includes(':'))) {
      setPartial(raw)
      return
    }
    setPartial(undefined)
    if(normalized!==value)change(normalized)
  }
  return <span className="flex min-w-0 items-center gap-1">
    <input {...props} className={props.className+' min-w-0'} autoComplete="off" aria-label={label} type="text" placeholder={twelve?'12:00':'00:00'} maxLength={5}
      pattern={pattern} title={twelve?'Hora entre 01:00 y 12:59':'Hora entre 00:00 y 23:59'}
      onBlur={()=>{if(partial)input(partial,meridian,true)}}
      onKeyDown={event=>{
        if(event.key==='Enter' && partial && normalizeHour(partial,clock,meridian==='pm'?'pm':'am')){
          event.preventDefault()
          const form=event.currentTarget.form
          input(partial,meridian,true)
          if(form)requestAnimationFrame(()=>form.requestSubmit())
        }
      }}
      value={partial??shown} onChange={e=>input(e.target.value)} />
    {twelve && <select className="clock-period min-h-11 rounded-lg border border-control bg-canvas" aria-label={'Periodo de '+label.toLowerCase()}
      disabled={props.disabled} value={meridian} onChange={e=>{
        setPeriod(e.target.value)
        if (shown) input(partial??shown,e.target.value,true)
      }}><option value="am">a. m.</option><option value="pm">p. m.</option></select>}
    {!props.required && !props.disabled && (value || partial) && <button type="button" className="min-h-11 px-2 text-accent"
      aria-label={'Quitar '+label.toLowerCase()} onClick={()=>input('')}>×</button>}
  </span>
}
