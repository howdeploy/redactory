import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Document, Draft, PanelState, PlatformMode } from '@shared/types'

const STORAGE_KEY = 'redactory-store'
const AUTO_SAVE_INTERVAL = 30000 // 30 seconds

interface EditorStore {
  // Document state
  document: Document | null
  content: string
  drafts: Draft[]
  activeDraftId: string | null
  isModified: boolean
  lastSavedAt: Date | null

  // Platform mode
  platformMode: PlatformMode

  // Stats
  charCount: number
  wordCount: number
  threadCount: number

  // UI state
  panels: PanelState

  // Document actions
  setDocument: (doc: Document | null) => void
  updateContent: (content: string) => void
  setModified: (modified: boolean) => void

  // Platform actions
  setPlatformMode: (mode: PlatformMode) => void

  // Draft actions
  addDraft: (draft: Draft) => void
  setActiveDraft: (draftId: string) => void
  updateDraft: (draftId: string, content: string) => void
  deleteDraft: (draftId: string) => void
  loadDraftContent: (draftId: string) => void
  saveDraft: () => void

  // Panel actions
  toggleLeftPanel: () => void
  toggleRightPanel: () => void
  setLeftPanelWidth: (width: number) => void
  setRightPanelWidth: (width: number) => void

  // Persistence
  saveToStorage: () => void
  loadFromStorage: () => void
}

// Calculate stats from content
function calculateStats(content: string, platformMode: PlatformMode) {
  const charCount = content.length
  const wordCount = content.split(/\s+/).filter(Boolean).length

  // Calculate thread count for Twitter mode
  let threadCount = 1
  if (platformMode === 'twitter' && charCount > 280) {
    threadCount = Math.ceil(charCount / 270) // 270 to account for numbering
  }

  return { charCount, wordCount, threadCount }
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      // Initial state
      document: null,
      content: '',
      drafts: [],
      activeDraftId: null,
      isModified: false,
      lastSavedAt: null,
      platformMode: 'teletype',
      charCount: 0,
      wordCount: 0,
      threadCount: 1,
      panels: {
        leftPanelVisible: true,
        rightPanelVisible: true,
        leftPanelWidth: 280,
        rightPanelWidth: 320,
      },

      // Document actions
      setDocument: (doc) => set({ document: doc, isModified: false }),

      updateContent: (content) => {
        const { platformMode, document } = get()
        const stats = calculateStats(content, platformMode)

        set({
          content,
          ...stats,
          isModified: true,
          document: document ? {
            ...document,
            content,
            wordCount: stats.wordCount,
            updatedAt: new Date(),
          } : null,
        })
      },

      setModified: (modified) => set({ isModified: modified }),

      // Platform actions
      setPlatformMode: (mode) => {
        const { content } = get()
        const stats = calculateStats(content, mode)
        set({ platformMode: mode, ...stats })
      },

      // Draft actions
      addDraft: (draft) => {
        const { platformMode } = get()
        const stats = calculateStats(draft.content, platformMode)
        set((state) => ({
          drafts: [...state.drafts, draft],
          activeDraftId: draft.id,
          content: draft.content,
          isModified: false,
          ...stats,
        }))
      },

      setActiveDraft: (draftId) => {
        const { activeDraftId, isModified } = get()
        // Save current draft before switching if modified
        if (activeDraftId && isModified) {
          get().saveDraft()
        }
        set({ activeDraftId: draftId })
        get().loadDraftContent(draftId)
      },

      updateDraft: (draftId, content) => {
        set((state) => ({
          drafts: state.drafts.map((d) =>
            d.id === draftId ? { ...d, content } : d
          ),
        }))
      },

      deleteDraft: (draftId) => {
        set((state) => ({
          drafts: state.drafts.filter((d) => d.id !== draftId),
          activeDraftId:
            state.activeDraftId === draftId ? null : state.activeDraftId,
        }))
      },

      loadDraftContent: (draftId) => {
        const { drafts, platformMode } = get()
        const draft = drafts.find(d => d.id === draftId)
        if (draft) {
          const stats = calculateStats(draft.content, platformMode)
          set({
            content: draft.content,
            ...stats,
            isModified: false,
          })
        }
      },

      saveDraft: () => {
        const { activeDraftId, content, drafts } = get()
        if (activeDraftId) {
          set({
            drafts: drafts.map(d =>
              d.id === activeDraftId ? { ...d, content } : d
            ),
            isModified: false,
            lastSavedAt: new Date(),
          })
        }
      },

      // Panel actions
      toggleLeftPanel: () =>
        set((state) => ({
          panels: {
            ...state.panels,
            leftPanelVisible: !state.panels.leftPanelVisible,
          },
        })),

      toggleRightPanel: () =>
        set((state) => ({
          panels: {
            ...state.panels,
            rightPanelVisible: !state.panels.rightPanelVisible,
          },
        })),

      setLeftPanelWidth: (width) =>
        set((state) => ({
          panels: { ...state.panels, leftPanelWidth: width },
        })),

      setRightPanelWidth: (width) =>
        set((state) => ({
          panels: { ...state.panels, rightPanelWidth: width },
        })),

      // Persistence - now handled by zustand persist middleware
      saveToStorage: () => {
        // Zustand persist handles this automatically
      },

      loadFromStorage: () => {
        // Zustand persist handles this automatically
        // Just recalculate stats on load
        const { content, platformMode } = get()
        if (content) {
          const stats = calculateStats(content, platformMode)
          set(stats)
        }
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        drafts: state.drafts,
        platformMode: state.platformMode,
        panels: state.panels,
        content: state.content,
        activeDraftId: state.activeDraftId,
      }),
      // Handle date serialization for drafts
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name)
          if (!str) return null
          const data = JSON.parse(str)
          // Convert date strings back to Date objects
          if (data.state?.drafts) {
            data.state.drafts = data.state.drafts.map((d: Draft) => ({
              ...d,
              createdAt: new Date(d.createdAt),
            }))
          }
          return data
        },
        setItem: (name, value) => {
          localStorage.setItem(name, JSON.stringify(value))
        },
        removeItem: (name) => {
          localStorage.removeItem(name)
        },
      },
    }
  )
)

// Auto-save setup
let autoSaveTimer: ReturnType<typeof setInterval> | null = null

export function startAutoSave() {
  if (autoSaveTimer) return

  autoSaveTimer = setInterval(() => {
    const state = useEditorStore.getState()
    if (state.isModified) {
      state.saveToStorage()
      useEditorStore.setState({ isModified: false, lastSavedAt: new Date() })
    }
  }, AUTO_SAVE_INTERVAL)
}

export function stopAutoSave() {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer)
    autoSaveTimer = null
  }
}
