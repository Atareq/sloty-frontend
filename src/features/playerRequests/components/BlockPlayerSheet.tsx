import { useId, useState } from 'react'
import { Ban } from 'lucide-react'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import { playerRequestsCopy as copy } from '../playerRequests.copy'

export interface BlockPlayerSheetProps {
  playerName: string
  isSubmitting: boolean
  isOffline: boolean
  error: string | null
  onClose: () => void
  onConfirm: (reason: string) => void
}

export function BlockPlayerSheet({
  error,
  isOffline,
  isSubmitting,
  onClose,
  onConfirm,
  playerName,
}: BlockPlayerSheetProps) {
  const reasonId = useId()
  const [reason, setReason] = useState('')

  return (
    <AppSheet
      className="md:max-w-md"
      footer={
        <div className="space-y-2">
          {isOffline ? (
            <p className="text-xs font-bold text-amber-900">{copy.offlineProfile}</p>
          ) : null}
          <div className="flex gap-3">
            <AppButton
              className="flex-1"
              disabled={isOffline || isSubmitting}
              onClick={() => onConfirm(reason.trim())}
              variant="danger"
            >
              {isSubmitting ? copy.blocking : copy.blockSubmit}
            </AppButton>
            <AppButton disabled={isSubmitting} onClick={onClose} variant="secondary">
              {copy.back}
            </AppButton>
          </div>
        </div>
      }
      isOpen
      onRequestClose={() => {
        if (!isSubmitting) onClose()
      }}
      title={copy.blockConfirmTitle(playerName)}
    >
      <div className="space-y-4 p-5 text-right">
        <p className="flex items-start gap-2 text-sm font-bold leading-6 text-[var(--sloty-text-muted)]">
          <Ban aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sloty-danger)]" />
          {copy.blockConsequence}
        </p>
        <div className="space-y-1.5">
          <label
            className="block text-sm font-bold text-[var(--sloty-text-primary)]"
            htmlFor={reasonId}
          >
            {copy.blockReasonLabel}
          </label>
          <textarea
            className="min-h-24 w-full rounded-2xl border border-[var(--sloty-border)] bg-white px-4 py-3 text-base font-semibold text-[var(--sloty-text-primary)] outline-none focus:border-[var(--sloty-primary)] focus:ring-2 focus:ring-[var(--sloty-primary)]/20"
            disabled={isSubmitting}
            id={reasonId}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            placeholder={copy.blockReasonPlaceholder}
            value={reason}
          />
        </div>
        {error ? (
          <p className="text-sm font-bold text-[var(--sloty-danger)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </AppSheet>
  )
}
