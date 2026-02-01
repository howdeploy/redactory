import { useSettingsStore, useTranslation, type AIPanelMode } from '@renderer/services/settingsStore'

export function ModeSwitcher() {
  const t = useTranslation()
  const { aiPanelMode, setAIPanelMode } = useSettingsStore()

  const modes: { id: AIPanelMode; label: string }[] = [
    { id: 'api', label: t.apiMode },
    { id: 'webview', label: t.webviewMode },
  ]

  return (
    <div className="flex gap-1 p-1 bg-ctp-surface0 rounded-lg">
      {modes.map((mode) => (
        <button
          key={mode.id}
          onClick={() => setAIPanelMode(mode.id)}
          className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            aiPanelMode === mode.id
              ? 'bg-ctp-mauve text-ctp-base'
              : 'text-ctp-subtext0 hover:text-ctp-text hover:bg-ctp-surface1'
          }`}
        >
          {mode.label}
        </button>
      ))}
    </div>
  )
}
