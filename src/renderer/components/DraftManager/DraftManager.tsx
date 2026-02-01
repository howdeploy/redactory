import { useState } from 'react'
import { useEditorStore } from '@renderer/services/store'
import { useSettingsStore, useTranslation } from '@renderer/services/settingsStore'

function formatDate(date: Date, language: string, unknownDateText: string): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return unknownDateText
  }
  return date.toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getPreview(content: string, emptyText: string, maxLength = 60): string {
  if (!content) return emptyText
  const cleaned = content.replace(/[#*_`\[\]]/g, '').trim()
  const firstLine = cleaned.split('\n')[0]
  if (firstLine.length > maxLength) {
    return firstLine.substring(0, maxLength) + '...'
  }
  return firstLine || emptyText
}

export function DraftManager() {
  const {
    drafts,
    activeDraftId,
    content,
    setActiveDraft,
    addDraft,
    deleteDraft,
    saveDraft,
    isModified,
  } = useEditorStore()
  const { language } = useSettingsStore()
  const t = useTranslation()
  const [isCreating, setIsCreating] = useState(false)
  const [newDraftName, setNewDraftName] = useState('')

  const handleCreateDraft = () => {
    if (newDraftName.trim()) {
      const newDraft = {
        id: crypto.randomUUID(),
        documentId: 'main',
        name: newDraftName.trim(),
        content: content || '', // Save current content to new draft
        createdAt: new Date(),
        isActive: false,
      }
      addDraft(newDraft) // addDraft now also sets this as active draft
      setNewDraftName('')
      setIsCreating(false)
    }
  }

  const handleSaveDraft = () => {
    if (activeDraftId) {
      saveDraft()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-ctp-surface0">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-ctp-text">{t.drafts}</h2>
          <div className="flex items-center gap-1">
            {activeDraftId && isModified && (
              <button
                onClick={handleSaveDraft}
                className="p-1 rounded hover:bg-ctp-surface0 text-ctp-yellow hover:text-ctp-yellow/80 transition-colors"
                title={t.saveDraft}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
              </button>
            )}
            <button
              onClick={() => setIsCreating(true)}
              className="p-1 rounded hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text transition-colors"
              title={t.newDraft}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
        </div>

        {/* New draft input */}
        {isCreating && (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={newDraftName}
              onChange={(e) => setNewDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateDraft()
                if (e.key === 'Escape') {
                  setIsCreating(false)
                  setNewDraftName('')
                }
              }}
              placeholder={t.draftName}
              className="flex-1 px-2 py-1 text-sm bg-ctp-surface0 rounded border border-ctp-surface1 text-ctp-text placeholder-ctp-subtext0 focus:outline-none focus:border-ctp-mauve"
              autoFocus
            />
            <button
              onClick={handleCreateDraft}
              className="px-2 py-1 text-xs bg-ctp-mauve text-ctp-base rounded hover:bg-ctp-mauve/90 transition-colors"
            >
              {t.add}
            </button>
          </div>
        )}
      </div>

      {/* Draft list */}
      <div className="flex-1 overflow-y-auto p-2">
        {drafts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-ctp-subtext0">
            <svg className="w-8 h-8 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-xs">{t.noDrafts}</p>
            <p className="text-xs mt-1">{t.createDraft}</p>
          </div>
        ) : (
          <ul className="space-y-1">
            {drafts.map((draft) => (
              <li key={draft.id} className="group">
                <button
                  onClick={() => setActiveDraft(draft.id)}
                  className={`w-full px-3 py-2 rounded text-left transition-colors ${
                    activeDraftId === draft.id
                      ? 'bg-ctp-mauve/20 text-ctp-text'
                      : 'hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm truncate font-medium">{draft.name}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (confirm(`${t.confirmDelete} "${draft.name}"?`)) {
                          deleteDraft(draft.id)
                        }
                      }}
                      className="p-1 rounded hover:bg-ctp-red/20 text-ctp-subtext0 hover:text-ctp-red opacity-0 group-hover:opacity-100 transition-all"
                      title={t.deleteDraft}
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-xs text-ctp-subtext0 truncate mt-0.5">
                    {getPreview(draft.content, t.emptyDraft)}
                  </p>
                  <span className="text-xs text-ctp-overlay0">
                    {formatDate(draft.createdAt, language, t.unknownDate)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-ctp-surface0">
        <button
          onClick={handleSaveDraft}
          disabled={!activeDraftId || !isModified}
          className="w-full py-2 px-3 text-sm rounded bg-ctp-mauve text-ctp-base hover:bg-ctp-mauve/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isModified ? t.saveChanges : t.saved}
        </button>
      </div>
    </div>
  )
}
