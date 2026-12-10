import { useId, useState } from 'react'
import { Check } from 'lucide-react'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import { playerRequestsCopy as copy } from '../playerRequests.copy'
import { formatRequestDay, formatRequestStartTime } from '../playerRequests.helpers'
import type { PendingPlayerRequest } from '../playerRequests.types'

export interface RejectPlayerRequestSheetProps {
  request: PendingPlayerRequest
  isSubmitting: boolean
  isOffline: boolean
  error: string | null
  onClose: () => void
  onSubmit: (reason: string) => void
}

export function RejectPlayerRequestSheet({
  error,
  isOffline,
  isSubmitting,
  onClose,
  onSubmit,
  request,
}: RejectPlayerRequestSheetProps) {
  const labelId = useId()
  const [reason, setReason] = useState<string>(copy.rejectReasons[0])

  return (
    <AppSheet
      className="md:max-w-md"
      footer={
        <div className="space-y-2">
          {isOffline ? (
            <p className="text-xs font-bold text-amber-900">{copy.offline}</p>
          ) : null}
          <div className="flex gap-3">
            <AppButton
              className="flex-1"
              disabled={isOffline || isSubmitting}
              onClick={() => onSubmit(reason)}
              variant="danger"
            >
              {isSubmitting ? copy.rejecting : copy.rejectSubmit}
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
      title={copy.rejectTitle}
    >
      <div className="space-y-4 p-5 text-right">
        <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
          {request.player.name} · {formatRequestDay(request.start_time)} ·{' '}
          <bdi dir="ltr">{formatRequestStartTime(request.start_time)}</bdi>
        </p>
        <div className="space-y-2">
          <p className="text-sm font-bold text-[var(--sloty-text-primary)]" id={labelId}>
            {copy.rejectReasonLabel}
          </p>
          <div aria-labelledby={labelId} className="flex flex-wrap gap-2" role="radiogroup">
            {copy.rejectReasons.map((option) => {
              const isSelected = option === reason
              return (
                <button
                  aria-checked={isSelected}
                  className={[
                    'inline-flex min-h-11 items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-black transition',
                    isSelected
                      ? 'border-2 border-[var(--sloty-primary)] bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                      : 'border border-[var(--sloty-border)] bg-white text-[var(--sloty-text-primary)] hover:border-[var(--sloty-primary)]/40',
                  ].join(' ')}
                  disabled={isSubmitting}
                  key={option}
                  onClick={() => setReason(option)}
                  role="radio"
                  type="button"
                >
                  {isSelected ? <Check aria-hidden="true" className="h-4 w-4" /> : null}
                  {option}
                </button>
              )
            })}
          </div>
        </div>
        <p className="text-sm font-semibold text-[var(--sloty-text-muted)]">
          {copy.rejectConsequence}
        </p>
        {error ? (
          <p className="text-sm font-bold text-[var(--sloty-danger)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </AppSheet>
  )
}
