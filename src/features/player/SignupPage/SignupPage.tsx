import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import type { Country } from 'react-phone-number-input'
import { CalendarClock } from 'lucide-react'
import {
  getApiErrorCode,
  getApiFieldErrors,
  getFirstFieldErrorMessage,
} from '../../../core/api/apiError.helpers'
import { registerPlayer } from '../../../core/auth/authApi'
import {
  buildPlayerReturnState,
  getPlayerReturnTo,
} from '../../../core/auth/playerReturnTo'
import { useAuth } from '../../../core/auth/useAuth'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { CallCenterLink } from '../../../shared/components/CallCenterLink/CallCenterLink'
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader'
import { PasswordField } from '../../../shared/components/PasswordField/PasswordField'
import { SlotyPhoneNumberInput } from '../../../shared/components/PhoneNumberInput/PhoneNumberInput'
import { customerCopy, playerAuthCopy as copy } from '../../../shared/copy/appCopy'
import { getPhoneValidationMessage } from '../../../shared/copy/phoneValidation'
import {
  normalizeSlotyPhoneNumber,
  validatePhoneNumber,
} from '../../../shared/validation/phone'
import { APP_DISPLAY_LOCALE } from '../../../shared/utils/locale'

const MIN_PASSWORD_LENGTH = 6

interface SignupErrors {
  fullName?: string
  phone?: string
  password?: string
  form?: string
}

/**
 * Player self sign-up (phone + password + name; no email, no OTP).
 *
 * On success the player is logged in immediately and returns to the slot
 * they tapped (\`state.returnTo\`) or to court discovery. Labels sit above the
 * inputs and errors say the mistake and the fix (DESIGN.md Rules 2–3). The
 * main button sits at the end of the form card, the same spot as «دخول» on
 * the Login page, so moving between the two keeps it in place (Rule 1).
 */
export function SignupPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = getPlayerReturnTo(location.state)
  const { isAuthenticated, isLoadingSession, login } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [country, setCountry] = useState<Country>('EG')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<SignupErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isLoadingSession) {
    return <p className="p-4 text-sm font-semibold">جاري تحميل الجلسة...</p>
  }

  if (isAuthenticated) {
    return <Navigate replace to={returnTo ?? '/'} />
  }

  function validate(): SignupErrors {
    const next: SignupErrors = {}
    if (!fullName.trim()) {
      next.fullName = copy.nameRequired
    }
    const phoneValidation = validatePhoneNumber(phone, country, { required: true })
    if (!phoneValidation.valid) {
      next.phone = getPhoneValidationMessage(phoneValidation.error)
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      next.password = copy.passwordTooShort
    }
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const tokens = await registerPlayer({
        phone_number: normalizeSlotyPhoneNumber(phone, country) || phone.trim(),
        password,
        full_name: fullName.trim(),
      })
      login(tokens.access, tokens.refresh)
      navigate(returnTo ?? '/', { replace: true })
    } catch (error) {
      const code = getApiErrorCode(error)
      const fieldErrors = getApiFieldErrors(error)
      if (code === 'PHONE_ALREADY_REGISTERED') {
        setErrors({ phone: copy.phoneAlreadyRegistered })
      } else if (getFirstFieldErrorMessage(fieldErrors, 'password')) {
        setErrors({ password: copy.passwordTooShort })
      } else if (getFirstFieldErrorMessage(fieldErrors, 'phone_number')) {
        setErrors({ phone: getPhoneValidationMessage('INVALID_PHONE') })
      } else {
        setErrors({ form: copy.genericError })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const returnSlotLabel = returnTo ? getReturnSlotLabel(returnTo) : null

  return (
    <div className="min-h-screen bg-[var(--sloty-bg)]" dir="rtl">
      <PageHeader
        showHomeButton={false}
        showMenuButton={false}
        subtitle={copy.signupSubtitle}
        title={copy.signupTitle}
      />
      <main className="mx-auto max-w-md space-y-4 px-4 py-5 pb-10">
        {returnSlotLabel ? (
          <p className="flex items-center gap-2 rounded-2xl bg-[var(--sloty-soft-mint)] px-3 py-3 text-sm font-bold text-[var(--sloty-primary-dark)]">
            <CalendarClock aria-hidden="true" className="h-5 w-5 shrink-0" />
            {copy.returnBanner(returnSlotLabel)}
          </p>
        ) : null}

        <AppCard>
          <form className="space-y-4" noValidate onSubmit={(event) => void handleSubmit(event)}>
            <div className="space-y-2">
              <label className="block text-sm font-bold text-[var(--sloty-text-primary)]" htmlFor="signup-name">
                {copy.nameLabel}
              </label>
              <input
                aria-invalid={Boolean(errors.fullName)}
                autoComplete="name"
                className={`sloty-mobile-safe-input min-h-12 w-full rounded-2xl border bg-white px-3 font-semibold outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/20 ${
                  errors.fullName ? 'border-[var(--sloty-danger)]' : 'border-[var(--sloty-border)] focus:border-[var(--sloty-primary)]'
                }`}
                disabled={isSubmitting}
                id="signup-name"
                onChange={(event) => {
                  setFullName(event.target.value)
                  setErrors((current) => ({ ...current, fullName: undefined, form: undefined }))
                }}
                placeholder={copy.namePlaceholder}
                value={fullName}
              />
              {errors.fullName ? (
                <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.fullName}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
                {customerCopy.mobileNumber}
              </p>
              <SlotyPhoneNumberInput
                country={country}
                disabled={isSubmitting}
                error={Boolean(errors.phone)}
                onChange={(value) => {
                  setPhone(value)
                  setErrors((current) => ({ ...current, phone: undefined, form: undefined }))
                }}
                onCountryChange={setCountry}
                raw
                value={phone}
              />
              {errors.phone ? (
                <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.phone}</p>
              ) : (
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">{copy.phoneHelper}</p>
              )}
            </div>

            <div className="space-y-2">
              <PasswordField
                autoComplete="new-password"
                error={errors.password}
                id="signup-password"
                label={copy.passwordLabel}
                onChange={(value: string) => {
                  setPassword(value)
                  setErrors((current) => ({ ...current, password: undefined, form: undefined }))
                }}
                value={password}
              />
              {errors.password ? null : (
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">{copy.passwordHelper}</p>
              )}
            </div>

            {errors.form ? (
              <p className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]" role="alert">
                {errors.form}
              </p>
            ) : null}

            <AppButton disabled={isSubmitting} fullWidth type="submit">
              {isSubmitting ? copy.submitting : copy.submit}
            </AppButton>
          </form>
        </AppCard>

        <p className="text-center text-sm font-semibold text-[var(--sloty-text-muted)]">
          {copy.haveAccount}{' '}
          <Link
            className="font-black text-[var(--sloty-primary)] underline-offset-4 hover:underline"
            state={returnTo ? buildPlayerReturnState(returnTo) : undefined}
            to="/login"
          >
            {copy.login}
          </Link>
        </p>

        <CallCenterLink prompt={copy.callCenterPrompt} />
      </main>

    </div>
  )
}

/** "/public/x/courts/1/schedule?date=2026-12-11&time=21:00&book=1" -> «الجمعة 11 ديسمبر · 9:00 م». */
function getReturnSlotLabel(returnTo: string): string | null {
  const query = returnTo.split('?')[1]
  if (!query) {
    return null
  }
  const params = new URLSearchParams(query)
  const date = params.get('date')
  const time = params.get('time')
  if (!date || !time) {
    return null
  }
  const [hours, minutes] = time.split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return null
  }
  const dateLabel = new Intl.DateTimeFormat(APP_DISPLAY_LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${date}T12:00:00`))
  const period = hours < 12 ? 'ص' : 'م'
  const hours12 = hours % 12 || 12
  return `${dateLabel} · ${hours12}:${String(minutes).padStart(2, '0')} ${period}`
}
