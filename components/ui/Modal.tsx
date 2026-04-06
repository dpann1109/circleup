'use client'

import { useEffect, useRef } from 'react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="bg-slate-800 border border-slate-700 rounded-2xl p-0 w-full max-w-md mx-auto shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
        <h2 className="text-base font-bold text-slate-100">{title}</h2>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-200 text-xl leading-none"
        >
          ×
        </button>
      </div>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  )
}
