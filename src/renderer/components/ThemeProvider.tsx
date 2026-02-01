import { useEffect } from 'react'
import { useSettingsStore } from '@renderer/services/settingsStore'

interface ThemeProviderProps {
  children: React.ReactNode
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { theme } = useSettingsStore()

  useEffect(() => {
    // Apply theme to root element
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return <>{children}</>
}
