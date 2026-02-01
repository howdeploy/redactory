import { useEffect, useState, useCallback } from 'react'
import { useEditorStore, startAutoSave, stopAutoSave } from '@renderer/services/store'
import { useTranslation } from '@renderer/services/settingsStore'
import { useSettingsModal } from '@renderer/App'
import { DraftManager } from '../DraftManager/DraftManager'
import { Editor } from '../Editor/Editor'
import { AIPanel } from '../AIPanel/AIPanel'
import { PLATFORM_CONFIGS, type PlatformMode } from '@shared/types'

const platformIcons: Record<PlatformMode, string> = {
  telegram: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z',
  twitter: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  teletype: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 2l5 5h-5V4zM8 12h8v2H8v-2zm0 4h8v2H8v-2zm0-8h4v2H8V8z',
}

export function Layout() {
  const {
    panels,
    platformMode,
    setPlatformMode,
    charCount,
    wordCount,
    threadCount,
    isModified,
    lastSavedAt,
    loadFromStorage,
    content,
    updateContent,
  } = useEditorStore()

  const t = useTranslation()
  const { openSettings } = useSettingsModal()
  const [copyFeedback, setCopyFeedback] = useState(false)

  const config = PLATFORM_CONFIGS[platformMode]
  const isOverLimit = config.charLimit ? charCount > config.charLimit : false
  const limitPercent = config.charLimit ? Math.min((charCount / config.charLimit) * 100, 100) : 0

  // Copy all text to clipboard
  const handleCopyAll = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopyFeedback(true)
      setTimeout(() => setCopyFeedback(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }, [content])

  // Add new thread (2 empty lines + separator) for Twitter auto-thread
  const handleNewThread = useCallback(() => {
    const separator = '\n\n---\n\n'
    updateContent(content + separator)
  }, [content, updateContent])

  // Auto-split content into tweets at word boundaries
  const handleAutoThread = useCallback(() => {
    if (!content.trim()) return

    const maxLength = 270 // Leave room for tweet numbering
    const separator = '\n\n---\n\n'

    // Remove existing separators first
    const cleanContent = content.replace(/\n\n---\n\n/g, ' ').replace(/\s+/g, ' ').trim()

    if (cleanContent.length <= maxLength) {
      updateContent(cleanContent)
      return
    }

    const words = cleanContent.split(' ')
    const tweets: string[] = []
    let currentTweet = ''

    for (const word of words) {
      const potentialTweet = currentTweet ? `${currentTweet} ${word}` : word

      if (potentialTweet.length <= maxLength) {
        currentTweet = potentialTweet
      } else {
        if (currentTweet) {
          tweets.push(currentTweet)
        }
        currentTweet = word
      }
    }

    if (currentTweet) {
      tweets.push(currentTweet)
    }

    updateContent(tweets.join(separator))
  }, [content, updateContent])

  // Initialize auto-save and load from storage
  useEffect(() => {
    loadFromStorage()
    startAutoSave()
    return () => stopAutoSave()
  }, [loadFromStorage])

  return (
    <div className="flex h-screen bg-ctp-base overflow-hidden">
      {/* Left Panel - AI Assistant */}
      <aside
        className="flex-shrink-0 bg-ctp-mantle border-r border-ctp-surface0"
        style={{ width: panels.leftPanelWidth }}
      >
        <AIPanel />
      </aside>

      {/* Center - Editor */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <header className="h-12 flex items-center justify-between px-4 bg-ctp-crust border-b border-ctp-surface0">
          <div className="flex items-center gap-3">
            {/* Platform Mode Selector */}
            <div className="flex items-center gap-1 bg-ctp-base rounded-lg p-1">
              {(Object.keys(PLATFORM_CONFIGS) as PlatformMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setPlatformMode(mode)}
                  className={`p-1.5 rounded transition-all ${
                    platformMode === mode
                      ? 'bg-ctp-mauve text-ctp-base'
                      : 'text-ctp-subtext0 hover:text-ctp-text hover:bg-ctp-surface0'
                  }`}
                  title={`${PLATFORM_CONFIGS[mode].name}: ${PLATFORM_CONFIGS[mode].description}`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d={platformIcons[mode]} />
                  </svg>
                </button>
              ))}
            </div>

            {/* Save Status */}
            <div className="flex items-center gap-1.5">
              {isModified ? (
                <span className="text-xs text-ctp-yellow flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-ctp-yellow" />
                  {t.unsaved}
                </span>
              ) : lastSavedAt ? (
                <span className="text-xs text-ctp-subtext0 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-ctp-green" />
                  {t.saved}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Character/Word Counter */}
            <div className="flex items-center gap-3 text-xs">
              <span className="text-ctp-subtext0">{wordCount} {t.words}</span>
              <span className={`${isOverLimit ? 'text-ctp-red' : 'text-ctp-subtext0'}`}>
                {charCount}{config.charLimit ? `/${config.charLimit}` : ''} {t.chars}
              </span>
              {platformMode === 'twitter' && charCount > 280 && (
                <span className="text-ctp-mauve">{threadCount} {t.tweets}</span>
              )}
            </div>

            {/* Char Limit Progress Bar (for limited platforms) */}
            {config.charLimit && (
              <div className="w-20 h-1.5 bg-ctp-surface0 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    isOverLimit ? 'bg-ctp-red' : limitPercent > 80 ? 'bg-ctp-yellow' : 'bg-ctp-mauve'
                  }`}
                  style={{ width: `${limitPercent}%` }}
                />
              </div>
            )}

            {/* Twitter Thread Buttons */}
            {platformMode === 'twitter' && (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleAutoThread}
                  disabled={charCount <= 280}
                  className="px-2 py-1 text-xs rounded hover:bg-ctp-mauve/20 text-ctp-mauve hover:text-ctp-mauve transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Авто-разбивка на твиты"
                >
                  Auto
                </button>
                <button
                  onClick={handleNewThread}
                  className="px-2 py-1 text-xs rounded hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text transition-colors"
                  title={t.newThread}
                >
                  + {t.newThread}
                </button>
              </div>
            )}

            {/* Copy All Button */}
            <button
              onClick={handleCopyAll}
              disabled={!content}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                copyFeedback
                  ? 'bg-ctp-green text-ctp-base'
                  : 'hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text disabled:opacity-50'
              }`}
              title={t.copyAll}
            >
              {copyFeedback ? t.copied : t.copyAll}
            </button>

            {/* Settings Button */}
            <button
              onClick={openSettings}
              className="p-1.5 rounded hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text transition-colors"
              title={t.settings}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </header>

        {/* Platform Mode Info Bar */}
        <div className="h-8 flex items-center justify-between px-4 bg-ctp-mantle border-b border-ctp-surface0 text-xs text-ctp-subtext0">
          <span>
            {t.mode}: <span className="text-ctp-text">{config.name}</span>
            {!config.allowHeadings && ` (${t.noHeadings})`}
            {!config.allowFullMarkdown && ` (${t.basicFormatting})`}
          </span>
          {config.autoThread && charCount > 280 && (
            <span className="text-ctp-mauve">
              {t.autoThread}: {threadCount} {t.parts}
            </span>
          )}
        </div>

        {/* Editor Area */}
        <div className="flex-1 overflow-hidden">
          <Editor />
        </div>
      </main>

      {/* Right Panel - Draft Manager */}
      <aside
        className="flex-shrink-0 bg-ctp-mantle border-l border-ctp-surface0"
        style={{ width: panels.rightPanelWidth }}
      >
        <DraftManager />
      </aside>
    </div>
  )
}
