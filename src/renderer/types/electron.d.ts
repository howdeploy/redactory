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

  // Electron webview element declaration
  namespace JSX {
    interface IntrinsicElements {
      webview: React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string
          partition?: string
          allowpopups?: string | boolean
          preload?: string
          nodeintegration?: string
          webpreferences?: string
        },
        HTMLElement
      >
    }
  }
}

export {}
