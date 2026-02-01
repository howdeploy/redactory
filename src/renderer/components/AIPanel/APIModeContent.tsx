import { useState, useEffect } from 'react'
import { useSettingsStore, useTranslation } from '@renderer/services/settingsStore'
import { openRouterService } from '@renderer/services/openRouterService'
import { useEditorStore } from '@renderer/services/store'

interface AIHistoryItem {
  id: string
  action: 'fix-errors' | 'prompt' | 'custom'
  promptName?: string
  original: string
  result: string
  timestamp: Date
  model: string
}

export function APIModeContent() {
  const t = useTranslation()
  const {
    openRouterApiKey,
    savedModels,
    selectedModelId,
    customPrompts,
    setSelectedModel,
  } = useSettingsStore()

  const { content } = useEditorStore()

  const [prompt, setPrompt] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [history, setHistory] = useState<AIHistoryItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showPromptMenu, setShowPromptMenu] = useState(false)
  const [showModelMenu, setShowModelMenu] = useState(false)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  // Initialize OpenRouter with API key
  useEffect(() => {
    if (openRouterApiKey) {
      openRouterService.setApiKey(openRouterApiKey)
    }
  }, [openRouterApiKey])

  const selectedModel = savedModels.find(m => m.id === selectedModelId) || savedModels.find(m => m.isDefault)
  const hasApiKey = !!openRouterApiKey
  const hasModel = !!selectedModel

  const handleFixErrors = async () => {
    if (!hasApiKey || !hasModel || !content.trim()) return

    setIsLoading(true)
    setError(null)

    try {
      const result = await openRouterService.fixErrors(content, selectedModel.id)

      const newItem: AIHistoryItem = {
        id: crypto.randomUUID(),
        action: 'fix-errors',
        original: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
        result,
        timestamp: new Date(),
        model: selectedModel.name,
      }

      setHistory((prev) => [newItem, ...prev])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleApplyPrompt = async (promptId: string) => {
    if (!hasApiKey || !hasModel) return

    const selectedPrompt = customPrompts.find(p => p.id === promptId)
    if (!selectedPrompt) return

    setShowPromptMenu(false)
    setIsLoading(true)
    setError(null)

    try {
      // Use content if available, otherwise just the prompt
      const textToProcess = content.trim() || ''
      const result = await openRouterService.applyPrompt(textToProcess, selectedPrompt.prompt, selectedModel.id)

      const newItem: AIHistoryItem = {
        id: crypto.randomUUID(),
        action: 'prompt',
        promptName: selectedPrompt.name,
        original: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
        result,
        timestamp: new Date(),
        model: selectedModel.name,
      }

      setHistory((prev) => [newItem, ...prev])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCustomPrompt = async () => {
    if (!prompt.trim() || !hasApiKey || !hasModel) return

    setIsLoading(true)
    setError(null)

    try {
      const result = await openRouterService.askQuestion(prompt, content, selectedModel.id)

      const newItem: AIHistoryItem = {
        id: crypto.randomUUID(),
        action: 'custom',
        original: prompt,
        result,
        timestamp: new Date(),
        model: selectedModel.name,
      }

      setHistory((prev) => [newItem, ...prev])
      setPrompt('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleApplyResult = (result: string) => {
    const { updateContent } = useEditorStore.getState()
    updateContent(result)
  }

  const handleCopyResult = async (result: string) => {
    try {
      await navigator.clipboard.writeText(result)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  return (
    <>
      {/* Model Selector */}
      <div className="px-4 pt-2 pb-2 border-b border-ctp-surface0">
        {savedModels.length > 0 && (
          <div className="relative">
            <button
              onClick={() => setShowModelMenu(!showModelMenu)}
              className="flex items-center gap-1.5 px-2 py-1.5 text-xs rounded bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text hover:bg-ctp-surface1 transition-colors w-full justify-between"
            >
              <span className="truncate">{selectedModel?.name || t.select}</span>
              <svg className={`w-3 h-3 transition-transform flex-shrink-0 ${showModelMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showModelMenu && (
              <div className="absolute left-0 right-0 top-full mt-1 py-1 bg-ctp-surface0 border border-ctp-surface1 rounded-lg shadow-xl z-20 max-h-48 overflow-y-auto">
                {savedModels.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      setSelectedModel(model.id)
                      setShowModelMenu(false)
                    }}
                    className={`w-full px-3 py-2 text-left text-xs transition-colors ${
                      selectedModelId === model.id
                        ? 'bg-ctp-mauve/20 text-ctp-text'
                        : 'hover:bg-ctp-surface1 text-ctp-subtext0 hover:text-ctp-text'
                    }`}
                  >
                    <div className="truncate">{model.name}</div>
                    {model.isDefault && <span className="text-ctp-mauve text-xs">{t.default}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* API Warning */}
      {(!hasApiKey || !hasModel) && (
        <div className="p-4 bg-ctp-yellow/10 border-b border-ctp-surface0">
          <p className="text-xs text-ctp-yellow">
            {!hasApiKey ? t.apiKeyNotSet : t.noModelsAdded}
          </p>
        </div>
      )}

      {/* Quick actions */}
      <div className="p-4 border-b border-ctp-surface0">
        <div className="flex gap-2">
          {/* Fix Errors Button */}
          <button
            onClick={handleFixErrors}
            disabled={isLoading || !hasApiKey || !hasModel || !content.trim()}
            className="flex-1 py-2.5 rounded-lg border border-ctp-surface1 hover:border-ctp-mauve hover:bg-ctp-mauve/10 text-ctp-text text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t.fixErrors}
          </button>

          {/* Use Prompt Button with Dropdown */}
          <div className="relative flex-1">
            <button
              onClick={() => setShowPromptMenu(!showPromptMenu)}
              disabled={isLoading || !hasApiKey || !hasModel}
              className="w-full h-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-ctp-surface1 hover:border-ctp-mauve hover:bg-ctp-mauve/10 text-ctp-text text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-center">{t.usePrompt}</span>
              <svg className={`w-3.5 h-3.5 flex-shrink-0 transition-transform ${showPromptMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showPromptMenu && (
              <div className="absolute left-0 right-0 top-full mt-1 py-1 bg-ctp-surface0 border border-ctp-surface1 rounded-lg shadow-xl z-10 max-h-48 overflow-y-auto">
                {customPrompts.map((customPrompt) => (
                  <button
                    key={customPrompt.id}
                    onClick={() => handleApplyPrompt(customPrompt.id)}
                    className="w-full px-3 py-2 text-left hover:bg-ctp-surface1 transition-colors"
                  >
                    <div className="text-sm text-ctp-text">{customPrompt.name}</div>
                    <div className="text-xs text-ctp-subtext0 truncate">{customPrompt.prompt}</div>
                  </button>
                ))}
                {customPrompts.length === 0 && (
                  <div className="px-3 py-2 text-xs text-ctp-subtext0">
                    {t.noPrompts}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Custom prompt */}
      <div className="p-4 border-b border-ctp-surface0">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleCustomPrompt()
              }
            }}
            placeholder={t.askAiAnything}
            disabled={!hasApiKey || !hasModel}
            className="w-full h-20 px-3 py-2 text-sm bg-ctp-surface0 rounded-lg border border-ctp-surface1 text-ctp-text placeholder-ctp-subtext0 resize-none focus:outline-none focus:border-ctp-mauve disabled:opacity-50"
          />
          <button
            onClick={handleCustomPrompt}
            disabled={isLoading || !prompt.trim() || !hasApiKey || !hasModel}
            className="absolute bottom-3 right-3 p-1.5 rounded bg-ctp-mauve hover:bg-ctp-mauve/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4 text-ctp-base" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="p-4 border-b border-ctp-surface0 bg-ctp-mauve/5">
          <div className="flex items-center gap-3">
            <div className="animate-spin">
              <svg className="w-5 h-5 text-ctp-mauve" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <span className="text-sm text-ctp-subtext0">{t.generating}</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-4 border-b border-ctp-surface0 bg-ctp-red/10">
          <p className="text-sm text-ctp-red">{error}</p>
        </div>
      )}

      {/* History */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <h3 className="text-xs font-medium text-ctp-subtext0 uppercase tracking-wider mb-3">{t.history}</h3>
          {history.length === 0 ? (
            <p className="text-xs text-ctp-subtext0 text-center py-4">
              {t.noHistory}
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((item) => {
                const isExpanded = expandedItems.has(item.id)
                return (
                  <li
                    key={item.id}
                    className="p-3 rounded-lg bg-ctp-surface0 border border-ctp-surface1"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-ctp-mauve">
                          {item.action === 'fix-errors' ? t.fixErrors : item.promptName || t.custom}
                        </span>
                        <span className="text-xs text-ctp-subtext0/50">{item.model}</span>
                      </div>
                      <span className="text-xs text-ctp-subtext0">
                        {item.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    <p className={`text-sm text-ctp-text whitespace-pre-wrap ${isExpanded ? '' : 'line-clamp-3'}`}>
                      {item.result}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        onClick={() => handleApplyResult(item.result)}
                        className="text-xs text-ctp-subtext0 hover:text-ctp-mauve transition-colors"
                      >
                        {t.apply}
                      </button>
                      <button
                        onClick={() => handleCopyResult(item.result)}
                        className="text-xs text-ctp-subtext0 hover:text-ctp-mauve transition-colors"
                      >
                        {t.copy}
                      </button>
                      <button
                        onClick={() => toggleExpand(item.id)}
                        className="text-xs text-ctp-mauve hover:text-ctp-mauve/80 transition-colors flex items-center gap-1"
                      >
                        <span>{isExpanded ? t.collapse : t.expand}</span>
                        <svg
                          className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
