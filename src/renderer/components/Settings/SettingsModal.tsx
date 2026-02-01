import { useState, useEffect } from 'react'
import { useSettingsStore, useTranslation, type CatppuccinTheme, type Language } from '@renderer/services/settingsStore'
import { openRouterService, type OpenRouterModel } from '@renderer/services/openRouterService'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

type SettingsTab = 'general' | 'api' | 'prompts' | 'webview'

const THEMES: { id: CatppuccinTheme; name: string; descriptionKey: 'lightTheme' | 'mediumDark' | 'dark' | 'darkest' }[] = [
  { id: 'latte', name: 'Latte', descriptionKey: 'lightTheme' },
  { id: 'frappe', name: 'Frappé', descriptionKey: 'mediumDark' },
  { id: 'macchiato', name: 'Macchiato', descriptionKey: 'dark' },
  { id: 'mocha', name: 'Mocha', descriptionKey: 'darkest' },
]

const LANGUAGES: { id: Language; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'ru', name: 'Русский' },
]

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const t = useTranslation()
  const {
    language,
    theme,
    openRouterApiKey,
    savedModels,
    selectedModelId,
    customPrompts,
    webViewConfig,
    setLanguage,
    setTheme,
    setOpenRouterApiKey,
    addSavedModel,
    removeSavedModel,
    setDefaultModel,
    addCustomPrompt,
    updateCustomPrompt,
    removeCustomPrompt,
    setWebViewProviderEnabled,
  } = useSettingsStore()

  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const [apiKeyInput, setApiKeyInput] = useState(openRouterApiKey)
  const [availableModels, setAvailableModels] = useState<OpenRouterModel[]>([])
  const [isLoadingModels, setIsLoadingModels] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)
  const [modelSearch, setModelSearch] = useState('')

  // Prompt editing state
  const [editingPrompt, setEditingPrompt] = useState<string | null>(null)
  const [newPromptName, setNewPromptName] = useState('')
  const [newPromptText, setNewPromptText] = useState('')
  const [isAddingPrompt, setIsAddingPrompt] = useState(false)

  // WebView session clearing state
  const [clearingSession, setClearingSession] = useState<string | null>(null)
  const [sessionCleared, setSessionCleared] = useState<string | null>(null)

  useEffect(() => {
    setApiKeyInput(openRouterApiKey)
  }, [openRouterApiKey])

  const handleSaveApiKey = () => {
    setOpenRouterApiKey(apiKeyInput)
    openRouterService.setApiKey(apiKeyInput)
  }

  const handleFetchModels = async () => {
    if (!apiKeyInput) return

    setIsLoadingModels(true)
    setModelsError(null)
    openRouterService.setApiKey(apiKeyInput)

    try {
      const models = await openRouterService.fetchModels()
      setAvailableModels(models)
    } catch (error) {
      setModelsError(error instanceof Error ? error.message : 'Failed to fetch models')
    } finally {
      setIsLoadingModels(false)
    }
  }

  const filteredModels = availableModels.filter(model =>
    model.name.toLowerCase().includes(modelSearch.toLowerCase()) ||
    model.id.toLowerCase().includes(modelSearch.toLowerCase())
  )

  const handleAddPrompt = () => {
    if (newPromptName.trim() && newPromptText.trim()) {
      addCustomPrompt(newPromptName.trim(), newPromptText.trim())
      setNewPromptName('')
      setNewPromptText('')
      setIsAddingPrompt(false)
    }
  }

  const handleUpdatePrompt = (id: string) => {
    if (newPromptName.trim() && newPromptText.trim()) {
      updateCustomPrompt(id, newPromptName.trim(), newPromptText.trim())
      setEditingPrompt(null)
      setNewPromptName('')
      setNewPromptText('')
    }
  }

  const startEditPrompt = (prompt: { id: string; name: string; prompt: string }) => {
    setEditingPrompt(prompt.id)
    setNewPromptName(prompt.name)
    setNewPromptText(prompt.prompt)
  }

  const handleClearSession = async (provider: 'perplexity' | 'claude') => {
    setClearingSession(provider)
    setSessionCleared(null)
    try {
      const result = await window.electronAPI.clearWebViewSession(`persist:${provider}`)
      if (result.success) {
        setSessionCleared(provider)
        setTimeout(() => setSessionCleared(null), 2000)
      }
    } finally {
      setClearingSession(null)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-ctp-base w-full max-w-2xl max-h-[80vh] rounded-xl shadow-2xl overflow-hidden border border-ctp-surface0">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-ctp-surface0">
          <h2 className="text-lg font-semibold text-ctp-text">{t.settings}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-ctp-surface0">
          {(['general', 'api', 'prompts', 'webview'] as SettingsTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'text-ctp-mauve border-b-2 border-ctp-mauve'
                  : 'text-ctp-subtext0 hover:text-ctp-text'
              }`}
            >
              {tab === 'general' && t.general}
              {tab === 'api' && 'API'}
              {tab === 'prompts' && t.prompts}
              {tab === 'webview' && t.webview}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
          {/* General Settings */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              {/* Language */}
              <div>
                <label className="block text-sm font-medium text-ctp-text mb-2">{t.language}</label>
                <div className="flex gap-2">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      onClick={() => setLanguage(lang.id)}
                      className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                        language === lang.id
                          ? 'bg-ctp-mauve text-ctp-base'
                          : 'bg-ctp-surface0 text-ctp-text hover:bg-ctp-surface1'
                      }`}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme */}
              <div>
                <label className="block text-sm font-medium text-ctp-text mb-2">{t.theme}</label>
                <div className="grid grid-cols-2 gap-2">
                  {THEMES.map((themeOption) => (
                    <button
                      key={themeOption.id}
                      onClick={() => setTheme(themeOption.id)}
                      className={`px-4 py-3 rounded-lg text-left transition-colors ${
                        theme === themeOption.id
                          ? 'bg-ctp-mauve text-ctp-base'
                          : 'bg-ctp-surface0 text-ctp-text hover:bg-ctp-surface1'
                      }`}
                    >
                      <div className="font-medium">{themeOption.name}</div>
                      <div className={`text-xs ${theme === themeOption.id ? 'text-ctp-base/70' : 'text-ctp-subtext0'}`}>
                        {t[themeOption.descriptionKey]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* API Settings */}
          {activeTab === 'api' && (
            <div className="space-y-6">
              {/* API Key */}
              <div>
                <label className="block text-sm font-medium text-ctp-text mb-2">{t.openRouterKey}</label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={t.enterApiKey}
                    className="flex-1 px-3 py-2 rounded-lg bg-ctp-surface0 border border-ctp-surface1 text-ctp-text placeholder-ctp-subtext0 focus:outline-none focus:border-ctp-mauve"
                  />
                  <button
                    onClick={handleSaveApiKey}
                    className="px-4 py-2 rounded-lg bg-ctp-mauve text-ctp-base hover:bg-ctp-mauve/90 transition-colors"
                  >
                    {t.save}
                  </button>
                </div>
              </div>

              {/* Fetch Models */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-ctp-text">{t.models}</label>
                  <button
                    onClick={handleFetchModels}
                    disabled={!apiKeyInput || isLoadingModels}
                    className="px-3 py-1.5 text-sm rounded-lg bg-ctp-surface0 text-ctp-text hover:bg-ctp-surface1 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isLoadingModels ? '...' : t.fetchModels}
                  </button>
                </div>

                {modelsError && (
                  <div className="p-3 mb-3 rounded-lg bg-ctp-red/10 text-ctp-red text-sm">
                    {modelsError}
                  </div>
                )}

                {/* Saved Models */}
                {savedModels.length > 0 && (
                  <div className="mb-4">
                    <div className="text-xs text-ctp-subtext0 mb-2">
                      {t.addedModels}
                    </div>
                    <div className="space-y-2">
                      {savedModels.map((model) => (
                        <div
                          key={model.id}
                          className={`flex items-center justify-between p-3 rounded-lg ${
                            model.isDefault ? 'bg-ctp-mauve/20 border border-ctp-mauve' : 'bg-ctp-surface0'
                          }`}
                        >
                          <div>
                            <div className="text-sm text-ctp-text">{model.name}</div>
                            <div className="text-xs text-ctp-subtext0">{model.id}</div>
                          </div>
                          <div className="flex gap-2">
                            {!model.isDefault && (
                              <button
                                onClick={() => setDefaultModel(model.id)}
                                className="text-xs text-ctp-subtext0 hover:text-ctp-mauve transition-colors"
                              >
                                {t.setDefault}
                              </button>
                            )}
                            <button
                              onClick={() => removeSavedModel(model.id)}
                              className="text-xs text-ctp-red hover:text-ctp-red/80 transition-colors"
                            >
                              {t.removeModel}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Available Models Search */}
                {availableModels.length > 0 && (
                  <div>
                    <input
                      type="text"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder={t.searchModels}
                      className="w-full px-3 py-2 mb-2 rounded-lg bg-ctp-surface0 border border-ctp-surface1 text-ctp-text placeholder-ctp-subtext0 focus:outline-none focus:border-ctp-mauve text-sm"
                    />
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {filteredModels.slice(0, 50).map((model) => {
                        const isAdded = savedModels.some(m => m.id === model.id)
                        return (
                          <div
                            key={model.id}
                            className="flex items-center justify-between p-2 rounded-lg bg-ctp-surface0 hover:bg-ctp-surface1"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-ctp-text truncate">{model.name}</div>
                              <div className="text-xs text-ctp-subtext0 truncate">{model.id}</div>
                            </div>
                            <button
                              onClick={() => addSavedModel({ id: model.id, name: model.name })}
                              disabled={isAdded}
                              className={`ml-2 px-2 py-1 text-xs rounded transition-colors ${
                                isAdded
                                  ? 'text-ctp-subtext0 cursor-not-allowed'
                                  : 'text-ctp-mauve hover:bg-ctp-mauve/20'
                              }`}
                            >
                              {isAdded ? '✓' : '+'}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {availableModels.length === 0 && savedModels.length === 0 && (
                  <div className="text-center py-8 text-ctp-subtext0 text-sm">
                    {t.noModelsYet}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Prompts Settings */}
          {activeTab === 'prompts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-ctp-text">{t.customPrompts}</label>
                <button
                  onClick={() => setIsAddingPrompt(true)}
                  className="px-3 py-1.5 text-sm rounded-lg bg-ctp-mauve text-ctp-base hover:bg-ctp-mauve/90 transition-colors"
                >
                  + {t.addPrompt}
                </button>
              </div>

              {/* Add new prompt form */}
              {isAddingPrompt && (
                <div className="p-4 rounded-lg bg-ctp-surface0 space-y-3">
                  <input
                    type="text"
                    value={newPromptName}
                    onChange={(e) => setNewPromptName(e.target.value)}
                    placeholder={t.promptName}
                    className="w-full px-3 py-2 rounded-lg bg-ctp-base border border-ctp-surface1 text-ctp-text placeholder-ctp-subtext0 focus:outline-none focus:border-ctp-mauve text-sm"
                  />
                  <textarea
                    value={newPromptText}
                    onChange={(e) => setNewPromptText(e.target.value)}
                    placeholder={t.promptText}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg bg-ctp-base border border-ctp-surface1 text-ctp-text placeholder-ctp-subtext0 focus:outline-none focus:border-ctp-mauve text-sm resize-none"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => {
                        setIsAddingPrompt(false)
                        setNewPromptName('')
                        setNewPromptText('')
                      }}
                      className="px-3 py-1.5 text-sm rounded-lg text-ctp-subtext0 hover:text-ctp-text transition-colors"
                    >
                      {t.cancel}
                    </button>
                    <button
                      onClick={handleAddPrompt}
                      className="px-3 py-1.5 text-sm rounded-lg bg-ctp-mauve text-ctp-base hover:bg-ctp-mauve/90 transition-colors"
                    >
                      {t.save}
                    </button>
                  </div>
                </div>
              )}

              {/* Prompts list */}
              <div className="space-y-2">
                {customPrompts.map((prompt) => (
                  <div key={prompt.id} className="p-4 rounded-lg bg-ctp-surface0">
                    {editingPrompt === prompt.id ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={newPromptName}
                          onChange={(e) => setNewPromptName(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-ctp-base border border-ctp-surface1 text-ctp-text focus:outline-none focus:border-ctp-mauve text-sm"
                        />
                        <textarea
                          value={newPromptText}
                          onChange={(e) => setNewPromptText(e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 rounded-lg bg-ctp-base border border-ctp-surface1 text-ctp-text focus:outline-none focus:border-ctp-mauve text-sm resize-none"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => {
                              setEditingPrompt(null)
                              setNewPromptName('')
                              setNewPromptText('')
                            }}
                            className="px-3 py-1.5 text-sm rounded-lg text-ctp-subtext0 hover:text-ctp-text transition-colors"
                          >
                            {t.cancel}
                          </button>
                          <button
                            onClick={() => handleUpdatePrompt(prompt.id)}
                            className="px-3 py-1.5 text-sm rounded-lg bg-ctp-mauve text-ctp-base hover:bg-ctp-mauve/90 transition-colors"
                          >
                            {t.save}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between">
                          <div className="font-medium text-ctp-text">{prompt.name}</div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => startEditPrompt(prompt)}
                              className="text-xs text-ctp-subtext0 hover:text-ctp-mauve transition-colors"
                            >
                              {t.edit}
                            </button>
                            <button
                              onClick={() => removeCustomPrompt(prompt.id)}
                              className="text-xs text-ctp-red hover:text-ctp-red/80 transition-colors"
                            >
                              {t.delete}
                            </button>
                          </div>
                        </div>
                        <div className="mt-2 text-sm text-ctp-subtext0 line-clamp-2">{prompt.prompt}</div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WebView Settings */}
          {activeTab === 'webview' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-ctp-text mb-4">{t.webviewSettings}</label>

                {/* Perplexity */}
                <div className="p-4 rounded-lg bg-ctp-surface0 mb-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-ctp-text">{t.perplexity}</span>
                      <span className={`text-xs px-2 py-0.5 rounded ${webViewConfig.perplexity.enabled ? 'bg-ctp-green/20 text-ctp-green' : 'bg-ctp-surface1 text-ctp-subtext0'}`}>
                        {webViewConfig.perplexity.enabled ? t.enabled : t.disabled}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleClearSession('perplexity')}
                        disabled={clearingSession === 'perplexity'}
                        className="px-3 py-1.5 text-xs rounded-lg bg-ctp-surface1 text-ctp-subtext0 hover:text-ctp-text hover:bg-ctp-surface2 disabled:opacity-50 transition-colors"
                      >
                        {clearingSession === 'perplexity' ? '...' : sessionCleared === 'perplexity' ? t.sessionCleared : t.clearSession}
                      </button>
                      <button
                        onClick={() => setWebViewProviderEnabled('perplexity', !webViewConfig.perplexity.enabled)}
                        className={`relative w-10 h-5 rounded-full transition-colors ${webViewConfig.perplexity.enabled ? 'bg-ctp-mauve' : 'bg-ctp-surface1'}`}
                      >
                        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${webViewConfig.perplexity.enabled ? 'left-5' : 'left-0.5'}`} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-ctp-subtext0">{webViewConfig.perplexity.url}</p>
                </div>

                {/* Claude */}
                <div className="p-4 rounded-lg bg-ctp-surface0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-ctp-text">{t.claude}</span>
                      <span className={`text-xs px-2 py-0.5 rounded ${webViewConfig.claude.enabled ? 'bg-ctp-green/20 text-ctp-green' : 'bg-ctp-surface1 text-ctp-subtext0'}`}>
                        {webViewConfig.claude.enabled ? t.enabled : t.disabled}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleClearSession('claude')}
                        disabled={clearingSession === 'claude'}
                        className="px-3 py-1.5 text-xs rounded-lg bg-ctp-surface1 text-ctp-subtext0 hover:text-ctp-text hover:bg-ctp-surface2 disabled:opacity-50 transition-colors"
                      >
                        {clearingSession === 'claude' ? '...' : sessionCleared === 'claude' ? t.sessionCleared : t.clearSession}
                      </button>
                      <button
                        onClick={() => setWebViewProviderEnabled('claude', !webViewConfig.claude.enabled)}
                        className={`relative w-10 h-5 rounded-full transition-colors ${webViewConfig.claude.enabled ? 'bg-ctp-mauve' : 'bg-ctp-surface1'}`}
                      >
                        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${webViewConfig.claude.enabled ? 'left-5' : 'left-0.5'}`} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-ctp-subtext0">{webViewConfig.claude.url}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
