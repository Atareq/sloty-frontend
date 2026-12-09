import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, Check, RotateCcw, Save } from 'lucide-react'
import {
  getApiErrorMessage,
  getApiFieldErrors,
  getFirstFieldErrorMessage,
  isApiClientError,
} from '../../../core/api/apiError.helpers'
import { useAuth } from '../../../core/auth/useAuth'
import {
  canManageCancellationRefundPolicy,
  canManageWorkingHours,
} from '../../../core/auth/auth.types'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { AppCollapsibleSection } from '../../../shared/components/AppCollapsibleSection/AppCollapsibleSection'
import { AppSelect } from '../../../shared/components/AppSelect/AppSelect'
import { FormField } from '../../../shared/components/FormField/FormField'
import {
  courtSettingsCopy as copy,
  settingsCopy,
} from '../../../shared/copy/appCopy'
import { getClub, updateClub } from '../../clubs/clubsApi'
import {
  courtSurfaceLabels,
  courtSurfaceTypes,
  parseCourtSurfaceType,
  type CourtSurfaceType,
} from '../../../shared/court/courtSurface'
import type { Club } from '../../clubs/clubs.types'
import { stripZeroDecimals } from '../../../shared/utils/money'
import { CourtPaymentMethodsSection } from '../components/CourtPaymentMethods/CourtPaymentMethodsSection'
import {
  buildPaymentMethodDrafts,
  getPaymentMethodChanges,
} from '../components/CourtPaymentMethods/courtPaymentMethods.helpers'
import {
  CourtWorkingHoursSection,
  type CourtWorkingHoursSectionHandle,
} from '../components/CourtWorkingHoursSection/CourtWorkingHoursSection'
import { PlayerBookingSettings } from '../components/PlayerBookingSettings/PlayerBookingSettings'
import {
  createCourtPaymentMethod,
  deactivateCourtPaymentMethod,
  getCourt,
  listCourtImages,
  listCourtPaymentMethods,
  replaceCourtPrimaryImage,
  updateCourt,
} from '../courtsApi'
import type {
  Court,
  CourtImage,
  CourtPaymentMethod,
  CourtPaymentMethodDrafts,
} from '../courts.types'

type SectionKey = 'details' | 'hours' | 'booking'

/** Editable Court fields; everything here goes in one Court PATCH. */
interface CourtDraft {
  name: string
  playersCount: number
  surfaceType: CourtSurfaceType | ''
  description: string
  minimumDeposit: string
  holdExpiryHours: string
  requiresDigitalReference: boolean
  refundNoticeDays: string
  playerBookingEnabled: boolean
}

interface FieldErrors {
  name?: string
  deposit?: string
  refund?: string
}

interface SelectedCourtImage {
  file: File
  /** Local `blob:` URL, revoked when replaced or when this page unmounts. */
  previewUrl: string
}

const detailsFields: readonly (keyof CourtDraft)[] = [
  'name',
  'playersCount',
  'surfaceType',
  'description',
]
const bookingFields: readonly (keyof CourtDraft)[] = [
  'minimumDeposit',
  'holdExpiryHours',
  'requiresDigitalReference',
  'refundNoticeDays',
  'playerBookingEnabled',
]

const fieldIds = {
  name: 'court-settings-name',
  deposit: 'court-settings-deposit',
  refund: 'court-settings-refund',
} as const

const inputClassName =
  'sloty-mobile-safe-input h-12 w-full min-w-0 rounded-xl border bg-[var(--sloty-bg)] px-3 text-right font-semibold outline-none transition focus:border-[var(--sloty-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--sloty-primary)]/15 disabled:opacity-60'

function borderClass(hasError: boolean): string {
  return hasError ? 'border-[var(--sloty-danger)]' : 'border-[var(--sloty-border)]'
}

function courtToDraft(court: Court): CourtDraft {
  return {
    name: court.name,
    playersCount: court.players_count ?? 10,
    surfaceType: parseCourtSurfaceType(court.surface_type) ?? '',
    description: court.description ?? '',
    minimumDeposit: stripZeroDecimals(court.minimum_deposit),
    holdExpiryHours: String(court.internal_hold_expiry_hours ?? 12),
    requiresDigitalReference: Boolean(court.requires_digital_payment_reference),
    refundNoticeDays:
      court.cancellation_refund_notice_days === null
        ? ''
        : String(court.cancellation_refund_notice_days),
    playerBookingEnabled: Boolean(court.player_booking_enabled),
  }
}

function hasChangedField(
  draft: CourtDraft,
  baseline: CourtDraft,
  fields: readonly (keyof CourtDraft)[],
): boolean {
  return fields.some((field) => draft[field] !== baseline[field])
}

function parseRefundDays(value: string): number | null {
  return value.trim() === '' ? null : Number(value)
}

function validateCourtDraft(draft: CourtDraft): FieldErrors {
  const errors: FieldErrors = {}
  const deposit = Number(draft.minimumDeposit)
  const refund = parseRefundDays(draft.refundNoticeDays)

  if (!draft.name.trim()) {
    errors.name = copy.nameRequired
  }
  if (draft.minimumDeposit.trim() === '' || !Number.isFinite(deposit) || deposit < 0) {
    errors.deposit = copy.depositInvalid
  } else if (draft.playerBookingEnabled && deposit <= 0) {
    errors.deposit = copy.depositRequiredForPlayers
  }
  if (refund !== null && (!Number.isInteger(refund) || refund < 0 || refund > 30)) {
    errors.refund = copy.refundDaysInvalid
  }
  return errors
}

function getRefundHelper(value: string): string {
  const days = parseRefundDays(value)
  if (days === null || !Number.isInteger(days)) {
    return copy.refundHelperEmpty
  }
  return days === 0 ? copy.refundHelperZero : copy.refundHelperDays(days)
}

function getCourtImageErrorMessage(error: unknown): string {
  return (
    getFirstFieldErrorMessage(getApiFieldErrors(error), 'image') ??
    getApiErrorMessage(error, copy.imageSaveFailed)
  )
}

/**
 * Owner court settings: three collapsible sections and one save.
 *
 * 1. «بيانات الملعب»: picture, name, Club address, pitch size, grass type,
 *    description.
 * 2. «مواعيد العمل والأسعار»: the embedded weekly editor.
 * 3. «الحجز والدفع»: deposit, hold, refund, player booking, receiving numbers.
 *
 * Every edit stays a local draft. A floating save button appears at the
 * top-left only while something changed, and one press saves it all
 * through the existing endpoints (Court PATCH, Club PATCH, working hours PUT,
 * image upload, payment methods). Parts that fail stay unsaved and their
 * section turns red; parts that succeed are kept.
 */
export function SettingsCourtDetailsPage() {
  const { courtId } = useParams()
  const { refreshCurrentUser, role, selectedClubSlug } = useAuth()
  const [court, setCourt] = useState<Court | null>(null)
  const [baseline, setBaseline] = useState<CourtDraft | null>(null)
  const [draft, setDraft] = useState<CourtDraft | null>(null)
  const [club, setClub] = useState<Club | null>(null)
  const [address, setAddress] = useState('')
  const [currentImage, setCurrentImage] = useState<CourtImage | null>(null)
  const [currentImageLoadFailed, setCurrentImageLoadFailed] = useState(false)
  const [selectedImage, setSelectedImage] = useState<SelectedCourtImage | null>(null)
  /** `null` = could not load; the receiving numbers are then read-only. */
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<
    CourtPaymentMethod[] | null
  >([])
  const [paymentDrafts, setPaymentDrafts] = useState<CourtPaymentMethodDrafts>(
    () => buildPaymentMethodDrafts([]),
  )
  const [hoursDirty, setHoursDirty] = useState(false)
  const [openSections, setOpenSections] = useState<ReadonlySet<SectionKey>>(
    () => new Set(),
  )
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [sectionErrors, setSectionErrors] = useState<
    Partial<Record<SectionKey, string | true>>
  >({})
  const [summary, setSummary] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  /** True once the header's Home/Burger row has scrolled away. */
  /** Viewport top of the back-icon row; the save pills line up with it. */
  const [backRowTop, setBackRowTop] = useState<number | null>(null)
  const backLinkRef = useRef<HTMLAnchorElement>(null)
  const hoursRef = useRef<CourtWorkingHoursSectionHandle>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const canEdit = canManageCancellationRefundPolicy(role)
  const canEditHours = canManageWorkingHours(role)
  const canEditImage = role === 'ADMIN' || role === 'OWNER'

  useEffect(() => {
    const previewUrl = selectedImage?.previewUrl

    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [selectedImage])

  useEffect(() => {
    let isActive = true

    async function load(): Promise<void> {
      if (!selectedClubSlug || !courtId) {
        setIsLoading(false)
        setLoadError(copy.invalidLink)
        return
      }

      setIsLoading(true)
      setLoadError(null)

      try {
        // Court detail is image-free by contract; the picture, the Club
        // address and the receiving numbers load beside it and may fail alone.
        const [loadedCourt, images, methods, loadedClub] = await Promise.all([
          getCourt(selectedClubSlug, courtId),
          listCourtImages(selectedClubSlug, courtId).catch(() => null),
          listCourtPaymentMethods(selectedClubSlug, courtId).catch(() => null),
          getClub(selectedClubSlug).catch(() => null),
        ])

        if (isActive) {
          setCourt(loadedCourt)
          setBaseline(courtToDraft(loadedCourt))
          setDraft(courtToDraft(loadedCourt))
          setCurrentImage(images?.[0] ?? null)
          setCurrentImageLoadFailed(images === null)
          setSavedPaymentMethods(methods)
          setPaymentDrafts(buildPaymentMethodDrafts(methods))
          setClub(loadedClub)
          setAddress(loadedClub?.address ?? '')
        }
      } catch (error) {
        if (isActive) {
          setLoadError(getApiErrorMessage(error, copy.loadFailed))
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [courtId, selectedClubSlug])

  const paymentChanges =
    savedPaymentMethods === null
      ? []
      : getPaymentMethodChanges(savedPaymentMethods, paymentDrafts)
  const detailsCourtDirty =
    draft !== null && baseline !== null && hasChangedField(draft, baseline, detailsFields)
  const bookingCourtDirty =
    draft !== null && baseline !== null && hasChangedField(draft, baseline, bookingFields)
  const addressDirty = club !== null && address.trim() !== (club.address ?? '').trim()
  const imageDirty = selectedImage !== null
  const sectionDirty: Record<SectionKey, boolean> = {
    details: detailsCourtDirty || addressDirty || imageDirty,
    hours: hoursDirty,
    booking: bookingCourtDirty || paymentChanges.length > 0,
  }
  const isDirty = sectionDirty.details || sectionDirty.hours || sectionDirty.booking

  useEffect(() => {
    if (!isDirty) {
      return
    }

    function warnBeforeLeaving(event: BeforeUnloadEvent): void {
      event.preventDefault()
    }

    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [isDirty])

  useEffect(() => {
    function updatePosition(): void {
      setBackRowTop(backLinkRef.current?.getBoundingClientRect().top ?? null)
    }

    updatePosition()
    window.addEventListener('scroll', updatePosition, { passive: true })
    window.addEventListener('resize', updatePosition)
    return () => {
      window.removeEventListener('scroll', updatePosition)
      window.removeEventListener('resize', updatePosition)
    }
  }, [])

  useEffect(() => {
    if (!justSaved) {
      return
    }
    const timer = window.setTimeout(() => setJustSaved(false), 2000)
    return () => window.clearTimeout(timer)
  }, [justSaved])

  function toggleSection(key: SectionKey): void {
    setOpenSections((current) => {
      const next = new Set(current)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  function openSectionsWith(keys: readonly SectionKey[]): void {
    if (keys.length === 0) {
      return
    }
    setOpenSections((current) => new Set([...current, ...keys]))
  }

  function updateDraft<K extends keyof CourtDraft>(key: K, value: CourtDraft[K]): void {
    setDraft((current) => (current ? { ...current, [key]: value } : current))
    if (key === 'name') {
      setFieldErrors((current) => ({ ...current, name: undefined }))
    } else if (key === 'minimumDeposit' || key === 'playerBookingEnabled') {
      setFieldErrors((current) => ({ ...current, deposit: undefined }))
    } else if (key === 'refundNoticeDays') {
      setFieldErrors((current) => ({ ...current, refund: undefined }))
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0] ?? null
    setSelectedImage(file ? { file, previewUrl: URL.createObjectURL(file) } : null)
  }

  function clearSelectedImage(): void {
    setSelectedImage(null)
    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  /** Opens the sections with errors and focuses the first bad field. */
  function revealErrors(keys: readonly SectionKey[], errors: FieldErrors): void {
    openSectionsWith(keys)
    const firstField = (['name', 'deposit', 'refund'] as const).find((key) => errors[key])
    window.requestAnimationFrame(() => {
      if (firstField) {
        document.getElementById(fieldIds[firstField])?.focus()
      } else if (keys.includes('hours')) {
        // The editor was hidden while validating; validate again to focus.
        hoursRef.current?.validate()
      }
    })
  }

  async function saveCourtFields(
    current: CourtDraft,
    failed: Partial<Record<SectionKey, string | true>>,
    apiFieldErrors: FieldErrors,
  ): Promise<void> {
    if (!court || !selectedClubSlug || !courtId || !(detailsCourtDirty || bookingCourtDirty)) {
      return
    }

    try {
      const saved = await updateCourt(selectedClubSlug, courtId, {
        name: current.name.trim(),
        sport_type: court.sport_type,
        minimum_deposit: current.minimumDeposit.trim(),
        cancellation_refund_notice_days: parseRefundDays(current.refundNoticeDays),
        slot_duration_minutes: court.slot_duration_minutes,
        is_active: court.is_active,
        requires_digital_payment_reference: current.requiresDigitalReference,
        player_booking_enabled: current.playerBookingEnabled,
        internal_hold_expiry_hours: Number(current.holdExpiryHours),
        players_count: current.playersCount,
        surface_type: current.surfaceType,
        description: current.description.trim(),
      })
      setCourt(saved)
      setBaseline(courtToDraft(saved))
      setDraft(courtToDraft(saved))
    } catch (error) {
      const message = getApiErrorMessage(error, copy.courtSaveFailed)
      const apiErrors = getApiFieldErrors(error)
      apiFieldErrors.name = getFirstFieldErrorMessage(apiErrors, 'name') ?? undefined
      apiFieldErrors.deposit =
        getFirstFieldErrorMessage(apiErrors, 'minimum_deposit') ?? undefined
      apiFieldErrors.refund =
        getFirstFieldErrorMessage(apiErrors, 'cancellation_refund_notice_days') ?? undefined
      if (detailsCourtDirty) {
        failed.details = message
      }
      if (bookingCourtDirty) {
        failed.booking = message
      }
      if (isApiClientError(error) && error.status === 403) {
        await refreshCurrentUser()
      }
    }
  }

  async function saveHours(failed: Partial<Record<SectionKey, string | true>>): Promise<void> {
    if (!hoursDirty) {
      return
    }
    // The editor shows its own field and request errors inline.
    const ok = (await hoursRef.current?.save()) ?? true
    if (!ok) {
      failed.hours = true
    }
  }

  async function saveAddress(failed: Partial<Record<SectionKey, string | true>>): Promise<void> {
    if (!club || !addressDirty) {
      return
    }
    try {
      const saved = await updateClub(club.id, { address: address.trim() })
      setClub(saved)
      setAddress(saved.address ?? '')
    } catch (error) {
      failed.details = getApiErrorMessage(error, copy.addressSaveFailed)
    }
  }

  async function saveImage(failed: Partial<Record<SectionKey, string | true>>): Promise<void> {
    if (!selectedImage || !selectedClubSlug || !courtId) {
      return
    }
    try {
      const saved = await replaceCourtPrimaryImage(selectedClubSlug, courtId, selectedImage.file)
      setCurrentImage(saved)
      setCurrentImageLoadFailed(false)
      clearSelectedImage()
    } catch (error) {
      failed.details = getCourtImageErrorMessage(error)
    }
  }

  async function savePaymentMethods(
    failed: Partial<Record<SectionKey, string | true>>,
  ): Promise<void> {
    if (!selectedClubSlug || !courtId || paymentChanges.length === 0) {
      return
    }
    try {
      for (const change of paymentChanges) {
        if (change.kind === 'create') {
          await createCourtPaymentMethod(selectedClubSlug, courtId, change.payload)
        } else {
          await deactivateCourtPaymentMethod(selectedClubSlug, courtId, change.id)
        }
      }
    } catch (error) {
      failed.booking = getApiErrorMessage(error, copy.paymentMethodsSaveFailed)
    }
    // Reload either way: the drafts stay as typed, so only what is still
    // different from the server remains unsaved.
    try {
      const methods = await listCourtPaymentMethods(selectedClubSlug, courtId)
      setSavedPaymentMethods(methods)
      if (!failed.booking) {
        setPaymentDrafts(buildPaymentMethodDrafts(methods))
      }
    } catch {
      failed.booking = failed.booking ?? copy.paymentMethodsSaveFailed
    }
  }

  async function handleSave(): Promise<void> {
    if (isSaving || !canEdit || !court || !draft || !isDirty) {
      return
    }

    const nextFieldErrors = validateCourtDraft(draft)
    const hoursValid = !hoursDirty || (hoursRef.current?.validate() ?? true)
    const invalid: SectionKey[] = []
    if (nextFieldErrors.name) {
      invalid.push('details')
    }
    if (!hoursValid) {
      invalid.push('hours')
    }
    if (nextFieldErrors.deposit || nextFieldErrors.refund) {
      invalid.push('booking')
    }

    setFieldErrors(nextFieldErrors)
    setSectionErrors(Object.fromEntries(invalid.map((key) => [key, true])))
    if (invalid.length > 0) {
      setSummary(copy.fixErrors)
      revealErrors(invalid, nextFieldErrors)
      return
    }

    setIsSaving(true)
    setSummary(null)
    const failed: Partial<Record<SectionKey, string | true>> = {}
    const apiFieldErrors: FieldErrors = {}

    // Backend keeps the deposit at or below the cheapest hour price. Lowering
    // the deposit goes first so cheaper hours are accepted; otherwise the
    // hours go first so a higher deposit fits the new prices.
    const lowersDeposit = Number(draft.minimumDeposit) < Number(court.minimum_deposit)
    if (lowersDeposit) {
      await saveCourtFields(draft, failed, apiFieldErrors)
      await saveHours(failed)
    } else {
      await saveHours(failed)
      await saveCourtFields(draft, failed, apiFieldErrors)
    }
    await saveAddress(failed)
    await saveImage(failed)
    await savePaymentMethods(failed)

    const failedKeys = Object.keys(failed) as SectionKey[]
    setFieldErrors(apiFieldErrors)
    setSectionErrors(failed)
    setIsSaving(false)

    if (failedKeys.length > 0) {
      setSummary(copy.partialSaveFailed)
      revealErrors(failedKeys, apiFieldErrors)
    } else {
      setJustSaved(true)
    }
  }

  /**
   * «تراجع»: puts every section back to what was last loaded or saved.
   * Nothing is sent; only the local edits are dropped.
   */
  function handleDiscard(): void {
    if (isSaving || baseline === null) {
      return
    }
    setDraft(baseline)
    setAddress(club?.address ?? '')
    setSelectedImage(null)
    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
    setPaymentDrafts(buildPaymentMethodDrafts(savedPaymentMethods))
    hoursRef.current?.discard()
    setFieldErrors({})
    setSectionErrors({})
    setSummary(null)
  }

  const imagePreviewUrl = selectedImage?.previewUrl ?? currentImage?.image.thumbnail_url ?? null
  const showSaved = justSaved && !isDirty
  const showSaveButton = canEdit && (isDirty || isSaving || justSaved)

  function sectionMessage(key: SectionKey) {
    const value = sectionErrors[key]
    return typeof value === 'string' ? (
      <p
        className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]"
        role="alert"
      >
        {value}
      </p>
    ) : null
  }

  return (
    <div className="space-y-4">
      {showSaveButton ? (
        <div
          className="fixed left-4 top-[calc(env(safe-area-inset-top,0px)+1rem)] z-40 flex items-center gap-2 sm:left-6"
          // Level with the back icon (the row's empty side, never over the
          // header title), then pinned to the top corner once it scrolls away.
          style={
            backRowTop === null
              ? undefined
              : {
                  top: `max(calc(env(safe-area-inset-top, 0px) + 1rem), ${backRowTop - 2}px)`,
                }
          }
        >
          {/* RTL: «تراجع» sits beside «حفظ», which keeps the corner (Rule 1). */}
          {isDirty || isSaving ? (
            <button
              aria-label={copy.discardLabel}
              className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-white bg-[var(--sloty-hold)] px-4 text-sm font-black text-amber-950 shadow-[0_8px_24px_rgba(180,83,9,0.35)] transition hover:bg-amber-400 focus:outline-none focus:ring-4 focus:ring-[var(--sloty-hold)]/40 disabled:opacity-60"
              data-testid="court-settings-discard"
              disabled={isSaving}
              onClick={handleDiscard}
              type="button"
            >
              <RotateCcw aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span>{copy.discard}</span>
            </button>
          ) : null}
          <button
            aria-label={showSaved ? copy.saved : copy.saveLabel}
            className={`inline-flex h-12 items-center gap-2 rounded-full border-2 px-5 text-sm font-black shadow-[0_8px_24px_rgba(6,78,59,0.35)] transition focus:outline-none focus:ring-4 focus:ring-[var(--sloty-primary)]/30 disabled:opacity-90 ${
              showSaved
                ? 'border-white bg-emerald-600 text-white'
                : 'sloty-green-surface-button border-white text-white hover:bg-[var(--sloty-primary-dark)]'
            }`}
            data-testid="court-settings-save"
            disabled={isSaving || !isDirty}
            onClick={() => void handleSave()}
            type="button"
          >
            {showSaved ? (
              <Check aria-hidden="true" className="h-5 w-5 shrink-0" />
            ) : (
              <Save aria-hidden="true" className="h-5 w-5 shrink-0" />
            )}
            <span>{isSaving ? copy.saving : showSaved ? copy.saved : copy.save}</span>
          </button>
        </div>
      ) : null}

      <Link
        aria-label={copy.back}
        ref={backLinkRef}
        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] text-[var(--sloty-text-primary)] shadow-xs transition hover:bg-[var(--sloty-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30"
        title={copy.back}
        to="/settings/courts"
      >
        <ArrowRight aria-hidden="true" className="h-5 w-5" />
      </Link>

      {isLoading ? (
        <AppCard>
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">{copy.loading}</p>
        </AppCard>
      ) : null}

      {loadError ? (
        <AppCard>
          <p className="text-sm font-bold text-[var(--sloty-danger)]">{loadError}</p>
        </AppCard>
      ) : null}

      {court && draft && !isLoading ? (
        <>
          {!canEdit ? (
            <p className="rounded-xl bg-[var(--sloty-bg)] px-3 py-2 text-sm font-bold text-[var(--sloty-text-muted)]">
              {copy.readOnly}
            </p>
          ) : null}

          {summary ? (
            <p
              className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]"
              role="alert"
            >
              {summary}
            </p>
          ) : null}

          <AppCollapsibleSection
            hasChanges={sectionDirty.details}
            hasError={Boolean(sectionErrors.details) || Boolean(fieldErrors.name)}
            isOpen={openSections.has('details')}
            onToggle={() => toggleSection('details')}
            title={copy.sections.details}
          >
            {sectionMessage('details')}
            <fieldset className="min-w-0 space-y-5" disabled={isSaving || !canEdit}>
              <div className="space-y-3">
                <p className="text-sm font-bold text-[var(--sloty-text-primary)]">{copy.image}</p>
                {imagePreviewUrl ? (
                  <img
                    alt={copy.imageAlt}
                    className="aspect-video w-full max-w-md rounded-xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] object-cover"
                    src={imagePreviewUrl}
                  />
                ) : (
                  <div className="flex aspect-video w-full max-w-md items-center justify-center rounded-xl border border-dashed border-[var(--sloty-border)] bg-[var(--sloty-bg)] text-sm font-bold text-[var(--sloty-text-muted)]">
                    {currentImageLoadFailed ? copy.imageLoadFailed : copy.noImage}
                  </div>
                )}
                {canEditImage ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] px-4 text-sm font-bold text-[var(--sloty-text-primary)] transition hover:bg-[var(--sloty-bg)] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
                      htmlFor="court-settings-image"
                    >
                      {imagePreviewUrl ? copy.changeImage : copy.chooseImage}
                    </label>
                    <input
                      accept="image/*"
                      className="sr-only"
                      id="court-settings-image"
                      onChange={handleImageChange}
                      ref={imageInputRef}
                      type="file"
                    />
                    {selectedImage ? (
                      <button
                        className="min-h-11 rounded-xl px-3 text-sm font-bold text-[var(--sloty-text-muted)] underline-offset-4 hover:underline"
                        onClick={clearSelectedImage}
                        type="button"
                      >
                        {copy.undoImage}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                <FormField
                  error={Boolean(fieldErrors.name)}
                  errorMessage={fieldErrors.name}
                  htmlFor={fieldIds.name}
                  label={copy.name}
                >
                  <input
                    aria-invalid={Boolean(fieldErrors.name)}
                    className={`${inputClassName} ${borderClass(Boolean(fieldErrors.name))}`}
                    id={fieldIds.name}
                    maxLength={150}
                    onChange={(event) => updateDraft('name', event.target.value)}
                    value={draft.name}
                  />
                </FormField>

                <div className="space-y-2">
                  <FormField htmlFor="court-settings-address" label={copy.address}>
                    <input
                      className={`${inputClassName} ${borderClass(false)}`}
                      disabled={club === null}
                      id="court-settings-address"
                      onChange={(event) => setAddress(event.target.value)}
                      value={address}
                    />
                  </FormField>
                  <p className="text-xs font-semibold text-[var(--sloty-text-muted)]">
                    {club === null ? copy.addressLoadFailed : copy.addressHelper}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p
                  className="text-sm font-bold text-[var(--sloty-text-primary)]"
                  id="court-settings-players-label"
                >
                  {copy.playersCount}
                </p>
                <div
                  aria-labelledby="court-settings-players-label"
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                >
                  {[
                    ...copy.playersOptions,
                    ...(copy.playersOptions.some((option) => option.value === draft.playersCount)
                      ? []
                      : [{ value: draft.playersCount, label: copy.playersCustom(draft.playersCount) }]),
                  ].map((option) => {
                    const isSelected = option.value === draft.playersCount
                    return (
                      <button
                        aria-checked={isSelected}
                        className={`min-h-11 min-w-20 rounded-xl border px-4 text-sm font-black transition ${
                          isSelected
                            ? 'border-[var(--sloty-primary)] bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                            : 'border-[var(--sloty-border)] bg-[var(--sloty-surface)] text-[var(--sloty-text-primary)] hover:bg-[var(--sloty-bg)]'
                        }`}
                        key={option.value}
                        onClick={() => updateDraft('playersCount', option.value)}
                        role="radio"
                        type="button"
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p
                  className="text-sm font-bold text-[var(--sloty-text-primary)]"
                  id="court-settings-surface-label"
                >
                  {copy.surfaceType}
                </p>
                <div
                  aria-labelledby="court-settings-surface-label"
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                >
                  {courtSurfaceTypes.map((surface) => {
                    const isSelected = surface === draft.surfaceType
                    return (
                      <button
                        aria-checked={isSelected}
                        className={`min-h-11 rounded-xl border px-4 text-sm font-black transition ${
                          isSelected
                            ? 'border-[var(--sloty-primary)] bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                            : 'border-[var(--sloty-border)] bg-[var(--sloty-surface)] text-[var(--sloty-text-primary)] hover:bg-[var(--sloty-bg)]'
                        }`}
                        key={surface}
                        onClick={() => updateDraft('surfaceType', surface)}
                        role="radio"
                        type="button"
                      >
                        {courtSurfaceLabels[surface]}
                      </button>
                    )
                  })}
                </div>
              </div>

              <FormField htmlFor="court-settings-description" label={copy.description}>
                <textarea
                  className={`${inputClassName} ${borderClass(false)} h-auto min-h-24 py-3`}
                  id="court-settings-description"
                  onChange={(event) => updateDraft('description', event.target.value)}
                  placeholder={copy.descriptionPlaceholder}
                  rows={3}
                  value={draft.description}
                />
              </FormField>
            </fieldset>
          </AppCollapsibleSection>

          <AppCollapsibleSection
            hasChanges={sectionDirty.hours}
            hasError={Boolean(sectionErrors.hours)}
            isOpen={openSections.has('hours')}
            onToggle={() => toggleSection('hours')}
            title={copy.sections.hours}
          >
            <CourtWorkingHoursSection
              canEdit={canEditHours}
              clubSlug={selectedClubSlug ?? undefined}
              courtId={courtId}
              embedded
              isCreateMode={false}
              onDirtyChange={setHoursDirty}
              ref={hoursRef}
              slotDurationMinutes={court.slot_duration_minutes}
            />
          </AppCollapsibleSection>

          <AppCollapsibleSection
            hasChanges={sectionDirty.booking}
            hasError={
              Boolean(sectionErrors.booking) ||
              Boolean(fieldErrors.deposit) ||
              Boolean(fieldErrors.refund)
            }
            isOpen={openSections.has('booking')}
            onToggle={() => toggleSection('booking')}
            title={copy.sections.booking}
          >
            {sectionMessage('booking')}
            <fieldset className="min-w-0 space-y-5" disabled={isSaving || !canEdit}>
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label
                    className={`block text-sm font-bold ${
                      fieldErrors.deposit
                        ? 'text-[var(--sloty-danger)]'
                        : 'text-[var(--sloty-text-primary)]'
                    }`}
                    htmlFor={fieldIds.deposit}
                  >
                    {copy.deposit}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      aria-invalid={Boolean(fieldErrors.deposit)}
                      className={`${inputClassName} ${borderClass(Boolean(fieldErrors.deposit))} flex-1`}
                      id={fieldIds.deposit}
                      inputMode="decimal"
                      onChange={(event) => updateDraft('minimumDeposit', event.target.value)}
                      value={draft.minimumDeposit}
                    />
                    <span className="shrink-0 text-sm font-bold text-[var(--sloty-text-muted)]">
                      {copy.currency}
                    </span>
                  </div>
                  {fieldErrors.deposit ? (
                    <p className="text-xs font-bold text-[var(--sloty-danger)]">
                      {fieldErrors.deposit}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <AppSelect
                    disabled={isSaving || !canEdit}
                    label={copy.holdExpiry}
                    onChange={(value) => updateDraft('holdExpiryHours', value)}
                    options={[...copy.holdExpiryOptions]}
                    value={draft.holdExpiryHours}
                  />
                  <p className="text-xs font-semibold text-[var(--sloty-text-muted)]">
                    {copy.holdExpiryHelper}
                  </p>
                </div>

                <div className="space-y-2">
                  <FormField
                    error={Boolean(fieldErrors.refund)}
                    errorMessage={fieldErrors.refund}
                    htmlFor={fieldIds.refund}
                    label={copy.refundDays}
                  >
                    <input
                      aria-invalid={Boolean(fieldErrors.refund)}
                      className={`${inputClassName} ${borderClass(Boolean(fieldErrors.refund))}`}
                      id={fieldIds.refund}
                      inputMode="numeric"
                      max="30"
                      min="0"
                      onChange={(event) => updateDraft('refundNoticeDays', event.target.value)}
                      type="number"
                      value={draft.refundNoticeDays}
                    />
                  </FormField>
                  {fieldErrors.refund ? null : (
                    <p className="text-xs font-semibold text-[var(--sloty-text-muted)]">
                      {getRefundHelper(draft.refundNoticeDays)}
                    </p>
                  )}
                </div>

                <label className="flex min-h-11 items-center gap-3 text-sm font-bold text-[var(--sloty-text-primary)] md:self-end">
                  <input
                    checked={draft.requiresDigitalReference}
                    className="h-5 w-5 shrink-0 accent-[var(--sloty-primary)]"
                    onChange={(event) =>
                      updateDraft('requiresDigitalReference', event.target.checked)
                    }
                    type="checkbox"
                  />
                  {settingsCopy.requireDigitalPaymentReference}
                </label>
              </div>

              <hr className="border-[var(--sloty-border)]" />

              <PlayerBookingSettings
                disabled={isSaving || !canEdit}
                enabled={draft.playerBookingEnabled}
                minimumDeposit={draft.minimumDeposit}
                onEnabledChange={(enabled) => updateDraft('playerBookingEnabled', enabled)}
                paymentMethods={paymentDrafts}
              />

              <CourtPaymentMethodsSection
                drafts={paymentDrafts}
                loadFailed={savedPaymentMethods === null}
                onChange={(type, value) =>
                  setPaymentDrafts((current) => ({ ...current, [type]: value }))
                }
              />
            </fieldset>
          </AppCollapsibleSection>
        </>
      ) : null}
    </div>
  )
}
