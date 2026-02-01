import { useCallback } from 'react'

export function useFileSystem() {
  const readFile = useCallback(async (filePath: string) => {
    if (!window.electronAPI) {
      console.warn('Electron API not available')
      return null
    }

    const result = await window.electronAPI.readFile(filePath)
    if (result.success) {
      return result.content
    }
    console.error('Failed to read file:', result.error)
    return null
  }, [])

  const writeFile = useCallback(async (filePath: string, content: string) => {
    if (!window.electronAPI) {
      console.warn('Electron API not available')
      return false
    }

    const result = await window.electronAPI.writeFile(filePath, content)
    if (!result.success) {
      console.error('Failed to write file:', result.error)
    }
    return result.success
  }, [])

  const readDir = useCallback(async (dirPath: string) => {
    if (!window.electronAPI) {
      console.warn('Electron API not available')
      return []
    }

    const result = await window.electronAPI.readDir(dirPath)
    if (result.success) {
      return result.items || []
    }
    console.error('Failed to read directory:', result.error)
    return []
  }, [])

  return { readFile, writeFile, readDir }
}
