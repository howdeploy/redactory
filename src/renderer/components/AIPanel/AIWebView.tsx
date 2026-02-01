import { useEffect, useRef, useState } from 'react'
import { type WebViewProvider } from '@renderer/services/settingsStore'

// WebView element type for Electron
interface WebViewElement extends HTMLElement {
  src: string
  partition: string
  reload: () => void
  addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void
  removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void
}

interface DidFailLoadEvent extends Event {
  errorCode: number
  errorDescription: string
}

interface AIWebViewProps {
  provider: WebViewProvider
  url: string
}

export function AIWebView({ provider, url }: AIWebViewProps) {
  const webviewRef = useRef<WebViewElement | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const webview = webviewRef.current
    if (!webview) return

    const handleDidStartLoading = () => {
      setIsLoading(true)
      setError(null)
    }

    const handleDidStopLoading = () => {
      setIsLoading(false)
    }

    const handleDidFailLoad = (event: Event) => {
      const e = event as DidFailLoadEvent
      // Ignore cancelled loads (e.g., navigating away before load completes)
      if (e.errorCode === -3) return
      setIsLoading(false)
      setError(`Failed to load: ${e.errorDescription}`)
    }

    webview.addEventListener('did-start-loading', handleDidStartLoading)
    webview.addEventListener('did-stop-loading', handleDidStopLoading)
    webview.addEventListener('did-fail-load', handleDidFailLoad)

    return () => {
      webview.removeEventListener('did-start-loading', handleDidStartLoading)
      webview.removeEventListener('did-stop-loading', handleDidStopLoading)
      webview.removeEventListener('did-fail-load', handleDidFailLoad)
    }
  }, [])

  const partition = `persist:${provider}`

  return (
    <div className="relative flex-1 w-full h-full min-h-0">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-ctp-base/80 z-10">
          <div className="flex items-center gap-3">
            <div className="animate-spin">
              <svg className="w-5 h-5 text-ctp-mauve" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <span className="text-sm text-ctp-subtext0">Loading...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-ctp-base z-10">
          <div className="text-center p-4">
            <p className="text-ctp-red text-sm mb-2">{error}</p>
            <button
              onClick={() => webviewRef.current?.reload()}
              className="px-3 py-1.5 text-sm rounded-lg bg-ctp-surface0 text-ctp-text hover:bg-ctp-surface1 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <webview
        ref={webviewRef}
        src={url}
        partition={partition}
        className="w-full h-full"
        style={{ display: 'flex', flex: 1 }}
        allowpopups={true}
      />
    </div>
  )
}
