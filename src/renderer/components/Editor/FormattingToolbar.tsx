import { useEffect } from 'react'
import { useEditorStore } from '@renderer/services/store'
import { useTranslation } from '@renderer/services/settingsStore'
import type { PlatformMode } from '@shared/types'

interface FormattingButton {
  id: string
  label: string
  titleKey: keyof ReturnType<typeof useTranslation>
  markdown: { prefix: string; suffix: string }
  shortcut?: string // e.g., 'Ctrl+B'
}

// Telegram: bold, italic, strikethrough, code, spoiler
// Note: Telegram uses __text__ for italic (not _text_)
const telegramButtons: FormattingButton[] = [
  {
    id: 'bold',
    label: 'B',
    titleKey: 'formatBold',
    markdown: { prefix: '**', suffix: '**' },
    shortcut: 'Ctrl+B',
  },
  {
    id: 'italic',
    label: 'I',
    titleKey: 'formatItalic',
    markdown: { prefix: '__', suffix: '__' }, // Telegram uses __ for italic
    shortcut: 'Ctrl+I',
  },
  {
    id: 'strikethrough',
    label: 'S',
    titleKey: 'formatStrikethrough',
    markdown: { prefix: '~~', suffix: '~~' },
    shortcut: 'Ctrl+Shift+S',
  },
  {
    id: 'code',
    label: '</>',
    titleKey: 'formatCode',
    markdown: { prefix: '`', suffix: '`' },
    shortcut: 'Ctrl+E',
  },
  {
    id: 'spoiler',
    label: '||',
    titleKey: 'formatSpoiler',
    markdown: { prefix: '||', suffix: '||' },
  },
]

// Teletype: full Markdown support
const teletypeButtons: FormattingButton[] = [
  {
    id: 'h1',
    label: 'H1',
    titleKey: 'formatH1',
    markdown: { prefix: '# ', suffix: '' },
    shortcut: 'Ctrl+1',
  },
  {
    id: 'h2',
    label: 'H2',
    titleKey: 'formatH2',
    markdown: { prefix: '## ', suffix: '' },
    shortcut: 'Ctrl+2',
  },
  {
    id: 'h3',
    label: 'H3',
    titleKey: 'formatH3',
    markdown: { prefix: '### ', suffix: '' },
    shortcut: 'Ctrl+3',
  },
  {
    id: 'bold',
    label: 'B',
    titleKey: 'formatBold',
    markdown: { prefix: '**', suffix: '**' },
    shortcut: 'Ctrl+B',
  },
  {
    id: 'italic',
    label: 'I',
    titleKey: 'formatItalic',
    markdown: { prefix: '_', suffix: '_' },
    shortcut: 'Ctrl+I',
  },
  {
    id: 'code',
    label: '</>',
    titleKey: 'formatCode',
    markdown: { prefix: '`', suffix: '`' },
    shortcut: 'Ctrl+E',
  },
  {
    id: 'codeblock',
    label: '```',
    titleKey: 'formatCodeBlock',
    markdown: { prefix: '```\n', suffix: '\n```' },
    shortcut: 'Ctrl+Shift+E',
  },
  {
    id: 'quote',
    label: '>',
    titleKey: 'formatQuote',
    markdown: { prefix: '> ', suffix: '' },
    shortcut: 'Ctrl+Q',
  },
  {
    id: 'ul',
    label: '• ',
    titleKey: 'formatBulletList',
    markdown: { prefix: '- ', suffix: '' },
    shortcut: 'Ctrl+U',
  },
  {
    id: 'ol',
    label: '1.',
    titleKey: 'formatNumberedList',
    markdown: { prefix: '1. ', suffix: '' },
    shortcut: 'Ctrl+O',
  },
  {
    id: 'link',
    label: '🔗',
    titleKey: 'formatLink',
    markdown: { prefix: '[', suffix: '](url)' },
    shortcut: 'Ctrl+K',
  },
]

const buttonsByPlatform: Record<PlatformMode, FormattingButton[]> = {
  telegram: telegramButtons,
  twitter: [], // Twitter has no formatting
  teletype: teletypeButtons,
}

interface FormattingToolbarProps {
  onFormat: (prefix: string, suffix: string) => void
}

export function FormattingToolbar({ onFormat }: FormattingToolbarProps) {
  const { platformMode } = useEditorStore()
  const t = useTranslation()
  const buttons = buttonsByPlatform[platformMode]

  // Map shortcut key to physical key code (works with any keyboard layout)
  const keyToCode: Record<string, string> = {
    'b': 'KeyB',
    'i': 'KeyI',
    's': 'KeyS',
    'e': 'KeyE',
    'q': 'KeyQ',
    'u': 'KeyU',
    'o': 'KeyO',
    'k': 'KeyK',
    '1': 'Digit1',
    '2': 'Digit2',
    '3': 'Digit3',
  }

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if Ctrl/Cmd is pressed
      if (!e.ctrlKey && !e.metaKey) return

      const currentButtons = buttonsByPlatform[platformMode]

      for (const button of currentButtons) {
        if (!button.shortcut) continue

        const parts = button.shortcut.toLowerCase().split('+')
        const key = parts[parts.length - 1]
        const needsShift = parts.includes('shift')
        const expectedCode = keyToCode[key]

        if (
          expectedCode &&
          e.code === expectedCode &&
          e.shiftKey === needsShift
        ) {
          e.preventDefault()
          onFormat(button.markdown.prefix, button.markdown.suffix)
          return
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [platformMode, onFormat])

  if (platformMode === 'twitter') {
    return (
      <div className="flex items-center gap-1 px-4 py-2">
        <span className="text-xs text-ctp-subtext0">
          {t.twitterNoFormatting}
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1 px-4 py-2">
      {buttons.map((button, index) => {
        const title = t[button.titleKey] + (button.shortcut ? ` (${button.shortcut})` : '')

        return (
          <span key={button.id} className="contents">
            {/* Separator between heading and text formatting buttons */}
            {platformMode === 'teletype' && index === 3 && (
              <span className="w-px h-5 bg-ctp-surface1 mx-1" />
            )}
            {/* Separator before list buttons */}
            {platformMode === 'teletype' && index === 8 && (
              <span className="w-px h-5 bg-ctp-surface1 mx-1" />
            )}
            <button
              onClick={() => onFormat(button.markdown.prefix, button.markdown.suffix)}
              className="px-2 py-1 text-xs font-medium rounded hover:bg-ctp-surface0 text-ctp-subtext0 hover:text-ctp-text transition-colors"
              title={title}
            >
              {button.label}
            </button>
          </span>
        )
      })}
    </div>
  )
}
