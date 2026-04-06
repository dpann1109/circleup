'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'

type ImportSource = 'iphone' | 'yahoo' | 'outlook'
type Step = 'select' | 'upload' | 'preview' | 'importing' | 'done'

interface ImportResult {
  imported: number
  skipped: number
  errors: number
  total: number
}

const SOURCE_INFO = {
  iphone: {
    label: 'iPhone Contacts',
    icon: '📱',
    format: '.vcf',
    instructions: 'On iPhone: Settings → Contacts → Export vCard',
    accept: '.vcf',
  },
  yahoo: {
    label: 'Yahoo Mail',
    icon: '📧',
    format: '.csv',
    instructions: 'In Yahoo Contacts: Actions → Export as CSV',
    accept: '.csv',
  },
  outlook: {
    label: 'Outlook',
    icon: '💼',
    format: '.csv',
    instructions: 'In Outlook: File → Open & Export → Import/Export → Export to CSV',
    accept: '.csv',
  },
}

export function ImportFlow() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('select')
  const [source, setSource] = useState<ImportSource | null>(null)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [previewData, setPreviewData] = useState<{
    totalRows: number
    preview: Array<{ firstName: string; lastName: string; email: string; phone: string }>
    headers?: string[]
    mapping?: Record<string, string | undefined>
  } | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !source) return

    setPendingFile(file)
    setStep('importing') // show spinner while fetching preview
    setProgress(20)
    setError(null)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('source', source)

    try {
      const res = await fetch('/api/import/preview', { method: 'POST', body: formData })
      if (!res.ok) throw new Error('Preview failed')
      const data = await res.json()
      setPreviewData(data)
      setProgress(0)
      setStep('preview')
    } catch {
      setError('Could not read file. Please check the format and try again.')
      setStep('upload')
    }
  }

  async function handleConfirmImport() {
    if (!pendingFile || !source) return
    setStep('importing')
    setProgress(10)

    const formData = new FormData()
    formData.append('file', pendingFile)
    formData.append('source', source)

    try {
      setProgress(40)
      const res = await fetch('/api/import', { method: 'POST', body: formData })
      setProgress(90)
      if (!res.ok) throw new Error('Import failed')
      const data = await res.json()
      setResult(data)
      setProgress(100)
      setStep('done')
    } catch {
      setError('Import failed. Please try again.')
      setStep('preview')
    }
  }

  if (step === 'select') {
    return (
      <div>
        <p className="text-sm text-slate-400 mb-4">Choose your contacts source:</p>
        <div className="flex flex-col gap-3">
          {(Object.entries(SOURCE_INFO) as [ImportSource, typeof SOURCE_INFO.iphone][]).map(([key, info]) => (
            <button
              key={key}
              onClick={() => { setSource(key); setStep('upload') }}
              className="flex items-center gap-4 bg-slate-800 rounded-xl px-4 py-4 hover:bg-slate-700 transition-colors text-left"
            >
              <span className="text-2xl">{info.icon}</span>
              <div>
                <p className="font-semibold text-slate-100">{info.label}</p>
                <p className="text-xs text-slate-500">{info.format} file</p>
              </div>
              <span className="ml-auto text-slate-500">›</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (step === 'upload' && source) {
    const info = SOURCE_INFO[source]
    return (
      <div>
        <button onClick={() => setStep('select')} className="text-slate-400 text-sm mb-4 flex items-center gap-1">
          ‹ Back
        </button>
        <div className="bg-slate-800 rounded-xl p-4 mb-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">How to export</p>
          <p className="text-sm text-slate-300">{info.instructions}</p>
        </div>
        {error && (
          <p className="text-sm text-red-400 mb-3">{error}</p>
        )}
        <label className="block">
          <div className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors cursor-pointer">
            <p className="text-4xl mb-2">{info.icon}</p>
            <p className="text-sm font-semibold text-slate-300">Tap to upload {info.format} file</p>
            <p className="text-xs text-slate-500 mt-1">{info.label}</p>
          </div>
          <input
            type="file"
            accept={info.accept}
            onChange={handleFile}
            className="sr-only"
          />
        </label>
      </div>
    )
  }

  if (step === 'preview' && previewData && source) {
    return (
      <div>
        <button onClick={() => setStep('upload')} className="text-slate-400 text-sm mb-4 flex items-center gap-1">
          ‹ Back
        </button>

        <div className="bg-slate-800 rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
            {previewData.totalRows} contacts detected
          </p>

          {/* Column mapping (CSV only) */}
          {previewData.mapping && (
            <div className="mb-4">
              <p className="text-xs text-slate-400 mb-2">Fields mapped automatically:</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(previewData.mapping).map(([field, col]) => (
                  <div key={field} className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 capitalize w-20">{field}:</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${col ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-slate-500'}`}>
                      {col ?? 'not found'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Preview rows */}
          <p className="text-xs text-slate-400 mb-2">First 3 contacts:</p>
          <div className="flex flex-col gap-1.5">
            {previewData.preview.map((row, i) => (
              <div key={i} className="bg-slate-700 rounded-lg px-3 py-2">
                <p className="text-sm text-slate-200 font-medium">{row.firstName} {row.lastName}</p>
                <p className="text-xs text-slate-500">{row.email || '—'} · {row.phone || '—'}</p>
              </div>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-red-400 mb-3">{error}</p>}

        <Button variant="primary" size="lg" onClick={handleConfirmImport}>
          Import {previewData.totalRows} contacts →
        </Button>
      </div>
    )
  }

  if (step === 'importing') {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-4">⏳</div>
        <p className="text-slate-300 font-semibold">Importing contacts…</p>
        <div className="mt-4 bg-slate-700 rounded-full h-2 w-full max-w-xs mx-auto overflow-hidden">
          <div
            className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-slate-500 mt-2">{progress}%</p>
      </div>
    )
  }

  if (step === 'done' && result) {
    return (
      <div>
        <div className="text-center py-4 mb-5">
          <p className="text-4xl mb-2">✅</p>
          <p className="text-lg font-bold text-slate-100">Import complete</p>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-slate-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{result.imported}</p>
            <p className="text-xs text-slate-500 mt-1">Imported</p>
          </div>
          <div className="bg-slate-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{result.skipped}</p>
            <p className="text-xs text-slate-500 mt-1">Skipped</p>
          </div>
          <div className="bg-slate-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{result.errors}</p>
            <p className="text-xs text-slate-500 mt-1">Errors</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 text-center mb-5">
          {result.skipped > 0 ? 'Duplicates were skipped. ' : ''}
          Next: go to Contacts and assign frequency + activity tags.
        </p>
        <div className="flex flex-col gap-2">
          <Button variant="primary" size="lg" onClick={() => router.push('/contacts')}>
            Go to Contacts →
          </Button>
          <Button variant="ghost" size="md" onClick={() => { setStep('select'); setResult(null) }}>
            Import another file
          </Button>
        </div>
      </div>
    )
  }

  return null
}
