import { Monitor, Moon, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { SectionBlock } from '../../components/SectionBlock'
import { Segmented } from '../../components/Segmented'
import { useTheme, type ThemeChoice } from '../../lib/theme'
import { PageHeader } from '../layout/PageHeader'

const THEME_OPTIONS: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun size={16} /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={16} /> },
  { value: 'system', label: 'System', icon: <Monitor size={16} /> },
]

export default function Settings() {
  const { choice, setTheme } = useTheme()

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 sm:px-10 sm:py-14">
      <PageHeader title="Settings" />

      <SectionBlock title="Appearance" description="System follows your device's light or dark setting.">
        <Segmented label="Theme" options={THEME_OPTIONS} value={choice} onChange={setTheme} />
      </SectionBlock>
    </div>
  )
}
