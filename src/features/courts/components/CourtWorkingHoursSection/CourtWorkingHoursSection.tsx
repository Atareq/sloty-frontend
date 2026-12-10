import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react'
import { useNavigate } from 'react-router'
import { CheckCheck, Copy, Moon } from 'lucide-react'
import {
  getApiErrorMessage,
  getApiFieldErrors,
  getFirstFieldErrorMessage,
  isApiClientError,
} from '../../../../core/api/apiError.helpers'
import { useAuth } from '../../../../core/auth/useAuth'
import { AppButton } from '../../../../shared/components/AppButton/AppButton'
import { AppCard } from '../../../../shared/components/AppCard/AppCard'
import { AppSelect } from '../../../../shared/components/AppSelect/AppSelect'
import { AppSuccessNotice } from '../../../../shared/components/AppSuccessNotice/AppSuccessNotice'
import { settingsCopy } from '../../../../shared/copy/appCopy'
import { stripZeroDecimals } from '../../../../shared/utils/money'
import {
  PricingPeriodsEditor,
  type PricingPeriodDraft,
} from '../PricingPeriodsEditor/PricingPeriodsEditor'
import {
  getCourtWorkingHours,
  saveCourtWorkingHours,
} from '../../courtWorkingHoursApi'
import type {
  CourtWorkingDay,
  CourtWorkingDayPayload,
  CourtWeekday,
} from '../../courtWorkingHours.types'
import {
  doPricingPeriodsOverlap,
  getWeekdayLabel,
  getWeekdayShortLabel,
  isPricingPeriodAlignedToSlotDuration,
  isTimeRangeOrdered,
  normalizeTimeString,
  sortPeriodsByStartTime,
  toApiTimeString,
  weekdays,
} from './courtWorkingHours.helpers'

interface WorkingDayDraft {
  weekday: CourtWeekday
  pricing_periods: PricingPeriodDraft[]
}

/**
 * Imperative handle for `embedded` mode: the owning page has one save button
 * for several sections and asks this editor to validate/save its part.
 */
export interface CourtWorkingHoursSectionHandle {
  /** Shows field errors and focuses the first one. True when valid. */
  validate: () => boolean
  /**
   * Saves the week when it changed. True when saved or nothing to save;
   * false when invalid or the request failed (errors are shown inline).
   */
  save: () => Promise<boolean>
  /** Puts the week back to the last loaded/saved hours and clears errors. */
  discard: () => void
}

export interface CourtWorkingHoursSectionProps {
  clubSlug?: string
  courtId?: string
  isCreateMode: boolean
  canEdit?: boolean
  slotDurationMinutes?: number
  onBack?: () => void
  /**
   * Render inside another page's section: no card, title, back button or
   * save buttons. «طبّق على كل الأيام» only changes the draft; the page saves
   * through `ref` (`CourtWorkingHoursSectionHandle`).
   */
  embedded?: boolean
  /** Called when the week differs (or stops differing) from the saved one. */
  onDirtyChange?: (isDirty: boolean) => void
  ref?: Ref<CourtWorkingHoursSectionHandle>
}

let nextLocalId = 0

function createLocalId(prefix = 'period'): string {
  nextLocalId += 1

  return `${prefix}-${Date.now()}-${nextLocalId}`
}

function createPricingPeriodDraft(
  index: number,
  startsAt = '',
  endsAt = '',
  price = '',
): PricingPeriodDraft {
  return {
    localId: createLocalId(`period-${index}`),
    starts_at: startsAt ? normalizeTimeString(startsAt) : '',
    ends_at: endsAt ? normalizeTimeString(endsAt) : '',
    price,
  }
}

function createClosedDayDraft(weekday: CourtWeekday): WorkingDayDraft {
  return {
    weekday,
    pricing_periods: [],
  }
}

function createInitialDrafts(): Record<CourtWeekday, WorkingDayDraft> {
  return weekdays.reduce(
    (drafts, weekday) => ({
      ...drafts,
      [weekday]: createClosedDayDraft(weekday),
    }),
    {} as Record<CourtWeekday, WorkingDayDraft>,
  )
}

function clonePeriods(
  periods: PricingPeriodDraft[],
): PricingPeriodDraft[] {
  return periods.map((period, index) =>
    createPricingPeriodDraft(
      index,
      period.starts_at,
      period.ends_at,
      period.price,
    ),
  )
}

function draftFromRecord(record: CourtWorkingDay): WorkingDayDraft {
  return {
    weekday: record.weekday,
    pricing_periods: sortPeriodsByStartTime(
      record.pricing_periods.map((period, index) =>
        createPricingPeriodDraft(
          index,
          period.starts_at,
          period.ends_at,
          stripZeroDecimals(period.price),
        ),
      ),
    ),
  }
}

function buildDraftsFromRecords(
  records: CourtWorkingDay[],
): Record<CourtWeekday, WorkingDayDraft> {
  const nextDrafts = createInitialDrafts()

  records.forEach((record) => {
    nextDrafts[record.weekday] = draftFromRecord(record)
  })

  return nextDrafts
}

interface DayValidationResult {
  dayMessage: string | null
  periodErrors: Record<string, string>
}

function getDayValidationResult(
  draft: WorkingDayDraft,
  slotDurationMinutes?: number,
): DayValidationResult {
  const periodErrors: Record<string, string> = {}

  if (draft.pricing_periods.length === 0) {
    return { dayMessage: null, periodErrors }
  }

  for (const period of draft.pricing_periods) {
    if (!period.starts_at || !period.ends_at) {
      periodErrors[period.localId] = 'وقت بداية ونهاية فترة العمل مطلوبان'
      continue
    }

    if (!period.price) {
      periodErrors[period.localId] = 'السعر مطلوب'
      continue
    }

    const numericPrice = Number(period.price)

    if (!Number.isFinite(numericPrice)) {
      periodErrors[period.localId] = 'السعر يجب أن يكون رقمًا'
      continue
    }

    if (numericPrice < 0) {
      periodErrors[period.localId] = 'السعر لا يمكن أن يكون أقل من صفر'
      continue
    }

    if (!isTimeRangeOrdered(period)) {
      periodErrors[period.localId] =
        'وقت نهاية فترة العمل يجب أن يكون بعد وقت البداية'
      continue
    }

    if (!isPricingPeriodAlignedToSlotDuration(period, slotDurationMinutes)) {
      periodErrors[period.localId] =
        'يجب أن تتوافق حدود فترات العمل والأسعار مع مدة الحجز'
    }
  }

  if (Object.keys(periodErrors).length > 0) {
    return { dayMessage: null, periodErrors }
  }

  if (doPricingPeriodsOverlap(draft.pricing_periods)) {
    return {
      dayMessage: 'لا يمكن أن تتداخل فترات العمل والأسعار.',
      periodErrors,
    }
  }

  return { dayMessage: null, periodErrors }
}

function buildDayPayload(draft: WorkingDayDraft): CourtWorkingDayPayload {
  return {
    weekday: draft.weekday,
    pricing_periods: sortPeriodsByStartTime(draft.pricing_periods).map(
      (period) => ({
        starts_at: toApiTimeString(period.starts_at),
        ends_at: toApiTimeString(period.ends_at),
        price: period.price,
      }),
    ),
  }
}

/** The week as the API payload; also the dirty-check snapshot. */
function snapshotPayload(
  drafts: Record<CourtWeekday, WorkingDayDraft>,
): CourtWorkingDayPayload[] {
  return weekdays.map((weekday) => buildDayPayload(drafts[weekday]))
}

/**
 * Modernized court weekly work-and-pricing setup for one selected court.
 *
 * Each period defines both availability and price. Empty days are closed, and
 * backend slot generation remains the source of availability and slot prices.
 */
export function CourtWorkingHoursSection({
  clubSlug,
  courtId,
  canEdit = true,
  isCreateMode,
  slotDurationMinutes,
  onBack,
  embedded = false,
  onDirtyChange,
  ref,
}: CourtWorkingHoursSectionProps) {
  const navigate = useNavigate()
  const { refreshCurrentUser } = useAuth()
  const numericCourtId = Number(courtId)
  const canLoadWorkingHours =
    Boolean(clubSlug && courtId) && Number.isFinite(numericCourtId)
  const dayEditorRef = useRef<HTMLDivElement>(null)
  const [selectedWeekday, setSelectedWeekday] = useState<CourtWeekday>(0)
  const [drafts, setDrafts] =
    useState<Record<CourtWeekday, WorkingDayDraft>>(createInitialDrafts)
  const [isLoading, setIsLoading] = useState(canLoadWorkingHours && !isCreateMode)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(
    canLoadWorkingHours || isCreateMode ? null : 'رابط الملعب غير صحيح',
  )
  const [rowErrors, setRowErrors] = useState<
    Partial<Record<CourtWeekday, string>>
  >({})
  const [periodErrors, setPeriodErrors] = useState<
    Partial<Record<CourtWeekday, Record<string, string>>>
  >({})
  const [successToast, setSuccessToast] = useState<string | null>(null)
  /**
   * True after the user has successfully applied the current day's schedule
   * to all other weekdays. Drives the inline completion badge on the action
   * button. Resets automatically when the user edits any working-hours field
   * (via `resetMessages`, already called inside `updateDraft`).
   */
  const [appliedToWeek, setAppliedToWeek] = useState(false)

  const weeklyPayload = useMemo(
    () => weekdays.map((weekday) => buildDayPayload(drafts[weekday])),
    [drafts],
  )
  /** JSON of the last loaded/saved week; `null` until the first load. */
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(
    isCreateMode ? JSON.stringify(weeklyPayload) : null,
  )
  /** The last loaded/saved week, for «تراجع». `null` until the first load. */
  const [savedDrafts, setSavedDrafts] = useState<Record<
    CourtWeekday,
    WorkingDayDraft
  > | null>(null)
  const isDirty =
    savedSnapshot !== null && JSON.stringify(weeklyPayload) !== savedSnapshot
  const onDirtyChangeRef = useRef(onDirtyChange)

  useEffect(() => {
    onDirtyChangeRef.current = onDirtyChange
  }, [onDirtyChange])

  useEffect(() => {
    onDirtyChangeRef.current?.(isDirty)
  }, [isDirty])

  useEffect(() => {
    if (isCreateMode || !canLoadWorkingHours || !clubSlug) {
      return
    }

    let isActive = true
    const currentClubSlug = clubSlug
    const currentCourtId = numericCourtId

    async function loadWorkingHours(): Promise<void> {
      setIsLoading(true)
      setError(null)

      try {
        const response = await getCourtWorkingHours(
          currentClubSlug,
          currentCourtId,
        )

        if (isActive) {
          const nextDrafts = buildDraftsFromRecords(response.working_hours)

          setDrafts(nextDrafts)
          setSavedDrafts(nextDrafts)
          setSavedSnapshot(JSON.stringify(snapshotPayload(nextDrafts)))
        }
      } catch (error) {
        if (isActive) {
          setError(getApiErrorMessage(error, 'تعذر تحميل فترات العمل والأسعار'))
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadWorkingHours()

    return () => {
      isActive = false
    }
  }, [canLoadWorkingHours, clubSlug, isCreateMode, numericCourtId])

  function resetMessages(): void {
    setError(null)
    setSuccessToast(null)
    setAppliedToWeek(false)
  }

  function updateDraft(
    weekday: CourtWeekday,
    nextDraft: Partial<WorkingDayDraft>,
  ): void {
    setDrafts((currentDrafts) => ({
      ...currentDrafts,
      [weekday]: {
        ...currentDrafts[weekday],
        ...nextDraft,
      },
    }))
    setRowErrors((currentErrors) => ({
      ...currentErrors,
      [weekday]: undefined,
    }))
    setPeriodErrors((currentErrors) => ({
      ...currentErrors,
      [weekday]: undefined,
    }))
    resetMessages()
  }

  function openDay(weekday: CourtWeekday): void {
    updateDraft(weekday, {
      pricing_periods: [createPricingPeriodDraft(0)],
    })
  }

  function closeDay(weekday: CourtWeekday): void {
    updateDraft(weekday, {
      pricing_periods: [],
    })
  }

  function addPricingPeriod(weekday: CourtWeekday): void {
    const draft = drafts[weekday]
    const sortedPeriods = sortPeriodsByStartTime(draft.pricing_periods)
    const lastPeriod = sortedPeriods[sortedPeriods.length - 1]

    const defaultStartsAt =
      lastPeriod?.ends_at && normalizeTimeString(lastPeriod.ends_at) !== '00:00'
        ? lastPeriod.ends_at
        : ''

    updateDraft(weekday, {
      pricing_periods: [
        ...draft.pricing_periods,
        createPricingPeriodDraft(
          draft.pricing_periods.length,
          defaultStartsAt,
        ),
      ],
    })
  }

  function updatePricingPeriod(
    weekday: CourtWeekday,
    localId: string,
    nextPeriod: Partial<Omit<PricingPeriodDraft, 'localId'>>,
  ): void {
    updateDraft(weekday, {
      pricing_periods: drafts[weekday].pricing_periods.map((period) =>
        period.localId === localId
          ? {
              ...period,
              ...nextPeriod,
              ...(nextPeriod.starts_at !== undefined
                ? { starts_at: normalizeTimeString(nextPeriod.starts_at) }
                : {}),
              ...(nextPeriod.ends_at !== undefined
                ? { ends_at: normalizeTimeString(nextPeriod.ends_at) }
                : {}),
            }
          : period,
      ),
    })
  }

  function removePricingPeriod(weekday: CourtWeekday, localId: string): void {
    updateDraft(weekday, {
      pricing_periods: drafts[weekday].pricing_periods.filter(
        (period) => period.localId !== localId,
      ),
    })
  }

  function applySelectedDayToAll(): void {
    const sourceDraft = drafts[selectedWeekday]

    setDrafts(
      weekdays.reduce(
        (acc, weekday) => ({
          ...acc,
          [weekday]: {
            weekday,
            pricing_periods: clonePeriods(sourceDraft.pricing_periods),
          },
        }),
        {} as Record<CourtWeekday, WorkingDayDraft>,
      ),
    )
    setRowErrors({})
    setPeriodErrors({})
    resetMessages()
    setAppliedToWeek(true)
  }

  async function handleSaveAndApplyToRest(): Promise<void> {
    if (!clubSlug || !canLoadWorkingHours) {
      setError('رابط الملعب غير صحيح')
      return
    }

    if (!canEdit || isSaving) {
      return
    }

    const sourceDraft = drafts[selectedWeekday]
    const nextDrafts: Record<CourtWeekday, WorkingDayDraft> = weekdays.reduce(
      (acc, weekday) => {
        return {
          ...acc,
          [weekday]: {
            weekday,
            pricing_periods: clonePeriods(sourceDraft.pricing_periods),
          },
        }
      },
      {} as Record<CourtWeekday, WorkingDayDraft>,
    )

    const succeeded = await handleSave(nextDrafts, 'تم الحفظ والتطبيق بنجاح')

    if (succeeded) {
      setAppliedToWeek(true)
    }
  }

  function handleBack(): void {
    if (onBack) {
      onBack()
    } else {
      navigate(-1)
    }
  }

  async function handleSave(
    overrideDrafts?: Record<CourtWeekday, WorkingDayDraft>,
    successMessage = 'تم الحفظ بنجاح',
  ): Promise<boolean> {
    if (!clubSlug || !canLoadWorkingHours) {
      setError('رابط الملعب غير صحيح')
      return false
    }

    if (!canEdit) {
      setError('ليس لديك صلاحية تعديل فترات العمل والأسعار.')
      return false
    }

    const currentDrafts = overrideDrafts ?? drafts

    if (!validateDrafts(currentDrafts)) {
      return false
    }

    return persistDrafts(currentDrafts, successMessage, Boolean(overrideDrafts))
  }

  function validateDrafts(
    currentDrafts: Record<CourtWeekday, WorkingDayDraft>,
  ): boolean {
    const nextErrors = weekdays.reduce(
      (errors, weekday) => {
        const { dayMessage } = getDayValidationResult(
          currentDrafts[weekday],
          slotDurationMinutes,
        )

        return dayMessage
          ? {
              ...errors,
              [weekday]: dayMessage,
            }
          : errors
      },
      {} as Partial<Record<CourtWeekday, string>>,
    )
    const nextPeriodErrors = weekdays.reduce(
      (errors, weekday) => {
        const { periodErrors } = getDayValidationResult(
          currentDrafts[weekday],
          slotDurationMinutes,
        )

        return Object.keys(periodErrors).length > 0
          ? {
              ...errors,
              [weekday]: periodErrors,
            }
          : errors
      },
      {} as Partial<Record<CourtWeekday, Record<string, string>>>,
    )
    const firstErrorWeekday = weekdays.find(
      (weekday) => nextErrors[weekday] || nextPeriodErrors[weekday],
    )

    if (firstErrorWeekday !== undefined) {
      setSelectedWeekday(firstErrorWeekday)
      setRowErrors(nextErrors)
      setPeriodErrors(nextPeriodErrors)
      setError(settingsCopy.workingHoursSaveSummary)
      setSuccessToast(null)
      window.requestAnimationFrame(() => {
        dayEditorRef.current?.scrollIntoView?.({
          block: 'nearest',
          behavior: 'smooth',
        })

        const firstInvalidPeriodId = Object.keys(
          nextPeriodErrors[firstErrorWeekday] ?? {},
        )[0]
        const firstInvalidMessage =
          nextPeriodErrors[firstErrorWeekday]?.[firstInvalidPeriodId] ?? ''

        if (!firstInvalidPeriodId) {
          return
        }

        const startsField = document.getElementById(
          `working-hours-period-${firstInvalidPeriodId}-starts`,
        )
        const endsField = document.getElementById(
          `working-hours-period-${firstInvalidPeriodId}-ends`,
        )
        const priceField = document.getElementById(
          `working-hours-period-${firstInvalidPeriodId}-price`,
        )
        const field = firstInvalidMessage.includes('سعر')
          ? priceField
          : firstInvalidMessage.includes('نهاية') ||
              firstInvalidMessage ===
                'وقت نهاية فترة العمل يجب أن يكون بعد وقت البداية'
            ? endsField
            : startsField ?? priceField ?? endsField

        field?.focus()
      })
      return false
    }

    return true
  }

  async function persistDrafts(
    currentDrafts: Record<CourtWeekday, WorkingDayDraft>,
    successMessage: string,
    isOverride: boolean,
  ): Promise<boolean> {
    if (!clubSlug) {
      return false
    }

    setIsSaving(true)
    setError(null)
    setRowErrors({})
    setPeriodErrors({})
    setSuccessToast(null)

    const payloadToSave = isOverride
      ? weekdays.map((weekday) => buildDayPayload(currentDrafts[weekday]))
      : weeklyPayload

    try {
      const response = await saveCourtWorkingHours(clubSlug, numericCourtId, {
        working_hours: payloadToSave,
      })
      const nextDrafts = buildDraftsFromRecords(response.working_hours)

      setDrafts(nextDrafts)
      setSavedDrafts(nextDrafts)
      setSavedSnapshot(JSON.stringify(snapshotPayload(nextDrafts)))
      if (!embedded) {
        setSuccessToast(successMessage)
      }
      return true
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error)
      const backendFieldMessage =
        getFirstFieldErrorMessage(fieldErrors, 'working_hours') ??
        getFirstFieldErrorMessage(fieldErrors, 'pricing_periods')

      setError(
        backendFieldMessage ??
          getApiErrorMessage(error, 'تعذر حفظ فترات العمل والأسعار'),
      )

      if (isApiClientError(error) && error.status === 403) {
        await refreshCurrentUser()
      }
      return false
    } finally {
      setIsSaving(false)
    }
  }

  useImperativeHandle(
    ref,
    () => ({
      validate: () => validateDrafts(drafts),
      save: async () => {
        if (!isDirty) {
          return true
        }
        if (!canEdit || !canLoadWorkingHours) {
          return false
        }
        if (!validateDrafts(drafts)) {
          return false
        }
        return persistDrafts(drafts, '', false)
      },
      discard: () => {
        if (savedDrafts === null) {
          return
        }
        setDrafts(savedDrafts)
        setRowErrors({})
        setPeriodErrors({})
        resetMessages()
      },
    }),
  )

  if (isCreateMode) {
    return (
      <AppCard>
        <p className="text-sm font-semibold text-[var(--sloty-text-primary)]">
          يمكن ضبط فترات العمل والأسعار بعد إنشاء الملعب
        </p>
      </AppCard>
    )
  }

  const Wrapper = embedded ? 'div' : AppCard

  return (
    <Wrapper className="space-y-5">
      {/* Header & Description */}
      {embedded ? null : (
        <div className="space-y-1">
          <h2 className="text-lg font-black text-[var(--sloty-text-primary)]">
            فترات العمل والأسعار
          </h2>
          <p className="text-sm leading-6 text-[var(--sloty-text-muted)]">
            اختار اليوم، وبعدها حدد الفترات اللي الملعب بيكون متاح فيها للحجز.
          </p>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-[var(--sloty-text-muted)]">
          جاري تحميل فترات العمل والأسعار...
        </p>
      ) : null}

      {error ? (
        <p className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-semibold text-[var(--sloty-danger)]">
          {error}
        </p>
      ) : null}

      {successToast ? (
        <AppSuccessNotice
          message={successToast}
          onDismiss={() => setSuccessToast(null)}
        />
      ) : null}

      {!canEdit ? (
        <p className="rounded-xl bg-[var(--sloty-bg)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]">
          ليس لديك صلاحية تعديل فترات العمل والأسعار.
        </p>
      ) : null}

      {/* Week Selector: Dual-tier with Segmented Pills & Dropdown */}
      <div className="space-y-3">
        {embedded ? null : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-xs font-bold text-[var(--sloty-text-muted)]">
                أيام الأسبوع
              </span>
              <p className="text-xs text-[var(--sloty-text-muted)]">
                اختر اليوم لتعديل فترات العمل والأسعار الخاصة به
              </p>
            </div>
          </div>
        )}

        {/* 7-Day Responsive Segmented Strip */}
        <div
          aria-label="أيام الأسبوع"
          className="grid grid-cols-7 gap-1.5 rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] p-1.5"
          role="tablist"
        >
          {weekdays.map((weekday) => {
            const isSelected = weekday === selectedWeekday
            const dayDraft = drafts[weekday]
            const isClosed = dayDraft.pricing_periods.length === 0
            const hasError = Boolean(
              rowErrors[weekday] ||
                (periodErrors[weekday] &&
                  Object.keys(periodErrors[weekday] ?? {}).length > 0),
            )

            return (
              <button
                aria-label={getWeekdayLabel(weekday)}
                aria-selected={isSelected}
                className={[
                  'group relative flex flex-col items-center justify-center rounded-xl py-2 px-1 text-center transition focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)] focus:ring-offset-2',
                  isSelected
                    ? 'sloty-green-surface-button border border-transparent text-white shadow-sm hover:bg-[var(--sloty-primary-dark)] font-black'
                    : 'border border-[var(--sloty-border)] bg-[var(--sloty-surface)] text-[var(--sloty-text-primary)] hover:border-[var(--sloty-primary)] font-bold',
                  hasError ? 'ring-2 ring-[var(--sloty-danger)]' : '',
                ].join(' ')}
                key={weekday}
                onClick={() => setSelectedWeekday(weekday)}
                role="tab"
                type="button"
              >
                <span className="text-xs sm:text-sm leading-none">
                  {getWeekdayShortLabel(weekday)}
                </span>
                <span className="mt-1.5 flex items-center gap-1">
                  <span
                    className={[
                      'h-1.5 w-1.5 rounded-full',
                      hasError
                        ? 'bg-[var(--sloty-danger)]'
                        : isSelected
                          ? isClosed
                            ? 'bg-white/40'
                            : 'bg-emerald-300'
                          : isClosed
                            ? 'bg-slate-300'
                            : 'bg-[var(--sloty-primary)]',
                    ].join(' ')}
                  />
                  <span
                    className={[
                      'text-[10px] leading-none',
                      isSelected
                        ? 'text-white/90'
                        : 'text-[var(--sloty-text-muted)]',
                    ].join(' ')}
                  >
                    {isClosed ? 'مغلق' : `${dayDraft.pricing_periods.length}`}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Dropdown selector for direct accessible selection (admin form);
            the embedded settings view keeps only the day strip. */}
        <div hidden={embedded}>
          <AppSelect
            label="اليوم"
            onChange={(value) => setSelectedWeekday(Number(value) as CourtWeekday)}
            options={weekdays.map((weekday) => ({
              value: String(weekday),
              label: getWeekdayLabel(weekday),
            }))}
            value={String(selectedWeekday)}
          />
        </div>
      </div>

      {/* Modern Day Card */}
      {(() => {
        const draft = drafts[selectedWeekday]
        const isClosed = draft.pricing_periods.length === 0

        return (
          <div
            className="overflow-hidden rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] shadow-2xs transition-all"
            ref={dayEditorRef}
          >
            {/* Day Card Header */}
            <div className="flex flex-col gap-3 border-b border-[var(--sloty-border)] bg-[var(--sloty-bg)]/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <span className="block text-base font-black text-[var(--sloty-text-primary)] sm:text-lg">
                  {getWeekdayLabel(selectedWeekday)}
                </span>
                <span
                  className={[
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-black',
                    isClosed
                      ? 'border-slate-200 bg-slate-100 text-slate-700'
                      : 'border-emerald-200 bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'h-1.5 w-1.5 rounded-full',
                      isClosed ? 'bg-slate-400' : 'bg-emerald-500',
                    ].join(' ')}
                  />
                  {isClosed ? 'مغلق' : 'مفتوح'}
                </span>
                {rowErrors[selectedWeekday] ? (
                  <span className="mt-1 block text-xs font-bold text-[var(--sloty-danger)]">
                    {rowErrors[selectedWeekday]}
                  </span>
                ) : null}
              </div>

              <div>
                {isClosed ? (
                  <AppButton
                    disabled={!canEdit}
                    onClick={() => openDay(selectedWeekday)}
                    type="button"
                    variant="secondary"
                  >
                    فتح اليوم
                  </AppButton>
                ) : (
                  <AppButton
                    disabled={!canEdit}
                    onClick={() => closeDay(selectedWeekday)}
                    type="button"
                    variant="secondary"
                  >
                    إغلاق اليوم
                  </AppButton>
                )}
              </div>
            </div>

            {/* Day Card Content */}
            <div className="p-4 sm:p-5">
              {isClosed ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--sloty-border)] bg-[var(--sloty-bg)]/40 p-6 text-center">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Moon aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
                    {embedded ? 'اليوم ده مقفول.' : 'لا توجد فترات عمل لهذا اليوم.'}
                  </p>
                  {embedded ? null : (
                    <p className="mt-1 text-xs text-[var(--sloty-text-muted)]">
                      اضغط على زر «فتح اليوم» أعلاه لإضافة فترات عمل وأسعار الحجز.
                    </p>
                  )}
                  <div
                    className="mt-4 flex flex-wrap items-center justify-center gap-2"
                    hidden={embedded}
                  >
                    <AppButton
                      disabled={isSaving || isLoading || !canEdit}
                      onClick={() => void handleSave()}
                      type="button"
                      variant="primary"
                    >
                      {isSaving ? 'جاري الحفظ...' : 'حفظ'}
                    </AppButton>
                  </div>
                </div>
              ) : (
                <PricingPeriodsEditor
                  canSave={canEdit && !isLoading}
                  disabled={!canEdit}
                  errors={periodErrors[selectedWeekday]}
                  isSaving={isSaving}
                  onAdd={() => addPricingPeriod(selectedWeekday)}
                  onRemove={(localId) =>
                    removePricingPeriod(selectedWeekday, localId)
                  }
                  onSave={embedded ? undefined : () => void handleSave()}
                  onUpdate={(localId, nextPeriod) =>
                    updatePricingPeriod(selectedWeekday, localId, nextPeriod)
                  }
                  periods={draft.pricing_periods}
                />
              )}
            </div>
          </div>
        )
      })()}

      {/* Embedded: copy the selected day to the whole week (draft only). */}
      {embedded && canEdit ? (
        <button
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] px-3 py-2 text-sm font-black text-[var(--sloty-primary)] transition hover:border-[var(--sloty-primary)]/40 focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]"
          onClick={applySelectedDayToAll}
          type="button"
        >
          {appliedToWeek ? (
            <CheckCheck aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Copy aria-hidden="true" className="h-4 w-4" />
          )}
          {appliedToWeek
            ? settingsCopy.appliedDayToAll
            : settingsCopy.applyDayToAll(getWeekdayLabel(selectedWeekday))}
        </button>
      ) : null}

      {/* Action Area: Save & Apply to Rest + Back */}
      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-stretch" hidden={embedded}>
        {canEdit ? (
          <button
            className="group flex flex-1 items-center gap-3 rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)]/60 p-3.5 text-start transition hover:border-[var(--sloty-primary)]/40 hover:bg-[var(--sloty-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            disabled={isSaving}
            onClick={() => void handleSaveAndApplyToRest()}
            type="button"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sloty-border)] bg-white text-[var(--sloty-primary)] shadow-2xs transition group-hover:bg-[var(--sloty-soft-mint)]">
              <Copy className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="block text-sm font-black text-[var(--sloty-primary)] transition group-hover:text-[var(--sloty-primary-dark)]">
                  {settingsCopy.saveAndApplyDayToRest(getWeekdayLabel(selectedWeekday))}
                </span>
                {appliedToWeek ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sloty-soft-mint)] px-2 py-0.5 text-[11px] font-bold text-[var(--sloty-primary)]">
                    <CheckCheck className="h-3 w-3" aria-hidden="true" />
                    تم التطبيق على باقي أيام الأسبوع
                  </span>
                ) : null}
              </div>
              <span className="block text-xs text-[var(--sloty-text-muted)] leading-relaxed">
                {settingsCopy.saveAndApplyDayHelper}
              </span>
            </div>
          </button>
        ) : null}

        <AppButton
          className="shrink-0 px-6 sm:self-stretch flex items-center justify-center"
          onClick={handleBack}
          type="button"
          variant="secondary"
        >
          رجوع
        </AppButton>
      </div>
    </Wrapper>
  )
}
