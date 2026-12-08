import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import {
  publicScheduleAuthPromptCopy,
  publicScheduleStaffCopy,
} from '../../../shared/copy/appCopy'

export interface PublicBookingAuthPromptProps {
  isOpen: boolean
  onClose: () => void
  onSignup: () => void
  onLogin: () => void
}

/** Guest taps a bookable slot: sign up or log in first, then come back here. */
export function PublicBookingAuthPrompt({
  isOpen,
  onClose,
  onSignup,
  onLogin,
}: PublicBookingAuthPromptProps) {
  return (
    <AppSheet
      className="md:max-w-md"
      isOpen={isOpen}
      onRequestClose={onClose}
      title={publicScheduleAuthPromptCopy.title}
    >
      <div className="space-y-4 p-5 text-right">
        <p className="text-sm font-semibold leading-6 text-[var(--sloty-text-muted)]">
          {publicScheduleAuthPromptCopy.body}
        </p>
        <AppButton fullWidth onClick={onSignup} type="button">
          {publicScheduleAuthPromptCopy.signup}
        </AppButton>
        <AppButton fullWidth onClick={onLogin} type="button" variant="outline">
          {publicScheduleAuthPromptCopy.login}
        </AppButton>
      </div>
    </AppSheet>
  )
}

export interface PublicStaffSchedulePromptProps {
  isOpen: boolean
  onClose: () => void
  onOpenSchedule: () => void
}

/** Staff/owner on the public page: bookings for customers happen inside the app. */
export function PublicStaffSchedulePrompt({
  isOpen,
  onClose,
  onOpenSchedule,
}: PublicStaffSchedulePromptProps) {
  return (
    <AppSheet
      className="md:max-w-md"
      isOpen={isOpen}
      onRequestClose={onClose}
      title={publicScheduleStaffCopy.title}
    >
      <div className="space-y-4 p-5 text-right">
        <p className="text-sm font-semibold leading-6 text-[var(--sloty-text-muted)]">
          {publicScheduleStaffCopy.body}
        </p>
        <AppButton fullWidth onClick={onOpenSchedule} type="button">
          {publicScheduleStaffCopy.openSchedule}
        </AppButton>
      </div>
    </AppSheet>
  )
}
