import { useEffect, useState } from 'react'
import { FormMessage } from '../components/FormMessage'
import { primaryButton } from '../components/styles'
import { api, errorMessage } from '../lib/api'
import type { PresetCompany } from '../lib/types'
import { StepHeading } from './parts'

export type PresetSelection = {
  companyId: string
  companyName: string
  role: string
  includeBehavioural: boolean
}

export function PresetStep({
  initial,
  onConfirmed,
}: {
  initial: PresetSelection | null
  onConfirmed: (selection: PresetSelection) => void
}) {
  const [presets, setPresets] = useState<PresetCompany[]>([])
  const [companyId, setCompanyId] = useState(initial?.companyId ?? '')
  const [role, setRole] = useState(initial?.role ?? '')
  const [includeBehavioural, setIncludeBehavioural] = useState(initial?.includeBehavioural ?? true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<PresetCompany[]>('/interviews/presets')
      .then((list) => {
        setPresets(list)
        if (!initial && list.length > 0) {
          setCompanyId(list[0].id)
          setRole(list[0].roles[0] ?? '')
        }
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [initial])

  const selectedCompany = presets.find((p) => p.id === companyId) ?? null

  function pickCompany(id: string) {
    setCompanyId(id)
    const found = presets.find((p) => p.id === id)
    setRole(found?.roles[0] ?? '')
  }

  function continueNext() {
    if (!selectedCompany || !role) return
    onConfirmed({
      companyId: selectedCompany.id,
      companyName: selectedCompany.company,
      role,
      includeBehavioural,
    })
  }

  if (loading) return <p className="py-10 text-sm text-muted">Loading company question banks…</p>

  return (
    <div>
      <StepHeading
        title="Pick a company and role"
        text="Questions come straight from that company's preset bank for the role you choose."
      />

      <div className="grid gap-2.5 sm:grid-cols-3">
        {presets.map((preset) => {
          const active = preset.id === companyId
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => pickCompany(preset.id)}
              className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                active ? 'border-fg bg-raised text-fg shadow-sm' : 'border-line bg-panel text-muted hover:text-fg'
              }`}
            >
              {preset.company}
            </button>
          )
        })}
      </div>

      {selectedCompany && (
        <div className="mt-8 border-t border-line pt-6">
          <p className="mb-3 text-sm font-medium">Role at {selectedCompany.company}</p>
          <div className="flex flex-wrap gap-2">
            {selectedCompany.roles.map((item) => {
              const active = item === role
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRole(item)}
                  className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                    active ? 'border-fg bg-fg text-bg font-medium' : 'border-line text-muted hover:text-fg'
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <label className="mt-6 flex items-start gap-3 border-t border-line pt-6 text-[15px] leading-relaxed text-muted">
        <input
          type="checkbox"
          checked={includeBehavioural}
          onChange={(e) => setIncludeBehavioural(e.target.checked)}
          className="mt-1 size-4 accent-(--accent)"
        />
        <span>Include behavioural questions as part of this preset interview.</span>
      </label>

      <div className="mt-4"><FormMessage error={error} /></div>
      <div className="mt-8 flex justify-end border-t border-line pt-8">
        <button
          type="button"
          onClick={continueNext}
          disabled={!selectedCompany || !role}
          className={primaryButton}
        >
          Continue
        </button>
      </div>
    </div>
  )
}
