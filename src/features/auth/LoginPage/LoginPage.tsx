import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import type { Country } from 'react-phone-number-input'
import {
  getApiErrorMessage,
  getApiFieldErrors,
  getFirstFieldErrorMessage,
  isApiClientError,
} from '../../../core/api/apiError.helpers'
import type { ApiFieldError } from '../../../core/api/apiClient'
import { loginWithPassword } from '../../../core/auth/authApi'
import { consumeSessionExpiredNotice } from '../../../core/auth/authStorage'
import { guestHomeEntryState } from '../../../core/auth/guestHomeEntry'
import {
  buildPlayerReturnState,
  getPlayerReturnTo,
} from '../../../core/auth/playerReturnTo'
import { useAuth } from '../../../core/auth/useAuth'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { CallCenterLink } from '../../../shared/components/CallCenterLink/CallCenterLink'
import { SlotyPhoneNumberInput } from '../../../shared/components/PhoneNumberInput/PhoneNumberInput'
import { authCopy } from '../../../shared/copy/appCopy'
import {
  normalizeSlotyPhoneNumber,
  validatePhoneNumber,
} from '../../../shared/validation/phone'
import { getPhoneValidationMessage } from '../../../shared/copy/phoneValidation'

interface LoginFormState {
  phoneNumber: string
  password: string
  clubSlug: string
}

const initialFormState: LoginFormState = {
  phoneNumber: '',
  password: '',
  clubSlug: '',
}

/**
 * Login screen for Sloty's JWT auth flow.
 *
 * The component owns form state and calls the small auth API wrapper. Token
 * storage and decoding stay inside the auth provider.
 *
 * Players and staff share this page (same JWT login). A player sent here from
 * a public slot carries `state.returnTo` (validated by `getPlayerReturnTo`)
 * and returns to that slot after login; `guestReturnTo` stays ignored. New
 * players open sign-up from here. «المتابعة كزائر» opens the public Courts
 * home (`/`) without a session, also inside the installed app.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = getPlayerReturnTo(location.state)
  const { isAuthenticated, isLoadingSession, login } = useAuth()
  const [formState, setFormState] = useState<LoginFormState>(initialFormState)
  const [country, setCountry] = useState<Country>('EG')
  const [clientPhoneError, setClientPhoneError] = useState<string | null>(null)
  const [clientPasswordError, setClientPasswordError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<
    string,
    ApiFieldError[]
  > | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    const notice = consumeSessionExpiredNotice()

    if (notice) {
      // SessionStorage consume is a mount-only external sync. useState init
      // would drop the notice under StrictMode's double invoke.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- consume once after mount
      setError(notice)
    }
  }, [])

  if (isLoadingSession) {
    return <p className="p-4 text-sm font-semibold">جاري تحميل الجلسة...</p>
  }

  if (isAuthenticated) {
    return <Navigate replace to={returnTo ?? '/'} />
  }

  const phoneFieldError =
    clientPhoneError ?? getFirstFieldErrorMessage(fieldErrors, 'phone_number')
  const passwordFieldError =
    clientPasswordError ?? getFirstFieldErrorMessage(fieldErrors, 'password')

  function updateField(field: keyof LoginFormState, value: string): void {
    setFormState((currentFormState) => ({
      ...currentFormState,
      [field]: value,
    }))
    if (field === 'phoneNumber') {
      setClientPhoneError(null)
    } else if (field === 'password') {
      setClientPasswordError(null)
    }
    setFieldErrors(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    const phoneValidation = validatePhoneNumber(formState.phoneNumber, country, {
      required: true,
    })
    const isPasswordEmpty = !formState.password.trim()

    if (!phoneValidation.valid || isPasswordEmpty) {
      if (!phoneValidation.valid) {
        setClientPhoneError(getPhoneValidationMessage(phoneValidation.error))
      }
      if (isPasswordEmpty) {
        setClientPasswordError('كلمة المرور مطلوبة')
      }
      return
    }

    setError(null)
    setFieldErrors(null)
    setClientPhoneError(null)
    setClientPasswordError(null)
    setIsSubmitting(true)

    try {
      const normalizedPhone =
        normalizeSlotyPhoneNumber(formState.phoneNumber, country) ||
        formState.phoneNumber.trim()

      const tokens = await loginWithPassword({
        phone_number: normalizedPhone,
        password: formState.password,
        ...(formState.clubSlug.trim()
          ? { club_slug: formState.clubSlug.trim() }
          : {}),
      })
      login(tokens.access, tokens.refresh)
      navigate(returnTo ?? '/')
    } catch (error) {
      if (isApiClientError(error) && error.status === 401) {
        setError('رقم الموبايل أو كلمة المرور مش صح. راجعهم وجرّب تاني.')
      } else {
        setError(
          getApiErrorMessage(error, 'معرفناش ندخّلك. جرّب تاني.'),
        )
      }
      setFieldErrors(getApiFieldErrors(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center px-1 py-8">
      <div className="w-full max-w-sm space-y-7">
        <section className="flex flex-col items-center gap-3 text-center">
          <div
            aria-hidden="true"
            className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--sloty-primary)] text-3xl font-black text-white shadow-lg shadow-emerald-900/10"
          >
            س
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-[var(--sloty-text-primary)]">
              سلوتي
            </p>
            <p className="text-sm leading-6 text-[var(--sloty-text-muted)]">
              إدارة حجوزات الملاعب بسهولة
            </p>
          </div>
        </section>

        <AppCard className="p-6">
          <div className="mb-5 space-y-1">
            <h1 className="text-xl font-bold text-[var(--sloty-text-primary)]">
              {authCopy.loginHeading}
            </h1>
            <p className="text-sm leading-6 text-[var(--sloty-text-muted)]">
              أدخل بيانات حسابك للمتابعة
            </p>
          </div>

          <form className="space-y-5" noValidate onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label
                className="text-sm font-semibold text-[var(--sloty-text-primary)]"
                htmlFor="phone-number"
              >
                رقم الموبايل
              </label>
              <SlotyPhoneNumberInput
                ariaLabel="رقم الموبايل"
                country={country}
                disabled={isSubmitting}
                error={Boolean(phoneFieldError)}
                onChange={(value) => updateField('phoneNumber', value)}
                onCountryChange={(newCountry) => {
                  setCountry(newCountry)
                  setClientPhoneError(null)
                  setFieldErrors(null)
                }}
                raw
                value={formState.phoneNumber}
              />
              {phoneFieldError ? (
                <p className="text-xs font-bold text-[var(--sloty-danger)]">
                  {phoneFieldError}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label
                className="text-sm font-semibold text-[var(--sloty-text-primary)]"
                htmlFor="password"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <input
                  autoComplete="current-password"
                  className="h-12 w-full rounded-xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] px-3 pl-16 pr-5 text-right text-base outline-none transition placeholder:text-[var(--sloty-text-muted)] focus:border-[var(--sloty-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--sloty-primary)]/15"
                  id="password"
                  onChange={(event) =>
                    updateField('password', event.target.value)
                  }
                  placeholder="كلمة المرور"
                  type={showPassword ? 'text' : 'password'}
                  value={formState.password}
                />
                <button
                  aria-label={
                    showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg px-1.5 py-1 text-xs font-semibold text-[var(--sloty-text-muted)] transition hover:text-[var(--sloty-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/20"
                  onClick={() => setShowPassword((current) => !current)}
                  type="button"
                >
                  {showPassword ? 'إخفاء' : 'إظهار'}
                </button>
              </div>
              {passwordFieldError ? (
                <p className="text-xs font-bold text-[var(--sloty-danger)]">
                  {passwordFieldError}
                </p>
              ) : null}
            </div>
            {error ? (
              <p className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-medium text-[var(--sloty-danger)]">
                {error}
              </p>
            ) : null}

            <AppButton disabled={isSubmitting} fullWidth type="submit">
              {isSubmitting ? authCopy.loginSubmitting : authCopy.loginAction}
            </AppButton>

            <div className="space-y-2 border-t border-[var(--sloty-border)] pt-3 text-center">
              <p className="text-xs font-semibold text-[var(--sloty-text-primary)]">
                {authCopy.newPlayerPrompt}
              </p>
              <AppButton
                fullWidth
                onClick={() =>
                  navigate('/signup', {
                    state: returnTo ? buildPlayerReturnState(returnTo) : undefined,
                  })
                }
                type="button"
                variant="outline"
              >
                {authCopy.createPlayerAccount}
              </AppButton>
              <AppButton
                fullWidth
                onClick={() => navigate('/', { replace: true, state: guestHomeEntryState })}
                type="button"
                variant="ghost"
              >
                {authCopy.continueAsGuest}
              </AppButton>
            </div>

          </form>
        </AppCard>

        <CallCenterLink prompt="مشكلة في حسابك؟" />

        <p className="text-center text-xs leading-6 text-[var(--sloty-text-muted)]">
          نظام مخصص لإدارة الملاعب والحجوزات
        </p>
      </div>
    </div>
  )
}
