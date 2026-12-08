import { Hourglass } from 'lucide-react'
import { AppButton } from '../../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../../shared/components/AppSheet/AppSheet'

export interface PendingPlayerRequestNoticeProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * Read-only notice for a slot held by a player's request: nobody can book or
 * change it until the court manager (Owner/Admin) accepts or rejects the
 * transfer. The review screens arrive in the owner phase.
 */
export function PendingPlayerRequestNotice({ isOpen, onClose }: PendingPlayerRequestNoticeProps) {
  return (
    <AppSheet
      className="md:max-w-md"
      isOpen={isOpen}
      onRequestClose={onClose}
      title="طلب لاعب"
    >
      <div className="space-y-4 p-5 text-right">
        <p className="flex items-center gap-2 text-base font-black text-amber-900">
          <Hourglass aria-hidden="true" className="h-5 w-5" />
          مستني قرار مدير الملعب
        </p>
        <p className="text-sm font-semibold leading-6 text-[var(--sloty-text-muted)]">
          محدش يقدر يحجز أو يغيّر الميعاد ده لحد ما مدير الملعب يقبل أو يرفض تحويل اللاعب.
        </p>
        <AppButton fullWidth onClick={onClose} type="button">
          تمام
        </AppButton>
      </div>
    </AppSheet>
  )
}
