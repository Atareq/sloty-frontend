import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { formatTime12Hour } from '../../schedule/scheduleBoard.helpers'
import { courtDiscoveryCopy } from '../publicDiscovery.copy'
import { MAX_DISCOVERY_SELECTED_TIMES } from '../publicDiscovery.types'

type Period = 'am' | 'pm'

const PERIOD_TIMES: Record<Period, string[]> = {
  am: Array.from({ length: 12 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`),
  pm: Array.from({ length: 12 }, (_, hour) => `${hour + 12}:00`),
}

// Same period colors as the schedule board: light amber morning, dark evening.
const PERIOD_BOARD_CLASS: Record<Period, string> = {
  am: 'border-amber-200/70 bg-amber-50/70',
  pm: 'border-slate-700 bg-slate-800',
}

export interface DiscoveryHourPanelProps {
  id: string
  selectedTimes: readonly string[]
  onToggleTime: (time: string) => void
  onDone: () => void
}

/** Hours are search choices only; they never say a slot is free or booked. */
export function DiscoveryHourPanel({ id, selectedTimes, onToggleTime, onDone }: DiscoveryHourPanelProps) {
  const [period, setPeriod] = useState<Period>(
    selectedTimes.length > 0 && selectedTimes[0] < '12:00' ? 'am' : 'pm',
  )
  const isMaxReached = selectedTimes.length >= MAX_DISCOVERY_SELECTED_TIMES

  return (
    <div
      className="space-y-3 rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] p-3"
      data-testid="discovery-hour-panel"
      id={id}
    >
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--sloty-bg)] p-1">
        {(['am', 'pm'] as const).map((value) => {
          const Icon = value === 'am' ? Sun : Moon
          const isActive = period === value

          return (
            <button
              aria-pressed={isActive}
              className={[
                'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/30',
                isActive
                  ? value === 'am'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-800 text-white'
                  : 'text-[var(--sloty-text-muted)]',
              ].join(' ')}
              key={value}
              onClick={() => setPeriod(value)}
              type="button"
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              {value === 'am' ? courtDiscoveryCopy.morning : courtDiscoveryCopy.evening}
            </button>
          )
        })}
      </div>

      <div className={`grid grid-cols-4 gap-1.5 rounded-2xl border p-2 sm:gap-2 ${PERIOD_BOARD_CLASS[period]}`}>
        {PERIOD_TIMES[period].map((time) => {
          const isSelected = selectedTimes.includes(time)
          const isDisabled = isMaxReached && !isSelected

          return (
            <button
              aria-label={`${formatTime12Hour(time)} ${time}`}
              aria-pressed={isSelected}
              className={[
                'flex min-h-14 flex-col items-center justify-center rounded-xl border-2 px-1 font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/40',
                isSelected
                  ? 'sloty-green-surface-button border-[var(--sloty-primary-dark)] text-white'
                  : isDisabled
                    ? 'cursor-not-allowed border-slate-300 bg-slate-100 text-[var(--sloty-text-muted)] opacity-70'
                    : 'border-[#22C55E] bg-white text-[var(--sloty-primary-dark)] hover:bg-[var(--sloty-soft-mint)]',
              ].join(' ')}
              data-testid={`discovery-time-slot-${time}`}
              disabled={isDisabled}
              key={time}
              onClick={() => onToggleTime(time)}
              type="button"
            >
              <bdi className="text-sm" dir="ltr">{formatTime12Hour(time)}</bdi>
              <span className="mt-0.5 text-[10px] leading-tight opacity-80">
                {isSelected ? courtDiscoveryCopy.slotSelectedLabel : <bdi dir="ltr">{time}</bdi>}
              </span>
            </button>
          )
        })}
      </div>

      <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
        {isMaxReached ? courtDiscoveryCopy.fiveTimesSelected : courtDiscoveryCopy.timeSelectionHint}
      </p>
      <AppButton className="w-full" data-testid="discovery-hour-panel-done" onClick={onDone}>
        {courtDiscoveryCopy.doneSelectingTimes}
      </AppButton>
    </div>
  )
}
