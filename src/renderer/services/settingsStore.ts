import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'en' | 'ru'

export type CatppuccinTheme = 'latte' | 'frappe' | 'macchiato' | 'mocha'

export type AIPanelMode = 'api' | 'webview'

export type WebViewProvider = 'perplexity' | 'claude'

export interface WebViewProviderConfig {
  enabled: boolean
  url: string
}

export interface WebViewConfig {
  perplexity: WebViewProviderConfig
  claude: WebViewProviderConfig
}

export interface OpenRouterModel {
  id: string
  name: string
  description?: string
  contextLength?: number
  pricing?: {
    prompt: number
    completion: number
  }
}

export interface SavedModel {
  id: string
  name: string
  isDefault?: boolean
}

interface SettingsState {
  // UI Settings
  language: Language
  theme: CatppuccinTheme

  // API Settings
  openRouterApiKey: string
  savedModels: SavedModel[]
  selectedModelId: string | null

  // Custom Prompts
  customPrompts: Array<{
    id: string
    name: string
    prompt: string
  }>

  // AI Panel Mode
  aiPanelMode: AIPanelMode
  activeWebViewProvider: WebViewProvider
  webViewConfig: WebViewConfig

  // Actions
  setLanguage: (language: Language) => void
  setTheme: (theme: CatppuccinTheme) => void
  setOpenRouterApiKey: (key: string) => void
  addSavedModel: (model: SavedModel) => void
  removeSavedModel: (modelId: string) => void
  setSelectedModel: (modelId: string) => void
  setDefaultModel: (modelId: string) => void
  addCustomPrompt: (name: string, prompt: string) => void
  updateCustomPrompt: (id: string, name: string, prompt: string) => void
  removeCustomPrompt: (id: string) => void

  // AI Panel Mode Actions
  setAIPanelMode: (mode: AIPanelMode) => void
  setActiveWebViewProvider: (provider: WebViewProvider) => void
  setWebViewProviderEnabled: (provider: WebViewProvider, enabled: boolean) => void
}

const STORAGE_KEY = 'redactory-settings'

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      // Initial state
      language: 'ru',
      theme: 'mocha',
      openRouterApiKey: '',
      savedModels: [],
      selectedModelId: null,
      customPrompts: [
        {
          id: 'default-improve',
          name: 'Улучшить текст',
          prompt: 'Улучши этот текст, сделай его более читаемым и выразительным, сохраняя смысл:',
        },
        {
          id: 'default-shorten',
          name: 'Сократить',
          prompt: 'Сократи этот текст, сохранив главную мысль:',
        },
        {
          id: 'default-formal',
          name: 'Формальный стиль',
          prompt: 'Перепиши этот текст в формальном/деловом стиле:',
        },
      ],

      // AI Panel Mode defaults
      aiPanelMode: 'api',
      activeWebViewProvider: 'perplexity',
      webViewConfig: {
        perplexity: { enabled: true, url: 'https://www.perplexity.ai' },
        claude: { enabled: true, url: 'https://claude.ai' },
      },

      // Actions
      setLanguage: (language) => set({ language }),

      setTheme: (theme) => set({ theme }),

      setOpenRouterApiKey: (key) => set({ openRouterApiKey: key }),

      addSavedModel: (model) => {
        const { savedModels } = get()
        if (!savedModels.find(m => m.id === model.id)) {
          set({ savedModels: [...savedModels, model] })
        }
      },

      removeSavedModel: (modelId) => {
        const { savedModels, selectedModelId } = get()
        set({
          savedModels: savedModels.filter(m => m.id !== modelId),
          selectedModelId: selectedModelId === modelId ? null : selectedModelId,
        })
      },

      setSelectedModel: (modelId) => set({ selectedModelId: modelId }),

      setDefaultModel: (modelId) => {
        const { savedModels } = get()
        set({
          savedModels: savedModels.map(m => ({
            ...m,
            isDefault: m.id === modelId,
          })),
          selectedModelId: modelId,
        })
      },

      addCustomPrompt: (name, prompt) => {
        const { customPrompts } = get()
        set({
          customPrompts: [
            ...customPrompts,
            { id: crypto.randomUUID(), name, prompt },
          ],
        })
      },

      updateCustomPrompt: (id, name, prompt) => {
        const { customPrompts } = get()
        set({
          customPrompts: customPrompts.map(p =>
            p.id === id ? { ...p, name, prompt } : p
          ),
        })
      },

      removeCustomPrompt: (id) => {
        const { customPrompts } = get()
        set({
          customPrompts: customPrompts.filter(p => p.id !== id),
        })
      },

      // AI Panel Mode Actions
      setAIPanelMode: (mode) => set({ aiPanelMode: mode }),

      setActiveWebViewProvider: (provider) => set({ activeWebViewProvider: provider }),

      setWebViewProviderEnabled: (provider, enabled) => {
        const { webViewConfig } = get()
        set({
          webViewConfig: {
            ...webViewConfig,
            [provider]: { ...webViewConfig[provider], enabled },
          },
        })
      },
    }),
    {
      name: STORAGE_KEY,
      // Merge persisted state with defaults to handle new fields
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<SettingsState> | undefined
        return {
          ...currentState,
          ...persisted,
          // Ensure nested objects are properly merged
          webViewConfig: {
            ...currentState.webViewConfig,
            ...(persisted?.webViewConfig || {}),
          },
        }
      },
    }
  )
)

// Translations
export const translations = {
  en: {
    settings: 'Settings',
    general: 'General',
    language: 'Language',
    theme: 'Theme',
    apiKeys: 'API Keys',
    openRouterKey: 'OpenRouter API Key',
    models: 'Models',
    addModel: 'Add Model',
    addedModels: 'Added models',
    removeModel: 'Remove',
    setDefault: 'Set as Default',
    customPrompts: 'Custom Prompts',
    prompts: 'Prompts',
    addPrompt: 'Add Prompt',
    promptName: 'Prompt Name',
    promptText: 'Prompt Text',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    aiAssistant: 'AI Assistant',
    selectText: 'Select text to use AI tools',
    fixErrors: 'Fix Errors',
    usePrompt: 'Use Prompt',
    history: 'History',
    noHistory: 'No AI interactions yet',
    apply: 'Apply',
    copy: 'Copy',
    custom: 'Custom',
    drafts: 'Drafts',
    noDrafts: 'No drafts yet',
    createDraft: 'Create one to save your work',
    newDraft: 'New Draft',
    saveDraft: 'Save Draft',
    saveChanges: 'Save Changes',
    saved: 'Saved',
    unsaved: 'Unsaved',
    compareDrafts: 'Compare Drafts',
    deleteDraft: 'Delete draft',
    draftName: 'Draft name...',
    emptyDraft: 'Empty draft',
    unknownDate: 'Unknown date',
    confirmDelete: 'Delete draft',
    words: 'words',
    chars: 'chars',
    tweets: 'tweets',
    mode: 'Mode',
    noHeadings: 'no headings',
    basicFormatting: 'basic formatting',
    autoThread: 'Auto-thread enabled',
    parts: 'parts',
    generating: 'Generating...',
    enterApiKey: 'Enter your API key',
    fetchModels: 'Fetch Models',
    noModelsYet: 'No models added yet',
    searchModels: 'Search models...',
    noPrompts: 'No prompts. Add them in Settings.',
    askAiAnything: 'Ask AI anything...',
    apiKeyNotSet: 'API key not set. Go to Settings to add your OpenRouter API key.',
    noModelsAdded: 'No models added. Go to Settings to add AI models.',
    select: 'Select',
    default: 'Default',
    lightTheme: 'Light theme',
    mediumDark: 'Medium dark',
    dark: 'Dark',
    darkest: 'Darkest',
    twitterNoFormatting: 'Twitter/X does not support text formatting',
    editorPlaceholder: 'Start writing here...\n\n**Bold text** and *italic text* work in all modes.\n\n# Headings work in Teletype mode only.\n\nSwitch between Telegram, Twitter, and Teletype modes using the buttons in the toolbar.',
    cleanView: 'Clean view',
    markdownView: 'Markdown',
    copyAll: 'Copy all',
    copied: 'Copied!',
    newThread: 'New thread',
    // Formatting tooltips
    formatBold: 'Bold',
    formatItalic: 'Italic',
    formatStrikethrough: 'Strikethrough',
    formatCode: 'Code',
    formatSpoiler: 'Spoiler',
    formatH1: 'Heading 1',
    formatH2: 'Heading 2',
    formatH3: 'Heading 3',
    formatCodeBlock: 'Code Block',
    formatQuote: 'Quote',
    formatBulletList: 'Bullet List',
    formatNumberedList: 'Numbered List',
    formatLink: 'Link',
    // WebView mode
    webviewMode: 'WebView',
    apiMode: 'API',
    webview: 'WebView',
    webviewSettings: 'WebView Settings',
    perplexity: 'Perplexity',
    claude: 'Claude',
    enabled: 'Enabled',
    disabled: 'Disabled',
    clearSession: 'Clear Session',
    sessionCleared: 'Session cleared',
    expand: 'Expand',
    collapse: 'Collapse',
  },
  ru: {
    settings: 'Настройки',
    general: 'Общие',
    language: 'Язык',
    theme: 'Тема',
    apiKeys: 'API ключи',
    openRouterKey: 'OpenRouter API ключ',
    models: 'Модели',
    addModel: 'Добавить модель',
    addedModels: 'Добавленные модели',
    removeModel: 'Удалить',
    setDefault: 'По умолчанию',
    customPrompts: 'Заготовки промптов',
    prompts: 'Промпты',
    addPrompt: 'Добавить промпт',
    promptName: 'Название промпта',
    promptText: 'Текст промпта',
    save: 'Сохранить',
    cancel: 'Отмена',
    delete: 'Удалить',
    edit: 'Редактировать',
    add: 'Добавить',
    aiAssistant: 'AI Ассистент',
    selectText: 'Выделите текст для работы с AI',
    fixErrors: 'Исправить ошибки',
    usePrompt: 'Использовать промпт',
    history: 'История',
    noHistory: 'Пока нет запросов к AI',
    apply: 'Применить',
    copy: 'Копировать',
    custom: 'Произвольный',
    drafts: 'Черновики',
    noDrafts: 'Черновиков пока нет',
    createDraft: 'Создайте черновик для сохранения',
    newDraft: 'Новый черновик',
    saveDraft: 'Сохранить',
    saveChanges: 'Сохранить изменения',
    saved: 'Сохранено',
    unsaved: 'Не сохранено',
    compareDrafts: 'Сравнить черновики',
    deleteDraft: 'Удалить черновик',
    draftName: 'Название черновика...',
    emptyDraft: 'Пустой черновик',
    unknownDate: 'Неизвестная дата',
    confirmDelete: 'Удалить черновик',
    words: 'слов',
    chars: 'символов',
    tweets: 'твитов',
    mode: 'Режим',
    noHeadings: 'без заголовков',
    basicFormatting: 'базовое форматирование',
    autoThread: 'Авто-тред включён',
    parts: 'частей',
    generating: 'Генерация...',
    enterApiKey: 'Введите API ключ',
    fetchModels: 'Загрузить модели',
    noModelsYet: 'Модели не добавлены',
    searchModels: 'Поиск моделей...',
    noPrompts: 'Нет промптов. Добавьте их в Настройках.',
    askAiAnything: 'Задайте вопрос AI...',
    apiKeyNotSet: 'API ключ не задан. Перейдите в Настройки, чтобы добавить ключ OpenRouter.',
    noModelsAdded: 'Модели не добавлены. Перейдите в Настройки, чтобы добавить AI модели.',
    select: 'Выбрать',
    default: 'По умолчанию',
    lightTheme: 'Светлая тема',
    mediumDark: 'Средне-тёмная',
    dark: 'Тёмная',
    darkest: 'Самая тёмная',
    twitterNoFormatting: 'Twitter/X не поддерживает форматирование текста',
    editorPlaceholder: 'Начните писать здесь...\n\n**Жирный текст** и *курсив* работают во всех режимах.\n\n# Заголовки работают только в режиме Teletype.\n\nПереключайте режимы Telegram, Twitter и Teletype кнопками на панели.',
    cleanView: 'Чистый вид',
    markdownView: 'Markdown',
    copyAll: 'Копировать всё',
    copied: 'Скопировано!',
    newThread: 'Новый тред',
    // Formatting tooltips
    formatBold: 'Жирный',
    formatItalic: 'Курсив',
    formatStrikethrough: 'Зачёркнутый',
    formatCode: 'Код',
    formatSpoiler: 'Спойлер',
    formatH1: 'Заголовок 1',
    formatH2: 'Заголовок 2',
    formatH3: 'Заголовок 3',
    formatCodeBlock: 'Блок кода',
    formatQuote: 'Цитата',
    formatBulletList: 'Маркированный список',
    formatNumberedList: 'Нумерованный список',
    formatLink: 'Ссылка',
    // WebView mode
    webviewMode: 'WebView',
    apiMode: 'API',
    webview: 'WebView',
    webviewSettings: 'Настройки WebView',
    perplexity: 'Perplexity',
    claude: 'Claude',
    enabled: 'Включено',
    disabled: 'Выключено',
    clearSession: 'Очистить сессию',
    sessionCleared: 'Сессия очищена',
    expand: 'Развернуть',
    collapse: 'Свернуть',
  },
}

export function useTranslation() {
  const { language } = useSettingsStore()
  return translations[language]
}
