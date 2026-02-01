import { useEffect, useRef, useCallback, useState } from 'react'
import { EditorState, Compartment, RangeSetBuilder } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection, Decoration, DecorationSet, ViewPlugin, ViewUpdate, WidgetType } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { syntaxHighlighting, defaultHighlightStyle, HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { useEditorStore } from '@renderer/services/store'
import { useSettingsStore, useTranslation } from '@renderer/services/settingsStore'
import { FormattingToolbar } from './FormattingToolbar'

// Custom highlight style without underlines
const customHighlightStyle = HighlightStyle.define([
  { tag: tags.heading1, fontSize: '1.75em', fontWeight: 'bold', color: 'var(--ctp-mauve)' },
  { tag: tags.heading2, fontSize: '1.5em', fontWeight: 'bold', color: 'var(--ctp-blue)' },
  { tag: tags.heading3, fontSize: '1.25em', fontWeight: 'bold', color: 'var(--ctp-lavender)' },
  { tag: tags.heading4, fontSize: '1.1em', fontWeight: 'bold', color: 'var(--ctp-teal)' },
  { tag: tags.strong, fontWeight: 'bold', color: 'var(--ctp-peach)' },
  { tag: tags.emphasis, fontStyle: 'italic', color: 'var(--ctp-pink)' },
  { tag: tags.strikethrough, textDecoration: 'line-through', color: 'var(--ctp-overlay1)' },
  { tag: tags.link, color: 'var(--ctp-sapphire)' },
  { tag: tags.url, color: 'var(--ctp-blue)' },
  { tag: tags.quote, fontStyle: 'italic', color: 'var(--ctp-subtext0)' },
  { tag: tags.monospace, backgroundColor: 'var(--ctp-surface0)', color: 'var(--ctp-green)' },
  { tag: tags.processingInstruction, color: 'var(--ctp-overlay0)' }, // markdown markers
])

// Theme-aware editor theme using CSS variables
const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '16px',
    backgroundColor: 'var(--ctp-base)',
  },
  '.cm-content': {
    fontFamily: '"JetBrains Mono", "Fira Code", monospace',
    padding: '2rem',
    caretColor: 'var(--ctp-mauve)',
    color: 'var(--ctp-text)',
  },
  '.cm-cursor': {
    borderLeftColor: 'var(--ctp-mauve)',
    borderLeftWidth: '2px',
  },
  '.cm-activeLine': {
    backgroundColor: 'var(--ctp-surface0)',
  },
  '.cm-selectionBackground': {
    backgroundColor: 'var(--ctp-surface1) !important',
  },
  '&.cm-focused .cm-selectionBackground': {
    backgroundColor: 'var(--ctp-surface2) !important',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--ctp-mantle)',
    color: 'var(--ctp-overlay0)',
    border: 'none',
    paddingRight: '8px',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--ctp-surface0)',
    color: 'var(--ctp-subtext0)',
  },
  '.cm-scroller': {
    overflow: 'auto',
  },
  '.cm-line': {
    color: 'var(--ctp-text)',
  },
  // Hidden markdown markers class
  '.cm-hidden-marker': {
    fontSize: '0 !important',
    width: '0 !important',
    display: 'inline-block',
    overflow: 'hidden',
  },
  '.cm-faded-marker': {
    opacity: '0.3',
    color: 'var(--ctp-overlay0)',
  },
})

// Decoration for hiding/fading markdown markers
const hiddenMarkerDecoration = Decoration.mark({ class: 'cm-hidden-marker' })
const fadedMarkerDecoration = Decoration.mark({ class: 'cm-faded-marker' })

// Patterns for markdown markers to hide in clean view
const markdownPatterns = [
  // Headers: # ## ### etc at start of line
  { regex: /^(#{1,6})\s/, getRange: (match: RegExpExecArray, pos: number) => ({ from: pos, to: pos + match[1].length }) },
  // Bold: **text** or __text__
  { regex: /\*\*([^*]+)\*\*/, getRange: (match: RegExpExecArray, pos: number) => [
    { from: pos, to: pos + 2 },
    { from: pos + match[0].length - 2, to: pos + match[0].length }
  ]},
  { regex: /__([^_]+)__/, getRange: (match: RegExpExecArray, pos: number) => [
    { from: pos, to: pos + 2 },
    { from: pos + match[0].length - 2, to: pos + match[0].length }
  ]},
  // Italic: *text* or _text_
  { regex: /(?<!\*)\*([^*]+)\*(?!\*)/, getRange: (match: RegExpExecArray, pos: number) => [
    { from: pos, to: pos + 1 },
    { from: pos + match[0].length - 1, to: pos + match[0].length }
  ]},
  { regex: /(?<!_)_([^_]+)_(?!_)/, getRange: (match: RegExpExecArray, pos: number) => [
    { from: pos, to: pos + 1 },
    { from: pos + match[0].length - 1, to: pos + match[0].length }
  ]},
  // Strikethrough: ~~text~~
  { regex: /~~([^~]+)~~/, getRange: (match: RegExpExecArray, pos: number) => [
    { from: pos, to: pos + 2 },
    { from: pos + match[0].length - 2, to: pos + match[0].length }
  ]},
  // Code: `text`
  { regex: /`([^`]+)`/, getRange: (match: RegExpExecArray, pos: number) => [
    { from: pos, to: pos + 1 },
    { from: pos + match[0].length - 1, to: pos + match[0].length }
  ]},
]

// Plugin to hide markdown markers in clean view
function createCleanViewPlugin(enabled: boolean) {
  return ViewPlugin.fromClass(class {
    decorations: DecorationSet

    constructor(view: EditorView) {
      this.decorations = enabled ? this.buildDecorations(view) : Decoration.none
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = enabled ? this.buildDecorations(update.view) : Decoration.none
      }
    }

    buildDecorations(view: EditorView): DecorationSet {
      const builder = new RangeSetBuilder<Decoration>()
      const ranges: { from: number, to: number }[] = []

      for (const { from, to } of view.visibleRanges) {
        const text = view.state.doc.sliceString(from, to)
        const lines = text.split('\n')
        let lineStart = from

        for (const line of lines) {
          // Check header at start of line
          const headerMatch = /^(#{1,6})\s/.exec(line)
          if (headerMatch) {
            ranges.push({ from: lineStart, to: lineStart + headerMatch[1].length + 1 })
          }

          // Check inline formatting
          const inlinePatterns = [
            /\*\*([^*]+)\*\*/g, // bold **
            /__([^_]+)__/g, // bold __
            /(?<!\*)\*([^*]+)\*(?!\*)/g, // italic *
            /(?<!_)_([^_]+)_(?!_)/g, // italic _
            /~~([^~]+)~~/g, // strikethrough
            /`([^`]+)`/g, // code
          ]

          for (const pattern of inlinePatterns) {
            let match
            while ((match = pattern.exec(line)) !== null) {
              const matchStart = lineStart + match.index
              const markerLen = match[0].startsWith('**') || match[0].startsWith('__') || match[0].startsWith('~~') ? 2 : 1
              ranges.push({ from: matchStart, to: matchStart + markerLen })
              ranges.push({ from: matchStart + match[0].length - markerLen, to: matchStart + match[0].length })
            }
          }

          lineStart += line.length + 1 // +1 for newline
        }
      }

      // Sort ranges and add decorations
      ranges.sort((a, b) => a.from - b.from)
      for (const range of ranges) {
        if (range.from < range.to) {
          builder.add(range.from, range.to, hiddenMarkerDecoration)
        }
      }

      return builder.finish()
    }
  }, {
    decorations: v => v.decorations
  })
}

// Em-dash replacement: -- becomes —
const emDashHandler = EditorView.inputHandler.of((view, from, to, text) => {
  if (text === '-' && from > 0) {
    const before = view.state.doc.sliceString(from - 1, from)
    if (before === '-') {
      view.dispatch({
        changes: { from: from - 1, to, insert: '—' },
        selection: { anchor: from }
      })
      return true
    }
  }
  return false
})

export function Editor() {
  const editorRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const isInternalUpdate = useRef(false)

  const { content, updateContent } = useEditorStore()
  const { theme } = useSettingsStore()
  const t = useTranslation()
  const [cleanViewEnabled, setCleanViewEnabled] = useState(false)

  // No default content - start with empty editor
  const defaultContent = ''

  // Handle formatting from toolbar
  const handleFormat = useCallback((prefix: string, suffix: string) => {
    const view = viewRef.current
    if (!view) return

    const { from, to } = view.state.selection.main
    const selectedText = view.state.sliceDoc(from, to)

    // Insert formatting around selection or at cursor
    view.dispatch({
      changes: {
        from,
        to,
        insert: prefix + selectedText + suffix,
      },
      selection: {
        anchor: from + prefix.length,
        head: from + prefix.length + selectedText.length,
      },
    })
    view.focus()
  }, [])

  const handleUpdate = useCallback((newContent: string) => {
    isInternalUpdate.current = true
    updateContent(newContent)
    isInternalUpdate.current = false
  }, [updateContent])

  // Initialize editor - reinitialize when theme or cleanViewEnabled changes
  useEffect(() => {
    if (!editorRef.current) return

    // Destroy existing view if any
    if (viewRef.current) {
      viewRef.current.destroy()
      viewRef.current = null
    }

    const initialDoc = content || defaultContent

    const startState = EditorState.create({
      doc: initialDoc,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        markdown(),
        syntaxHighlighting(customHighlightStyle, { fallback: true }),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        editorTheme,
        createCleanViewPlugin(cleanViewEnabled),
        emDashHandler,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            handleUpdate(update.state.doc.toString())
          }
        }),
      ],
    })

    const view = new EditorView({
      state: startState,
      parent: editorRef.current,
    })

    viewRef.current = view

    // Initialize content in store if empty
    if (!content) {
      handleUpdate(initialDoc)
    }

    return () => {
      view.destroy()
    }
  }, [theme, cleanViewEnabled]) // Reinitialize when theme or clean view changes

  // Sync external content changes to editor
  useEffect(() => {
    const view = viewRef.current
    if (!view || isInternalUpdate.current) return

    const currentDoc = view.state.doc.toString()
    if (content !== currentDoc && content) {
      view.dispatch({
        changes: {
          from: 0,
          to: currentDoc.length,
          insert: content,
        },
      })
    }
  }, [content])

  const toggleCleanView = useCallback(() => {
    setCleanViewEnabled(prev => !prev)
  }, [])

  return (
    <div className="h-full w-full overflow-hidden flex flex-col">
      <div className="flex items-center justify-between bg-ctp-mantle border-b border-ctp-surface0">
        <FormattingToolbar onFormat={handleFormat} />
        {/* Clean View Toggle */}
        <div className="flex items-center gap-2 px-4 py-2">
          <button
            onClick={toggleCleanView}
            className={`px-3 py-1 text-xs rounded-lg transition-colors ${
              cleanViewEnabled
                ? 'bg-ctp-mauve text-ctp-base'
                : 'bg-ctp-surface0 text-ctp-subtext0 hover:bg-ctp-surface1 hover:text-ctp-text'
            }`}
            title={cleanViewEnabled ? t.markdownView : t.cleanView}
          >
            {cleanViewEnabled ? t.cleanView : t.markdownView}
          </button>
        </div>
      </div>
      <div ref={editorRef} className="flex-1 overflow-hidden" />
    </div>
  )
}
