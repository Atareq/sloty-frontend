import { LogOut } from 'lucide-react'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'

export interface LogoutConfirmationSheetProps {
  isOpen: boolean
  isSubmitting: boolean
  onCancel: () => void
  onConfirm: () => void
  /**
   * What happens on logout. Defaults to the staff warning about local
   * operational data; players get their own simpler message.
   */
  message?: string
}

const defaultLogoutMessage = 'الحجوزات والمواعيد المحفوظة على الجهاز هتتمسح.'

/**
 * Confirms the explicit logout that securely removes local operational data.
 *
 * A compact dialog: one icon row stating the consequence (DESIGN.md Rule 7),
 * then two equal buttons that fill the width. «رجوع» comes first, so the main
 * «تسجيل الخروج» sits at the bottom on mobile and at the visual left on
 * desktop (Rule 1).
 */
export function LogoutConfirmationSheet({
  isOpen,
  isSubmitting,
  onCancel,
  onConfirm,
  message = defaultLogoutMessage,
}: LogoutConfirmationSheetProps) {
  return (
    <AppSheet
      className="md:max-w-sm"
      isOpen={isOpen}
      onRequestClose={() => {
        if (!isSubmitting) {
          onCancel()
        }
      }}
      title="تسجيل الخروج؟"
    >
      <div className="space-y-5 px-5 pt-5 sm:px-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--sloty-danger-soft)] text-[var(--sloty-danger)]"
          >
            <LogOut className="h-5 w-5" />
          </span>
          <p className="text-sm font-bold leading-6 text-[var(--sloty-text-primary)]">
            {message}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <AppButton
            disabled={isSubmitting}
            fullWidth
            onClick={onCancel}
            variant="secondary"
          >
            رجوع
          </AppButton>
          <AppButton
            disabled={isSubmitting}
            fullWidth
            onClick={onConfirm}
            variant="danger"
          >
            {isSubmitting ? 'بنسجّل خروجك...' : 'تسجيل الخروج'}
          </AppButton>
        </div>
      </div>
    </AppSheet>
  )
}
