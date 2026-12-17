'use client'
import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'

export default function ServiceSubmit({children,pendingLabel,className,confirmText}:{children:ReactNode;pendingLabel:string;className:string;confirmText?:string}){
 const {pending}=useFormStatus()
 return <button type="submit" disabled={pending} aria-disabled={pending}
  className={className+' disabled:opacity-50 disabled:cursor-wait'}
  onClick={e=>{if(confirmText&&!window.confirm(confirmText))e.preventDefault()}}>
  {pending?pendingLabel:children}
 </button>
}
