'use client'

import { useRef, useState } from 'react'
import CloudProjectManager from './CloudProjectManager'
import { FilePlus, FolderOpen, Save } from 'lucide-react'

import {
  readProject,
  downloadProject,
} from '../lib/project-engine'

import type {
  MiningProject,
} from '../lib/project-engine'

type Props = {
  name: string
  canSave: boolean
  onNew: () => void
  onOpen: (project: MiningProject) => void
  onSave: () => MiningProject
  onSaved: (project: MiningProject) => void
}

const buttonClass =
  'flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 py-3 text-sm transition hover:border-[#D4A017] hover:text-[#D4A017] disabled:opacity-30'

export default function ProjectManager({
  name,
  canSave,
  onNew,
  onOpen,
  onSave,
  onSaved,
}: Props) {

  const fileInput = useRef<HTMLInputElement>(null)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function openFile(file: File) {
    setBusy(true)
    setError('')
    setMessage('')

    try {
      const project = await readProject(file)

      if (!window.confirm(
        'Abrir este proyecto reemplazara el trabajo actual. Continuar?'
      )) {
        return
      }

      onOpen(project)

      setMessage(
        `Proyecto abierto: ${project.metadata.name}`
      )

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible abrir el proyecto.'
      )
    } finally {
      setBusy(false)
    }
  }

  function saveFile() {
    setError('')
    setMessage('')

    try {
      const project = onSave()
      const saved = downloadProject(project)

      onSaved(saved)

      setMessage(
        'Archivo AMA preparado para descarga.'
      )

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible guardar el proyecto.'
      )
    }
  }

  function handleNew() {
    if (!window.confirm(
      'Crear un proyecto nuevo reemplazara el trabajo actual. Continuar?'
    )) {
      return
    }

    onNew()
    setError('')
    setMessage('Nuevo proyecto creado.')
  }

  return (
    <section className="my-6 rounded-2xl border border-zinc-800 bg-[#121212] p-5">
      <CloudProjectManager canSave={canSave} onSave={onSave} onOpen={onOpen} />

      <div className="flex flex-wrap items-center justify-between gap-5">

        <div>

          <p className="text-xs tracking-[3px] text-[#D4A017]">
            AMA / PROJECT ENGINE
          </p>

          <h2 className="mt-2 text-xl font-black">
            Project Manager
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            Proyecto activo: {name}
          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            className={buttonClass}
            disabled={busy}
            onClick={handleNew}
          >
            <FilePlus size={18} />
            Nuevo proyecto
          </button>

          <button
            type="button"
            className={buttonClass}
            disabled={busy}
            onClick={() => fileInput.current?.click()}
          >
            <FolderOpen size={18} />
            Abrir .AMA
          </button>

          <button
            type="button"
            className="flex items-center justify-center gap-2 rounded-lg bg-[#D4A017] px-4 py-3 text-sm font-bold text-black disabled:opacity-30"
            disabled={!canSave || busy}
            onClick={saveFile}
          >
            <Save size={18} />
            Guardar .AMA
          </button>

          <input
            ref={fileInput}
            type="file"
            accept=".ama"
            className="hidden"
            onChange={event => {
              const file = event.target.files?.[0]

              event.target.value = ''

              if (file && !busy) {
                void openFile(file)
              }
            }}
          />

        </div>

      </div>

      {busy && (
        <p className="mt-4 text-sm text-[#D4A017]">
          Abriendo proyecto...
        </p>
      )}

      {message && (
        <p className="mt-4 text-sm text-green-400">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-zinc-800 pt-4">

        <span className="text-xs text-zinc-500">
          Almacenamiento local de proyectos mineros
        </span>

        <span className="text-xs text-[#D4A017]">
          AMA FORMAT / V1.0
        </span>

      </div>

    </section>
  )
}