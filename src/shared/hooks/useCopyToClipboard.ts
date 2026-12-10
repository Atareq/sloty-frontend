import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Copies text with the Clipboard API and exposes a short-lived "copied" flag
 * for "✓ تم النسخ" feedback. Returns false when copying is not possible.
 */
export function useCopyToClipboard(resetAfterMs = 2000) {
  const [isCopied, setIsCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        if (!navigator.clipboard?.writeText) {
          return false
        }
        await navigator.clipboard.writeText(text)
        setIsCopied(true)
        if (timeoutRef.current) {
          window.clearTimeout(timeoutRef.current)
        }
        timeoutRef.current = window.setTimeout(() => setIsCopied(false), resetAfterMs)
        return true
      } catch {
        return false
      }
    },
    [resetAfterMs],
  )

  return { copy, isCopied }
}
