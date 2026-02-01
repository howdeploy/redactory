import { useState, createContext, useContext } from 'react'
import { Layout } from './components/Layout'
import { ThemeProvider } from './components/ThemeProvider'
import { SettingsModal } from './components/Settings'

// Settings modal context
interface SettingsContextType {
  openSettings: () => void
}

const SettingsContext = createContext<SettingsContextType | null>(null)

export function useSettingsModal() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettingsModal must be used within SettingsProvider')
  return context
}

function App() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  return (
    <ThemeProvider>
      <SettingsContext.Provider value={{ openSettings: () => setIsSettingsOpen(true) }}>
        <div className="min-h-screen bg-ctp-base text-ctp-text antialiased">
          <Layout />
          <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        </div>
      </SettingsContext.Provider>
    </ThemeProvider>
  )
}

export default App
