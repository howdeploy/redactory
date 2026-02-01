import { contextBridge, ipcRenderer } from 'electron'

// Expose protected methods to renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // File system operations
  readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke('fs:writeFile', filePath, content),
  readDir: (dirPath: string) => ipcRenderer.invoke('fs:readDir', dirPath),

  // HTTP requests (bypasses CORS via main process)
  httpRequest: (options: {
    url: string
    method?: string
    headers?: Record<string, string>
    body?: string
  }) => ipcRenderer.invoke('http:request', options),

  // App info
  platform: process.platform,

  // WebView session management
  clearWebViewSession: (partition: string) =>
    ipcRenderer.invoke('webview:clearSession', partition),
})

// Type declarations for renderer
export interface ElectronAPI {
  readFile: (filePath: string) => Promise<{ success: boolean; content?: string; error?: string }>
  writeFile: (filePath: string, content: string) => Promise<{ success: boolean; error?: string }>
  readDir: (dirPath: string) => Promise<{
    success: boolean;
    items?: Array<{ name: string; isDirectory: boolean; path: string }>
    error?: string
  }>
  httpRequest: (options: {
    url: string
    method?: string
    headers?: Record<string, string>
    body?: string
  }) => Promise<{
    success: boolean
    statusCode?: number
    data?: string
    error?: string
  }>
  platform: NodeJS.Platform
  clearWebViewSession: (partition: string) => Promise<{ success: boolean; error?: string }>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
