import { useSyncExternalStore } from 'react'

export type ThemeChoice = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme'
const listeners = new Set<() => void>()

function readSavedChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

let current: ThemeChoice = readSavedChoice()

function isDark(choice: ThemeChoice): boolean {
  if (choice === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches
  return choice === 'dark'
}

export function setTheme(choice: ThemeChoice): void {
  current = choice
  try {
    if (choice === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, choice)
  } catch {
    // Storage can be blocked (private mode). The theme still applies for this visit.
  }
  document.documentElement.classList.toggle('dark', isDark(choice))
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme() {
  const choice = useSyncExternalStore(subscribe, () => current)
  const dark = isDark(choice)
  return { choice, dark, setTheme, toggle: () => setTheme(dark ? 'light' : 'dark') }
}
