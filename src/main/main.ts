import { app, BrowserWindow, ipcMain, net, session } from 'electron'
import path from 'path'
import fs from 'fs'

const isDev = process.env.NODE_ENV !== 'production' || !app.isPackaged

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#1a1a2e',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 },
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://127.0.0.1:5173')
    // Dev tools disabled by default, use Ctrl+Shift+I to open if needed
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// File system operations via IPC
ipcMain.handle('fs:readFile', async (_, filePath: string) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8')
    return { success: true, content }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs:writeFile', async (_, filePath: string, content: string) => {
  try {
    await fs.promises.writeFile(filePath, content, 'utf-8')
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs:readDir', async (_, dirPath: string) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true })
    const items = entries.map(entry => ({
      name: entry.name,
      isDirectory: entry.isDirectory(),
      path: path.join(dirPath, entry.name),
    }))
    return { success: true, items }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

// HTTP request handler for external API calls (bypasses CORS)
ipcMain.handle('http:request', async (_, options: {
  url: string
  method?: string
  headers?: Record<string, string>
  body?: string
}) => {
  return new Promise((resolve) => {
    try {
      const request = net.request({
        method: options.method || 'GET',
        url: options.url,
      })

      // Set headers
      if (options.headers) {
        for (const [key, value] of Object.entries(options.headers)) {
          request.setHeader(key, value)
        }
      }

      let responseData = ''
      let statusCode = 0

      request.on('response', (response) => {
        statusCode = response.statusCode

        response.on('data', (chunk) => {
          responseData += chunk.toString()
        })

        response.on('end', () => {
          resolve({
            success: statusCode >= 200 && statusCode < 300,
            statusCode,
            data: responseData,
          })
        })

        response.on('error', (error) => {
          resolve({
            success: false,
            error: error.message,
          })
        })
      })

      request.on('error', (error) => {
        resolve({
          success: false,
          error: error.message,
        })
      })

      // Send body if present
      if (options.body) {
        request.write(options.body)
      }

      request.end()
    } catch (error) {
      resolve({
        success: false,
        error: (error as Error).message,
      })
    }
  })
})

// WebView session management
const ALLOWED_WEBVIEW_DOMAINS = [
  'perplexity.ai',
  'www.perplexity.ai',
  'claude.ai',
  'www.claude.ai',
  'accounts.google.com',
  'github.com',
  'auth0.com',
  'clerk.com',
  'anthropic.com',
  'challenges.cloudflare.com',
  'cloudflare.com',
]

function isAllowedDomain(url: string): boolean {
  try {
    const urlObj = new URL(url)
    return ALLOWED_WEBVIEW_DOMAINS.some(domain =>
      urlObj.hostname === domain || urlObj.hostname.endsWith('.' + domain)
    )
  } catch {
    return false
  }
}

// IPC handler for clearing webview session
ipcMain.handle('webview:clearSession', async (_, partition: string) => {
  try {
    const ses = session.fromPartition(partition)
    await ses.clearStorageData()
    await ses.clearCache()
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

app.whenReady().then(() => {
  createWindow()

  // Configure webview sessions with security restrictions
  const configureWebviewSession = (partitionName: string) => {
    const ses = session.fromPartition(partitionName)

    // Restrict navigation within webview - only allow whitelisted domains
    ses.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
      if (isAllowedDomain(details.url) || details.url.startsWith('data:') || details.url.startsWith('blob:')) {
        callback({ cancel: false })
      } else {
        callback({ cancel: true })
      }
    })
  }

  // Configure persistent sessions for AI providers
  configureWebviewSession('persist:perplexity')
  configureWebviewSession('persist:claude')

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
