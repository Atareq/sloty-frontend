import { useEffect, useMemo, useRef, useState } from 'react'
import { courtSurfaceLabels, parseCourtSurfaceType } from '../../../shared/court/courtSurface'
import { getCourtSizeLabel } from '../../../shared/court/courtSize'
import { useLocation, useNavigate, useParams } from 'react-router'
import { LogIn } from 'lucide-react'
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader'
import { AppDateNavigator } from '../../../shared/components/AppDateNavigator/AppDateNavigator'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { formatDateInputValue } from '../../../shared/utils/date'
import { getApiErrorMessage } from '../../../core/api/apiError.helpers'
import { buildPlayerReturnState } from '../../../core/auth/playerReturnTo'
import { useAuth } from '../../../core/auth/useAuth'
import { PlayerMenu } from '../../../layout/PlayerMenu/PlayerMenu'
import { formatArabicDateWithWeekday } from '../../../shared/utils/date'
import {
  buildPublicCourtSchedulePath,
  findMatchingPublicScheduleHandoffSlotId,
  getEgyptToday,
  getPublicScheduleDateWindow,
  isDateInsidePublicScheduleWindow,
  mapPublicAvailabilityToScheduleSlots,
  parsePublicScheduleHandoffSearch,
} from '../publicSchedule.helpers'
import { getPublicCourtAvailability } from '../publicScheduleApi'
import type {
  PlayerBookingRequest,
  PublicCourtAvailabilityResponse,
  PublicScheduleSlot,
} from '../publicSchedule.types'
import { PublicBookingRequestSheet } from '../components/PublicBookingRequestSheet'
import { PublicBookingRequestSuccessSheet } from '../components/PublicBookingRequestSuccessSheet'
import {
  PublicBookingAuthPrompt,
  PublicStaffSchedulePrompt,
} from '../components/PublicSlotPrompts'
import { PublicSlotCard } from '../components/PublicSlotCard'
import { PublicScheduleVisitorPopup } from '../components/PublicScheduleVisitorPopup'
import { ShareCourtScheduleButton } from '../components/ShareCourtScheduleButton'
import { useAttentionHighlight } from '../hooks/useAttentionHighlight'

const schedulePeriodStyles = {
  am: {
    section:
      'border-amber-100/70 bg-white/[0.18] shadow-amber-950/10 ring-1 ring-white/65',
    overlay:
      'bg-[linear-gradient(135deg,rgba(255,249,232,0.26)_0%,rgba(255,243,196,0.13)_46%,rgba(253,244,215,0.07)_68%,transparent_100%)]',
    header:
      'border-amber-100/80 bg-white/75 text-amber-950 shadow-amber-950/5',
    kicker: 'text-amber-700',
  },
  pm: {
    section:
      'border-slate-300/35 bg-slate-900/54 shadow-slate-950/20 ring-1 ring-white/18',
    overlay:
      'bg-[linear-gradient(135deg,rgba(224,242,254,0.13)_0%,rgba(226,232,240,0.08)_44%,rgba(148,163,184,0.05)_70%,transparent_100%)]',
    header:
      'border-slate-300/30 bg-slate-950/30 text-white shadow-slate-950/15',
    kicker: 'text-slate-100',
  },
} as const

const publicStatusLegend = [
  {
    label: 'متاح',
    className: 'border-[#22C55E] bg-white',
  },
  {
    label: 'قيد المراجعة',
    className: 'border-[var(--sloty-hold)] bg-[var(--sloty-hold-soft)]',
  },
  {
    label: 'غير متاح',
    className: 'border-slate-300 bg-slate-100',
  },
]

type PublicSlotSheet = 'visitor' | 'auth' | 'staff' | 'booking' | null

/**
 * Public guest schedule page.
 *
 * Provides players with direct read-only court availability without authentication.
 * Consumes the sanitized public endpoint:
 * GET /api/v1/public/clubs/{club_slug}/courts/{court_id}/availability/
 *
 * Enforces a strict 32-date window (yesterday to today + 30) and isolated guest privacy.
 * Supports Phase 6 discovery handoff context (`?date=YYYY-MM-DD&time=HH:MM`) to
 * initialize on the searched date and visually locate the requested time slot.
 */
export function PublicSchedulePage() {
  const { clubSlug, courtId } = useParams<{
    clubSlug: string
    courtId: string
  }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, isOperational, isPlayer } = useAuth()

  const courtIdNumber = Number(courtId)
  const isParamsValid = Boolean(
    clubSlug?.trim() && Number.isFinite(courtIdNumber) && courtIdNumber > 0,
  )

  const todayDate = useMemo(
    () => formatDateInputValue(getEgyptToday()),
    [],
  )
  const initialHandoff = useMemo(
    () => parsePublicScheduleHandoffSearch(location.search),
    [location.search],
  )
  const [selectedDate, setSelectedDate] = useState(
    () => initialHandoff.date ?? todayDate,
  )
  const [activeHandoffDate, setActiveHandoffDate] = useState<string | null>(
    () => initialHandoff.date,
  )
  const [activeHandoffTime, setActiveHandoffTime] = useState<string | null>(
    () => initialHandoff.time,
  )
  const [availability, setAvailability] =
    useState<PublicCourtAvailabilityResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeSheet, setActiveSheet] = useState<PublicSlotSheet>(null)
  const [isPlayerMenuOpen, setIsPlayerMenuOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<PublicScheduleSlot | null>(null)
  const [submittedRequest, setSubmittedRequest] =
    useState<PlayerBookingRequest | null>(null)
  // Bumped after a player request to refresh slots without blanking the board.
  const [reloadKey, setReloadKey] = useState(0)
  const isSilentReloadRef = useRef(false)
  const hasAutoOpenedBookingRef = useRef(false)

  const dateWindow = useMemo(() => getPublicScheduleDateWindow(), [])

  const morningAttention = useAttentionHighlight(1500)
  const eveningAttention = useAttentionHighlight(1500)

  const morningPeriodRef = useRef<HTMLDivElement>(null)
  const eveningPeriodRef = useRef<HTMLDivElement>(null)
  const handoffSlotRef = useRef<HTMLButtonElement | null>(null)
  const hasScrolledToHandoffRef = useRef(false)

  // Fetch sanitized public court availability
  useEffect(() => {
    if (!isParamsValid || !clubSlug) {
      return
    }

    const activeClubSlug = clubSlug
    const controller = new AbortController()

    async function loadAvailability(): Promise<void> {
      // A silent refresh keeps the current board (no height collapse, no
      // scroll jump — DESIGN.md Rule 4).
      if (!isSilentReloadRef.current) {
        setIsLoading(true)
      }
      setError(null)

      try {
        const data = await getPublicCourtAvailability(
          activeClubSlug,
          courtIdNumber,
          { date: selectedDate },
          { signal: controller.signal },
        )
        if (!controller.signal.aborted) {
          setAvailability(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            getApiErrorMessage(
              err,
              'تعذر تحميل جدول المواعيد. يرجى المحاولة مرة أخرى.',
            ),
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
          isSilentReloadRef.current = false
        }
      }
    }

    void loadAvailability()

    return () => {
      controller.abort()
    }
  }, [clubSlug, courtIdNumber, isParamsValid, reloadKey, selectedDate])

  const slots = useMemo(() => {
    if (!availability) {
      return []
    }
    return mapPublicAvailabilityToScheduleSlots(availability)
  }, [availability])

  const activeHandoffSlotId = useMemo(() => {
    if (
      !activeHandoffDate ||
      !activeHandoffTime ||
      selectedDate !== activeHandoffDate
    ) {
      return null
    }

    return findMatchingPublicScheduleHandoffSlotId(
      slots,
      activeHandoffDate,
      activeHandoffTime,
      availability?.date ?? selectedDate,
    )
  }, [
    activeHandoffDate,
    activeHandoffTime,
    availability?.date,
    selectedDate,
    slots,
  ])

  // Scroll the handed-off slot into view once after the schedule data renders
  useEffect(() => {
    if (
      isLoading ||
      !availability ||
      !activeHandoffSlotId ||
      hasScrolledToHandoffRef.current
    ) {
      return
    }

    if (handoffSlotRef.current) {
      hasScrolledToHandoffRef.current = true
      handoffSlotRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }, [activeHandoffSlotId, availability, isLoading])

  const amSlots = useMemo(
    () => slots.filter((slot) => slot.period === 'am'),
    [slots],
  )
  const pmSlots = useMemo(
    () => slots.filter((slot) => slot.period === 'pm'),
    [slots],
  )

  // Back from sign-up/login with `&book=1`: reopen the request for that slot.
  useEffect(() => {
    if (
      hasAutoOpenedBookingRef.current ||
      !isPlayer ||
      !availability?.player_booking ||
      !activeHandoffSlotId ||
      new URLSearchParams(location.search).get('book') !== '1'
    ) {
      return
    }
    const handoffSlot = slots.find((slot) => slot.id === activeHandoffSlotId)
    hasAutoOpenedBookingRef.current = true
    if (handoffSlot?.isAvailable) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time handoff after auth
      setSelectedSlot(handoffSlot)
      setActiveSheet('booking')
    }
  }, [activeHandoffSlotId, availability, isPlayer, location.search, slots])

  const availableCount = useMemo(
    () => slots.filter((slot) => slot.isAvailable).length,
    [slots],
  )

  function handleDateChange(nextDate: string): void {
    if (isDateInsidePublicScheduleWindow(nextDate)) {
      if (nextDate !== selectedDate) {
        setActiveHandoffDate(null)
        setActiveHandoffTime(null)
      }
      setSelectedDate(nextDate)
    }
  }

  /**
   * Routes a tap on an available slot by who is looking:
   * staff → open the operational schedule; court without self-booking →
   * contact guidance; guest → sign up / log in (then back to this slot);
   * player → the booking request sheet.
   */
  function handleSelectSlot(slot: PublicScheduleSlot): void {
    setSelectedSlot(slot)
    if (isOperational) {
      setActiveSheet('staff')
    } else if (!availability?.player_booking) {
      setActiveSheet('visitor')
    } else if (isPlayer) {
      setActiveSheet('booking')
    } else {
      setActiveSheet('auth')
    }
  }

  function buildSlotReturnPath(slot: PublicScheduleSlot): string {
    const basePath = buildPublicCourtSchedulePath(clubSlug ?? '', courtIdNumber, {
      date: availability?.date ?? selectedDate,
      time: slot.startTime,
    })
    return `${basePath}${basePath.includes('?') ? '&' : '?'}book=1`
  }

  function goToPlayerAuth(target: '/signup' | '/login'): void {
    const returnTo = selectedSlot ? buildSlotReturnPath(selectedSlot) : location.pathname
    setActiveSheet(null)
    navigate(target, { state: buildPlayerReturnState(returnTo) })
  }

  function handleRequestSubmitted(request: PlayerBookingRequest): void {
    setActiveSheet(null)
    setSubmittedRequest(request)
    isSilentReloadRef.current = true
    setReloadKey((key) => key + 1)
  }

  function handleMorningGuidance(): void {
    morningAttention.trigger()
    morningPeriodRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }

  function handleEveningGuidance(): void {
    eveningAttention.trigger()
    eveningPeriodRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }

  function handleLoginClick(): void {
    navigate('/login', {
      state: { guestReturnTo: location.pathname },
    })
  }

  const courtTitle = availability?.court?.name || 'جدول المواعيد'
  const surfaceType = parseCourtSurfaceType(availability?.court?.surface_type)
  const courtFacts = [
    getCourtSizeLabel(availability?.court?.players_count),
    surfaceType ? courtSurfaceLabels[surfaceType] : null,
  ].filter((fact): fact is string => Boolean(fact))
  const scheduleSubtitle =
    courtFacts.length > 0
      ? `${courtFacts.join(' · ')} · مواعيد الحجز المتاحة`
      : 'مواعيد الحجز المتاحة للملعب'
  // Hidden when the owner left it empty.
  const courtDescription = availability?.court?.description?.trim() || null
  const clubName = availability?.club?.name || null

  const loginButton = isPlayer ? null : (
    <button
      aria-label="تسجيل الدخول لفريق العمل"
      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl text-sm font-bold transition focus:outline-none focus:ring-2 w-11 px-0 sm:w-auto sm:px-4 border border-white/70 bg-white text-[var(--sloty-primary-dark)] shadow-sm hover:bg-[var(--sloty-soft-mint)] focus:ring-white/80"
      data-testid="public-schedule-login-button"
      onClick={handleLoginClick}
      type="button"
    >
      <LogIn aria-hidden="true" className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">تسجيل الدخول</span>
    </button>
  )

  if (!isParamsValid) {
    return (
      <div className="min-h-screen bg-[var(--sloty-bg)] p-4" dir="rtl">
        <PageHeader
          endAction={loginButton}
          onMenuClick={() => setIsPlayerMenuOpen(true)}
          showHomeButton={false}
          showMenuButton={isPlayer}
          title="جدول المواعيد"
        />
        {isPlayer ? (
          <PlayerMenu
            isOpen={isPlayerMenuOpen}
            onClose={() => setIsPlayerMenuOpen(false)}
          />
        ) : null}
        <div className="mx-auto mt-8 max-w-lg">
          <AppCard className="p-6 text-center space-y-3">
            <p className="text-base font-bold text-[var(--sloty-danger)]">
              رابط الملعب غير صحيح أو غير متوفر.
            </p>
            <p className="text-xs text-[var(--sloty-text-muted)]">
              يرجى التأكد من الرابط المستخدم والمحاولة مرة أخرى.
            </p>
          </AppCard>
        </div>
      </div>
    )
  }

  const headerActions = (
    <div className="flex min-w-0 max-w-full items-center justify-end gap-1.5 sm:gap-2">
      {clubSlug && courtIdNumber ? (
        <ShareCourtScheduleButton
          clubSlug={clubSlug}
          courtId={courtIdNumber}
          courtName={availability?.court?.name}
          mobileIconOnly
          variant="header"
        />
      ) : null}
      {loginButton}
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--sloty-bg)]" dir="rtl">
      <PageHeader
        clubName={clubName}
        endAction={headerActions}
        onMenuClick={() => setIsPlayerMenuOpen(true)}
        showHomeButton={false}
        showMenuButton={isPlayer}
        subtitle={scheduleSubtitle}
        title={courtTitle}
      />
      {isPlayer ? (
        <PlayerMenu
          isOpen={isPlayerMenuOpen}
          onClose={() => setIsPlayerMenuOpen(false)}
        />
      ) : null}

      <PublicScheduleVisitorPopup
        isOpen={activeSheet === 'visitor'}
        onClose={() => setActiveSheet(null)}
      />
      <PublicBookingAuthPrompt
        isOpen={activeSheet === 'auth'}
        onClose={() => setActiveSheet(null)}
        onLogin={() => goToPlayerAuth('/login')}
        onSignup={() => goToPlayerAuth('/signup')}
      />
      <PublicStaffSchedulePrompt
        isOpen={activeSheet === 'staff'}
        onClose={() => setActiveSheet(null)}
        onOpenSchedule={() => navigate('/schedule')}
      />
      {activeSheet === 'booking' &&
      selectedSlot &&
      availability?.player_booking &&
      clubSlug ? (
        <PublicBookingRequestSheet
          accountPhone={currentUser?.player?.phone_number ?? currentUser?.phone_number ?? null}
          clubSlug={clubSlug}
          courtId={courtIdNumber}
          courtName={availability.court.name}
          dateLabel={formatArabicDateWithWeekday(availability.date)}
          defaultName={currentUser?.player?.full_name ?? ''}
          isOpen
          onClose={() => setActiveSheet(null)}
          onSubmitted={handleRequestSubmitted}
          playerBooking={availability.player_booking}
          slot={selectedSlot}
        />
      ) : null}
      {submittedRequest ? (
        <PublicBookingRequestSuccessSheet
          courtPhone={availability?.club.phone_number ?? null}
          onClose={() => setSubmittedRequest(null)}
          request={submittedRequest}
        />
      ) : null}

      <main className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-6 sm:py-6">
        {courtDescription ? (
          <p
            className="whitespace-pre-line break-words px-1 text-sm font-semibold leading-6 text-[var(--sloty-text-muted)]"
            data-testid="public-schedule-court-description"
          >
            {courtDescription}
          </p>
        ) : null}

        {/* Date Navigator bounded to 32 days */}
        <AppCard className="p-3 sm:p-4">
          <AppDateNavigator
            maxDate={dateWindow.dateTo}
            minDate={dateWindow.dateFrom}
            onChange={handleDateChange}
            value={selectedDate}
          />
        </AppCard>

        {/* Legend and stats */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs font-bold text-[var(--sloty-text-muted)]">
          <div className="flex items-center gap-4">
            {publicStatusLegend.map((item) => (
              <div className="flex items-center gap-1.5" key={item.label}>
                <span
                  aria-hidden="true"
                  className={`h-3 w-3 rounded-full border ${item.className}`}
                />
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <div>
            <span>المتاح اليوم: </span>
            <span className="font-black text-[var(--sloty-primary-dark)]">
              {availableCount}
            </span>
            <span className="text-[var(--sloty-text-muted)]"> / {slots.length}</span>
          </div>
        </div>

        {/* Court Board Container */}
        <div
          aria-label="لوحة فترات الملعب العامة"
          className="relative overflow-hidden rounded-[28px] border border-[var(--sloty-border)] bg-cover bg-center shadow-[var(--sloty-shadow)]"
          style={{
            backgroundImage: "url('/images/sloty-court-board-bg.png')",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/30 via-emerald-900/10 to-slate-950/35" />

          <div className="relative z-10 grid min-h-[480px] grid-cols-1 gap-3 p-2 sm:gap-4 sm:p-4 md:grid-cols-2 md:p-5 lg:p-6">
            {isLoading ? (
              <div className="flex items-center justify-center rounded-3xl border border-white/20 bg-white/88 p-8 text-center md:col-span-2">
                <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
                  جاري تحميل المواعيد...
                </p>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center rounded-3xl border border-white/20 bg-white/88 p-8 text-center md:col-span-2">
                <p className="text-sm font-bold text-[var(--sloty-danger)]">
                  {error}
                </p>
              </div>
            ) : availability?.is_closed ? (
              <div className="flex items-center justify-center rounded-3xl border border-white/20 bg-white/88 p-8 text-center md:col-span-2">
                <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
                  الملعب مغلق في هذا التاريخ.
                </p>
              </div>
            ) : slots.length === 0 ? (
              <div className="flex items-center justify-center rounded-3xl border border-white/20 bg-white/88 p-8 text-center md:col-span-2">
                <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
                  لا توجد فترات عمل معلنة لهذا اليوم.
                </p>
              </div>
            ) : (
              <>
                {/* Morning Period */}
                <div
                  className={[
                    'relative flex min-h-0 flex-col justify-between overflow-hidden rounded-3xl border p-2 shadow-lg backdrop-blur-[1px] transition duration-300 sm:p-3 md:p-4',
                    schedulePeriodStyles.am.section,
                    morningAttention.isHighlighted
                      ? 'ring-2 ring-amber-300/80 shadow-[0_0_34px_rgba(251,191,36,0.24)]'
                      : '',
                  ].join(' ')}
                  data-testid="public-schedule-period-am"
                  ref={morningPeriodRef}
                >
                  <div
                    aria-hidden="true"
                    className={[
                      'pointer-events-none absolute inset-0',
                      schedulePeriodStyles.am.overlay,
                    ].join(' ')}
                  />
                  <div className="relative z-10">
                    <div
                      className={[
                        'mb-3 rounded-2xl border px-3 py-2 shadow-sm',
                        schedulePeriodStyles.am.header,
                      ].join(' ')}
                    >
                      <p
                        className={[
                          'text-xs font-black',
                          schedulePeriodStyles.am.kicker,
                        ].join(' ')}
                      >
                        فترة نهارية
                      </p>
                      <button
                        aria-pressed={morningAttention.isHighlighted}
                        className="mt-1 -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between rounded-xl px-2 text-right text-lg font-black transition hover:bg-white/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                        onClick={handleMorningGuidance}
                        type="button"
                      >
                        <span>مواعيد الصباح</span>
                        <span
                          aria-hidden="true"
                          className={[
                            'text-base transition-transform duration-300',
                            morningAttention.isHighlighted ? 'scale-110' : '',
                          ].join(' ')}
                        >
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="relative z-10 grid grid-cols-4 gap-1.5 sm:gap-2 md:grid-cols-3 lg:grid-cols-4">
                    {amSlots.length > 0 ? (
                      amSlots.map((slot) => {
                        const isHandoffTarget =
                          slot.id === activeHandoffSlotId

                        return (
                          <PublicSlotCard
                            isHandoffTarget={isHandoffTarget}
                            key={slot.id}
                            onSelect={handleSelectSlot}
                            ref={isHandoffTarget ? handoffSlotRef : undefined}
                            slot={slot}
                          />
                        )
                      })
                    ) : (
                      <p className="col-span-full py-4 text-center text-xs font-bold text-amber-950/60">
                        لا توجد فترات صباحية
                      </p>
                    )}
                  </div>
                </div>

                {/* Evening Period */}
                <div
                  className={[
                    'relative flex min-h-0 flex-col justify-between overflow-hidden rounded-3xl border p-2 shadow-lg backdrop-blur-[1px] transition duration-300 sm:p-3 md:p-4',
                    schedulePeriodStyles.pm.section,
                    eveningAttention.isHighlighted
                      ? 'ring-2 ring-sky-300/80 shadow-[0_0_34px_rgba(56,189,248,0.24)]'
                      : '',
                  ].join(' ')}
                  data-testid="public-schedule-period-pm"
                  ref={eveningPeriodRef}
                >
                  <div
                    aria-hidden="true"
                    className={[
                      'pointer-events-none absolute inset-0',
                      schedulePeriodStyles.pm.overlay,
                    ].join(' ')}
                  />
                  <div className="relative z-10">
                    <div
                      className={[
                        'mb-3 rounded-2xl border px-3 py-2 shadow-sm',
                        schedulePeriodStyles.pm.header,
                      ].join(' ')}
                    >
                      <p
                        className={[
                          'text-xs font-black',
                          schedulePeriodStyles.pm.kicker,
                        ].join(' ')}
                      >
                        فترة مسائية
                      </p>
                      <button
                        aria-pressed={eveningAttention.isHighlighted}
                        className="mt-1 -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between rounded-xl px-2 text-right text-lg font-black transition hover:bg-slate-800/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                        onClick={handleEveningGuidance}
                        type="button"
                      >
                        <span>مواعيد المساء</span>
                        <span
                          aria-hidden="true"
                          className={[
                            'text-base transition-transform duration-300',
                            eveningAttention.isHighlighted ? 'scale-110' : '',
                          ].join(' ')}
                        >
                          🌙
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="relative z-10 grid grid-cols-4 gap-1.5 sm:gap-2 md:grid-cols-3 lg:grid-cols-4">
                    {pmSlots.length > 0 ? (
                      pmSlots.map((slot) => {
                        const isHandoffTarget =
                          slot.id === activeHandoffSlotId

                        return (
                          <PublicSlotCard
                            isHandoffTarget={isHandoffTarget}
                            key={slot.id}
                            onSelect={handleSelectSlot}
                            ref={isHandoffTarget ? handoffSlotRef : undefined}
                            slot={slot}
                          />
                        )
                      })
                    ) : (
                      <p className="col-span-full py-4 text-center text-xs font-bold text-slate-200/60">
                        لا توجد فترات مسائية
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
