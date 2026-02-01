import { useSettingsStore, useTranslation, type WebViewProvider } from '@renderer/services/settingsStore'
import { AIWebView } from './AIWebView'

export function WebViewModeContent() {
  const t = useTranslation()
  const { activeWebViewProvider, setActiveWebViewProvider, webViewConfig } = useSettingsStore()

  const providers: { id: WebViewProvider; label: string }[] = [
    { id: 'perplexity', label: t.perplexity },
    { id: 'claude', label: t.claude },
  ]

  const enabledProviders = providers.filter(p => webViewConfig[p.id].enabled)
  const currentProvider = webViewConfig[activeWebViewProvider].enabled
    ? activeWebViewProvider
    : enabledProviders[0]?.id

  // No providers enabled
  if (enabledProviders.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-sm text-ctp-subtext0 text-center">
          No WebView providers enabled. Enable Perplexity or Claude in Settings.
        </p>
      </div>
    )
  }

  const currentUrl = webViewConfig[currentProvider].url

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Provider Tabs */}
      {enabledProviders.length > 1 && (
        <div className="flex gap-1 p-2 border-b border-ctp-surface0">
          {enabledProviders.map((provider) => (
            <button
              key={provider.id}
              onClick={() => setActiveWebViewProvider(provider.id)}
              className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                currentProvider === provider.id
                  ? 'bg-ctp-surface1 text-ctp-text'
                  : 'text-ctp-subtext0 hover:text-ctp-text hover:bg-ctp-surface0'
              }`}
            >
              {provider.label}
            </button>
          ))}
        </div>
      )}

      {/* WebView */}
      <AIWebView
        key={currentProvider}
        provider={currentProvider}
        url={currentUrl}
      />
    </div>
  )
}
