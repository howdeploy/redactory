import { useSettingsStore, useTranslation } from '@renderer/services/settingsStore'
import { ModeSwitcher } from './ModeSwitcher'
import { APIModeContent } from './APIModeContent'
import { WebViewModeContent } from './WebViewModeContent'

export function AIPanel() {
  const t = useTranslation()
  const { aiPanelMode, openRouterApiKey, savedModels } = useSettingsStore()

  const hasApiKey = !!openRouterApiKey
  const hasModel = savedModels.length > 0

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-ctp-surface0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              aiPanelMode === 'api'
                ? (hasApiKey && hasModel ? 'bg-ctp-green animate-pulse' : 'bg-ctp-red')
                : 'bg-ctp-green animate-pulse'
            }`} />
            <h2 className="text-sm font-medium text-ctp-text">{t.aiAssistant}</h2>
          </div>
        </div>
        {aiPanelMode === 'api' && (
          <p className="text-xs text-ctp-subtext0 mb-3">{t.selectText}</p>
        )}
        <ModeSwitcher />
      </div>

      {/* Content */}
      {aiPanelMode === 'api' ? (
        <APIModeContent />
      ) : (
        <WebViewModeContent />
      )}
    </div>
  )
}
