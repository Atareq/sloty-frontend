import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useAppOverlayRegistration } from '../../../shared/components/AppSheet/appSheetOverlay'
import { playerRequestsCopy } from '../playerRequests.copy'

export interface ReceiptZoomOverlayProps {
  imageUrl: string
  onClose: () => void
}

export function ReceiptZoomOverlay({ imageUrl, onClose }: ReceiptZoomOverlayProps) {
  const requestClose = useAppOverlayRegistration(true, onClose)

  useEffect(() => {
    function handleEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [requestClose])

  return createPortal(
    <div
      aria-label={playerRequestsCopy.receiptAlt}
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-3"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          requestClose()
        }
      }}
      role="dialog"
    >
      <button
        aria-label={playerRequestsCopy.closeZoom}
        autoFocus
        className="absolute left-3 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] flex h-11 w-11 items-center justify-center rounded-full bg-white text-[var(--sloty-text-primary)] shadow-md focus:outline-none focus:ring-2 focus:ring-white/80"
        onClick={() => requestClose()}
        type="button"
      >
        <X aria-hidden="true" size={22} />
      </button>
      <img
        alt={playerRequestsCopy.receiptAlt}
        className="max-h-full max-w-full rounded-2xl object-contain"
        src={imageUrl}
      />
    </div>,
    document.body,
  )
}
