'use client'

import { useEffect, useRef, useState } from 'react'
import type { GeneratedProject } from '../../lib/ama-core'

type Props = {
  generated: GeneratedProject | null
  current: boolean
}

function CadSession({
  generated,
}: {
  generated: GeneratedProject
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('Cargando MORI CAD...')

  function sendProject() {
    frame.current?.contentWindow?.postMessage({
      type: 'AMA_CAD_LOAD',
      revision: generated.id,
      project: generated.project,
    }, window.location.origin)
  }

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      if (event.source !== frame.current?.contentWindow) return

      const message = event.data

      if (!message) return

      if (message.type === 'AMA_CAD_READY') {
        setReady(true)
        return
      }

      if (message.revision !== generated.id) return

      if (message.type === 'AMA_CAD_LOADED') {
        setStatus(
          'Sincronizado: ' + message.count + ' entidades CAD'
        )
      }

      if (message.type === 'AMA_CAD_ERROR') {
        setStatus('Error: ' + message.error)
      }
    }

    window.addEventListener('message', receive)

    return () => {
      window.removeEventListener('message', receive)
    }
  }, [generated.id])

  useEffect(() => {
    if (!ready) return

    frame.current?.contentWindow?.postMessage({
      type: 'AMA_CAD_LOAD',
      revision: generated.id,
      project: generated.project,
    }, window.location.origin)
  }, [ready, generated])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-[#D4A017]">
            MORI CAD / AMA Core
          </h2>
          <p className="text-xs text-zinc-400">
            {status} / Revision {generated.id.slice(0, 8)}
          </p>
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            if (window.confirm(
              'Restaurar la geometria original? Se perderan las ediciones CAD.'
            )) {
              sendProject()
            }
          }}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm disabled:opacity-40"
        >
          Restaurar geometria AMA
        </button>
      </div>

      <p className="text-xs text-zinc-400">
        Copia CAD editable. Las modificaciones no cambian el
        proyecto minero original. Guarde su archivo .mori
        antes de actualizar el proyecto integral.
      </p>

      <iframe
        ref={frame}
        src="/mori-cad.html?bridge=1"
        title="MORI CAD integrado"
        onLoad={() => setReady(true)}
        className="block h-[720px] w-full rounded-xl border border-zinc-800"
        allow="fullscreen"
      />
    </div>
  )
}

export default function MoriCadBridge({
  generated,
  current,
}: Props) {
  if (!generated || !current) {
    return (
      <div className="rounded-xl border border-zinc-800 p-6">
        <h2 className="font-bold text-[#D4A017]">
          MORI CAD Bridge
        </h2>
        <p className="mt-3 text-sm text-zinc-400">
          Genere o actualice el proyecto integral para
          dibujar automaticamente la concesion.
        </p>
      </div>
    )
  }

  return (
    <CadSession
      key={generated.id}
      generated={generated}
    />
  )
}