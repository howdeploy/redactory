# Redactory

AI-редактор для авторов контента. Пишите для Telegram, Twitter/X и Teletype с учётом особенностей платформ, AI-помощником и управлением черновиками.

![Electron](https://img.shields.io/badge/Electron-34-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

## Возможности

- **Режимы платформ**: Telegram, Twitter/X, Teletype с ограничениями форматирования
- **AI Ассистент**: Интеграция с OpenRouter API для улучшения текста
- **WebView режим**: Встроенный доступ к Perplexity и Claude
- **Управление черновиками**: Сохранение, сравнение и восстановление версий
- **Авто-тред**: Автоматическая разбивка на твиты для Twitter
- **Темы Catppuccin**: 4 цветовые схемы (Latte, Frappé, Macchiato, Mocha)
- **Горячие клавиши**: Работают с любой раскладкой (включая кириллицу)

## Установка

### Требования

- [Node.js](https://nodejs.org/) 18+
- npm или yarn

### Клонирование и установка

```bash
git clone https://github.com/yourusername/redactory.git
cd redactory
npm install
```

## Запуск

### Режим разработки

```bash
npm run dev
```

Запускается:
- Vite dev сервер на `http://127.0.0.1:5173`
- Electron приложение с hot reload

### Сборка для продакшена

```bash
npm run build
```

Результаты сборки:
- **Linux**: `release/Redactory-x.x.x.AppImage`, `release/redactory_x.x.x_amd64.deb`
- **macOS**: `release/Redactory-x.x.x.dmg`
- **Windows**: `release/Redactory Setup x.x.x.exe`

## Инструкции по платформам

### Windows

1. Установите [Node.js LTS](https://nodejs.org/)
2. Откройте PowerShell или командную строку:
   ```powershell
   git clone https://github.com/yourusername/redactory.git
   cd redactory
   npm install
   npm run dev
   ```

Для сборки:
```powershell
npm run build
```
Установщик будет в `release/Redactory Setup x.x.x.exe`

### macOS

1. Установите Node.js через [Homebrew](https://brew.sh/):
   ```bash
   brew install node
   ```
2. Клонируйте и запустите:
   ```bash
   git clone https://github.com/yourusername/redactory.git
   cd redactory
   npm install
   npm run dev
   ```

Для сборки:
```bash
npm run build
```
Приложение будет в `release/Redactory-x.x.x.dmg`

> **Примечание**: При первом запуске может потребоваться разрешить приложение в Системные настройки → Конфиденциальность и безопасность.

### Linux

1. Установите Node.js:
   ```bash
   # Ubuntu/Debian
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs

   # Arch/Manjaro
   sudo pacman -S nodejs npm

   # Fedora
   sudo dnf install nodejs
   ```

2. Клонируйте и запустите:
   ```bash
   git clone https://github.com/yourusername/redactory.git
   cd redactory
   npm install
   npm run dev
   ```

Для сборки:
```bash
npm run build
```
Результат: `release/Redactory-x.x.x.AppImage` или `release/redactory_x.x.x_amd64.deb`

## Настройка

### OpenRouter API

1. Получите API ключ на [OpenRouter](https://openrouter.ai/)
2. Откройте Настройки (шестерёнка) → вкладка API
3. Введите ключ и нажмите Сохранить
4. Нажмите "Загрузить модели" для получения списка моделей
5. Добавьте нужные модели

### WebView режим

Доступ к Perplexity и Claude прямо в приложении:
1. Переключитесь в WebView режим в панели AI
2. Войдите в свои аккаунты (сессии сохраняются)
3. Настройте в Настройки → вкладка WebView

## Горячие клавиши

| Действие | Сочетание |
|----------|-----------|
| Жирный | `Ctrl/Cmd + B` |
| Курсив | `Ctrl/Cmd + I` |
| Код | `Ctrl/Cmd + E` |
| Заголовок 1 | `Ctrl/Cmd + 1` |
| Заголовок 2 | `Ctrl/Cmd + 2` |
| Заголовок 3 | `Ctrl/Cmd + 3` |
| Цитата | `Ctrl/Cmd + Q` |
| Ссылка | `Ctrl/Cmd + K` |

> Горячие клавиши работают с любой раскладкой клавиатуры (QWERTY, AZERTY, кириллица и др.)

## Структура проекта

```
src/
├── main/           # Electron main process
├── preload/        # Preload скрипты (IPC мост)
├── renderer/       # React фронтенд
│   ├── components/ # UI компоненты
│   ├── services/   # Управление состоянием (Zustand)
│   └── types/      # TypeScript декларации
└── shared/         # Общие типы
```

## Технологии

- **Фронтенд**: React 18, TypeScript, Tailwind CSS, Zustand
- **Редактор**: CodeMirror 6
- **Десктоп**: Electron 34
- **Сборка**: Vite, electron-builder
- **Тема**: Catppuccin

## Хранение данных

Все пользовательские данные (API ключи, черновики, настройки) хранятся локально в localStorage Electron:
- **Windows**: `%APPDATA%/redactory/`
- **macOS**: `~/Library/Application Support/redactory/`
- **Linux**: `~/.config/redactory/`

Данные не отправляются на внешние серверы, кроме:
- OpenRouter API (при использовании AI функций)
- Perplexity/Claude (при использовании WebView режима)

## Лицензия

MIT License — см. [LICENSE](LICENSE)

## Участие в разработке

Pull request'ы приветствуются! Пожалуйста, сначала откройте issue для обсуждения предлагаемых изменений.
