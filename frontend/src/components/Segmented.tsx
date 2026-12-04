import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

type Option<T> = { value: T; label: string; icon?: ReactNode }

/** A row of options where exactly one is picked. The highlight slides between them. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-panel p-1">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${selected ? 'text-fg' : 'text-muted hover:text-fg'}`}
          >
            {selected && (
              <motion.span
                layoutId={`segmented-${label}`}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-xl border border-line bg-raised shadow-sm"
              />
            )}
            {option.icon && <span className="relative">{option.icon}</span>}
            <span className="relative">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
