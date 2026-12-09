import { useMemo, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronDown, Clock3 } from 'lucide-react'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { formatArabicCompactDay, formatDateInputValue } from '../../../shared/utils/date'
import { getEgyptToday } from '../../publicSchedule/publicSchedule.helpers'
import { formatTime12Hour } from '../../schedule/scheduleBoard.helpers'
import { usePublicCourtDiscovery } from '../hooks/usePublicCourtDiscovery'
import { courtDiscoveryCopy } from '../publicDiscovery.copy'
import { getDiscoveryDayName } from '../publicDiscovery.helpers'
import {
  MAX_DISCOVERY_SELECTED_TIMES,
  type PublicCourtSearchCriteria,
} from '../publicDiscovery.types'
import { DiscoveryCourtCard } from './DiscoveryCourtCard'
import { DiscoveryDayPanel } from './DiscoveryDayPanel'
import { DiscoveryHourPanel } from './DiscoveryHourPanel'

export interface DiscoveryCourtListProps {
  /** Id of the heading that names this list. */
  labelledBy: string
}

type OpenPanel = 'day' | 'hour' | null

function getEmptyMessage(activeSearch: PublicCourtSearchCriteria | null): string {
  if (!activeSearch) return courtDiscoveryCopy.empty
  if (activeSearch.date && activeSearch.times.length > 0) return courtDiscoveryCopy.emptyDayAndTimes
  if (activeSearch.date) return courtDiscoveryCopy.emptyDayOnly
  if (activeSearch.playerBookingOnly) return courtDiscoveryCopy.emptyOnlineBooking
  return courtDiscoveryCopy.empty
}

function getResultsHeading(activeSearch: PublicCourtSearchCriteria | null): string | null {
  if (!activeSearch) return null
  if (activeSearch.date && activeSearch.times.length > 0) return courtDiscoveryCopy.matchingTimesHeading
  if (activeSearch.date) return courtDiscoveryCopy.availableDayHeading
  return courtDiscoveryCopy.onlineBookingHeading
}

interface FilterTriggerProps {
  icon: ReactNode
  label: string
  value: ReactNode
  isActive: boolean
  isOpen: boolean
  panelId: string
  testId: string
  onClick: () => void
}

function FilterTrigger({ icon, label, value, isActive, isOpen, panelId, testId, onClick }: FilterTriggerProps) {
  return (
    <button
      aria-controls={panelId}
      aria-expanded={isOpen}
      className={[
        'flex min-h-[52px] min-w-0 items-center gap-1.5 rounded-2xl border px-2.5 text-right transition sm:gap-2 sm:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/30',
        isActive || isOpen
          ? 'border-[var(--sloty-primary)] bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
          : 'border-[var(--sloty-border)] bg-[var(--sloty-surface)] text-[var(--sloty-text-primary)] hover:border-[var(--sloty-primary)]/50',
      ].join(' ')}
      data-testid={testId}
      onClick={onClick}
      type="button"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold leading-4 text-[var(--sloty-text-muted)]">{label}</span>
        <span className="block truncate text-sm font-black leading-5">{value}</span>
      </span>
      <ChevronDown
        aria-hidden="true"
        className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
      />
    </button>
  )
}

/**
 * Public Court list with three filters: day (7-day strip + calendar), up to 5
 * hours (mini schedule board), and the «أونلاين بس» switch. Every change
 * searches immediately; the hook drops stale responses. Hours need a day, so
 * picking an hour first uses today.
 */
export function DiscoveryCourtList({ labelledBy }: DiscoveryCourtListProps) {
  const {
    status,
    courts,
    hasNextPage,
    isLoadingMore,
    loadMoreFailed,
    activeSearch,
    retry,
    loadMore,
    runSearch,
    clearSearch,
  } = usePublicCourtDiscovery()

  const today = useMemo(() => getEgyptToday(), [])
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedTimes, setSelectedTimes] = useState<string[]>([])
  const [playerBookingOnly, setPlayerBookingOnly] = useState(false)
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null)

  const dayPanelId = `${labelledBy}-day-panel`
  const hourPanelId = `${labelledBy}-hour-panel`
  const resultsHeadingId = `${labelledBy}-filtered-results`
  const resultsHeading = getResultsHeading(activeSearch)
  const hasFilters = selectedDate !== null || playerBookingOnly

  function applyFilters(date: string | null, times: readonly string[], onlineOnly: boolean): void {
    if (date === null && !onlineOnly) {
      clearSearch()
      return
    }

    runSearch({
      date,
      times: date ? [...times] : [],
      ...(onlineOnly ? { playerBookingOnly: true } : {}),
    })
  }

  function togglePanel(panel: Exclude<OpenPanel, null>): void {
    setOpenPanel((current) => (current === panel ? null : panel))
  }

  function handleSelectDate(date: string): void {
    setOpenPanel(null)
    if (date === selectedDate) return
    setSelectedDate(date)
    applyFilters(date, selectedTimes, playerBookingOnly)
  }

  function handleToggleTime(time: string): void {
    let nextTimes: string[]
    if (selectedTimes.includes(time)) {
      nextTimes = selectedTimes.filter((item) => item !== time)
    } else if (selectedTimes.length >= MAX_DISCOVERY_SELECTED_TIMES) {
      return
    } else {
      nextTimes = [...selectedTimes, time].sort()
    }

    const date = selectedDate ?? formatDateInputValue(today)
    setSelectedDate(date)
    setSelectedTimes(nextTimes)
    applyFilters(date, nextTimes, playerBookingOnly)
  }

  function handleToggleOnline(): void {
    const next = !playerBookingOnly
    setPlayerBookingOnly(next)
    applyFilters(selectedDate, selectedTimes, next)
  }

  function handleClearFilters(): void {
    setSelectedDate(null)
    setSelectedTimes([])
    setPlayerBookingOnly(false)
    setOpenPanel(null)
    clearSearch()
  }

  const dayValue = selectedDate
    ? `${getDiscoveryDayName(selectedDate, today)}${selectedDate > formatDateInputValue(today) ? ` ${formatArabicCompactDay(selectedDate).day}` : ''}`
    : courtDiscoveryCopy.anyDay

  const hourValue =
    selectedTimes.length > 0 ? (
      <span className="inline-flex items-center gap-1">
        <bdi dir="ltr">{formatTime12Hour(selectedTimes[0])}</bdi>
        {selectedTimes.length > 1 ? (
          <bdi className="text-xs" dir="ltr">{`+${selectedTimes.length - 1}`}</bdi>
        ) : null}
      </span>
    ) : (
      courtDiscoveryCopy.anyHour
    )

  return (
    <div className="space-y-4">
      <div className="space-y-2 sm:max-w-2xl">
        <div
          aria-label={courtDiscoveryCopy.filterGroupAriaLabel}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2"
          data-testid="discovery-filter-bar"
          role="group"
        >
          <FilterTrigger
            icon={<CalendarDays aria-hidden="true" className="hidden h-4 w-4 shrink-0 text-[var(--sloty-primary)] sm:block" />}
            isActive={selectedDate !== null}
            isOpen={openPanel === 'day'}
            label={courtDiscoveryCopy.dayLabel}
            onClick={() => togglePanel('day')}
            panelId={dayPanelId}
            testId="discovery-day-trigger"
            value={dayValue}
          />
          <FilterTrigger
            icon={<Clock3 aria-hidden="true" className="hidden h-4 w-4 shrink-0 text-[var(--sloty-primary)] sm:block" />}
            isActive={selectedTimes.length > 0}
            isOpen={openPanel === 'hour'}
            label={courtDiscoveryCopy.hourLabel}
            onClick={() => togglePanel('hour')}
            panelId={hourPanelId}
            testId="discovery-times-trigger"
            value={hourValue}
          />
          <button
            aria-checked={playerBookingOnly}
            className={[
              'flex min-h-[52px] flex-col items-center justify-center gap-1 whitespace-nowrap rounded-2xl border px-2.5 text-[13px] font-black transition sm:flex-row sm:gap-2 sm:px-3 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/30',
              playerBookingOnly
                ? 'border-[var(--sloty-primary)] bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                : 'border-[var(--sloty-border)] bg-[var(--sloty-surface)] text-[var(--sloty-text-primary)]',
            ].join(' ')}
            data-testid="discovery-online-booking-toggle"
            onClick={handleToggleOnline}
            role="switch"
            type="button"
          >
            {courtDiscoveryCopy.onlineBookingOnly}
            <span
              aria-hidden="true"
              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${playerBookingOnly ? 'bg-[var(--sloty-primary)]' : 'bg-slate-300'}`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${playerBookingOnly ? 'left-0.5' : 'left-[18px]'}`}
              />
            </span>
          </button>
        </div>

        {openPanel === 'day' ? (
          <DiscoveryDayPanel
            id={dayPanelId}
            onSelectDate={handleSelectDate}
            selectedDate={selectedDate}
            today={today}
          />
        ) : null}
        {openPanel === 'hour' ? (
          <DiscoveryHourPanel
            id={hourPanelId}
            onDone={() => setOpenPanel(null)}
            onToggleTime={handleToggleTime}
            selectedTimes={selectedTimes}
          />
        ) : null}

        {hasFilters ? (
          <div className="flex justify-end">
            <button
              className="min-h-10 px-1 text-sm font-bold text-[var(--sloty-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/30"
              onClick={handleClearFilters}
              type="button"
            >
              {courtDiscoveryCopy.clearFilters}
            </button>
          </div>
        ) : null}
      </div>

      {resultsHeading ? (
        <h3 className="text-base font-black text-[var(--sloty-text-primary)]" id={resultsHeadingId}>
          {resultsHeading}
        </h3>
      ) : null}

      {status === 'loading' ? (
        <AppCard aria-busy="true">
          <p className="text-sm text-[var(--sloty-text-muted)]" role="status">
            {courtDiscoveryCopy.loading}
          </p>
        </AppCard>
      ) : status === 'error' ? (
        <AppCard className="flex flex-col gap-3" role="alert">
          <p className="text-sm font-semibold text-[var(--sloty-danger)]">{courtDiscoveryCopy.error}</p>
          <AppButton className="sm:w-fit" onClick={retry}>
            {courtDiscoveryCopy.retry}
          </AppButton>
        </AppCard>
      ) : courts.length === 0 ? (
        <AppCard>
          <p className="text-sm text-[var(--sloty-text-muted)]">{getEmptyMessage(activeSearch)}</p>
        </AppCard>
      ) : (
        <div className="space-y-4">
          <ul
            aria-labelledby={resultsHeading ? resultsHeadingId : labelledBy}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {courts.map((court) => (
              <li key={court.key}>
                <DiscoveryCourtCard court={court} handoffDate={activeSearch?.date ?? null} />
              </li>
            ))}
          </ul>
          {hasNextPage ? (
            <div className="flex flex-col items-center gap-2">
              {loadMoreFailed ? (
                <p className="text-sm font-bold text-[var(--sloty-danger)]" role="alert">
                  {courtDiscoveryCopy.loadMoreError}
                </p>
              ) : null}
              <AppButton disabled={isLoadingMore} onClick={loadMore} variant="secondary">
                {isLoadingMore ? courtDiscoveryCopy.loadingMore : courtDiscoveryCopy.loadMore}
              </AppButton>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
