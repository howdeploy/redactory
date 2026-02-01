// Document types
export interface Document {
  id: string
  title: string
  content: string
  filePath?: string
  createdAt: Date
  updatedAt: Date
  wordCount: number
}

// Draft/Version management
export interface Draft {
  id: string
  documentId: string
  name: string
  content: string
  createdAt: Date
  isActive: boolean
}

export interface DraftComparison {
  draftA: Draft
  draftB: Draft
  differences: Difference[]
}

export interface Difference {
  type: 'added' | 'removed' | 'modified'
  lineStart: number
  lineEnd: number
  oldText?: string
  newText?: string
}

// AI Integration
export interface AIContext {
  selectedText?: string
  cursorPosition: number
  surroundingText: string
  documentTitle: string
}

export interface AIRequest {
  type: 'rewrite' | 'expand' | 'summarize' | 'continue' | 'custom'
  context: AIContext
  prompt?: string
}

export interface AIResponse {
  id: string
  originalText: string
  generatedText: string
  timestamp: Date
  applied: boolean
}

// Editor state
export interface EditorState {
  document: Document | null
  drafts: Draft[]
  activeDraftId: string | null
  isModified: boolean
  cursorPosition: { line: number; column: number }
  selection: { from: number; to: number } | null
}

// Platform modes
export type PlatformMode = 'telegram' | 'twitter' | 'teletype'

export interface PlatformConfig {
  name: string
  description: string
  charLimit: number | null
  allowHeadings: boolean
  allowFullMarkdown: boolean
  autoThread: boolean
}

export const PLATFORM_CONFIGS: Record<PlatformMode, PlatformConfig> = {
  telegram: {
    name: 'Telegram',
    description: 'Bold/Italic only, no headings',
    charLimit: 4096,
    allowHeadings: false,
    allowFullMarkdown: false,
    autoThread: false,
  },
  twitter: {
    name: 'Twitter/X',
    description: '280 chars, auto-thread',
    charLimit: 280,
    allowHeadings: false,
    allowFullMarkdown: false,
    autoThread: true,
  },
  teletype: {
    name: 'Teletype',
    description: 'Full Markdown support',
    charLimit: null,
    allowHeadings: true,
    allowFullMarkdown: true,
    autoThread: false,
  },
}

// UI State
export interface PanelState {
  leftPanelVisible: boolean
  rightPanelVisible: boolean
  leftPanelWidth: number
  rightPanelWidth: number
}

// File system
export interface FileTreeItem {
  name: string
  path: string
  isDirectory: boolean
  children?: FileTreeItem[]
  isExpanded?: boolean
}
