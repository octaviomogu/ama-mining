'use client'
import {useActionState} from 'react'
import {login} from './actions'
import ui from './portal.module.css'
export default function Login(){
 const [result,action,pending]=useActionState(login,{message:''})
 return <main className={ui.login}>
  <div className={ui.loginCard}>
   <div className={ui.brand}>AMA<span>.</span><small>MINING TECHNOLOGY</small></div>
   <div className={ui.loginText}><p className={ui.eyebrow}>CLIENT PORTAL</p><h1>Tu cartera, en un solo lugar.</h1><p>Acceso reservado a clientes autorizados de AMA Mining.</p></div>
   <form action={action} className={ui.loginForm}><label htmlFor="code">Clave privada de acceso</label><input id="code" name="code" type="password" autoComplete="current-password" required minLength={24} maxLength={128} placeholder="Introduce la clave entregada por AMA"/><button type="submit" disabled={pending}>{pending?'Verificando…':'Ingresar al portal'}</button>{result.message&&<p role="alert">{result.message}</p>}</form>
   <p className={ui.loginNote}>La clave es personal y temporal. No corresponde a la ClaveÚnica del Estado. Si venció, contacta a tu asesor AMA.</p>
   <a href="/">Volver a AMA Mining</a>
  </div>
  <aside className={ui.loginAside}><p>Gestión estratégica de activos</p><h2>Información clara.<br/>Decisiones informadas.</h2><div>Catastro · Documentación · Planificación</div></aside>
 </main>
}
