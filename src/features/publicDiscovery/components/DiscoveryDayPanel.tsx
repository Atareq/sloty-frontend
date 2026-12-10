import { useState } from 'react'
import {
  DayButton as DayPickerDayButton,
  DayPicker,
  getDefaultClassNames,
  type DayButtonProps,
} from '@daypicker/react'
import { arSA } from '@daypicker/react/locale'
import '@daypicker/react/style.css'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import {
  addDays,
  formatArabicCompactDay,
  formatArabicDateWithWeekday,
  formatDateInputValue,
  getRollingDateValues,
} from '../../../shared/utils/date'
import { courtDiscoveryCopy } from '../publicDiscovery.copy'
import { getDiscoveryDayName } from '../publicDiscovery.helpers'

const dayPickerClassNames = getDefaultClassNames()
const DATE_WINDOW_DAYS = 31

export interface DiscoveryDayPanelProps {
  id: string
  today: Date
  selectedDate: string | null
  onSelectDate: (date: string) => void
}

function CalendarDayButton(props: DayButtonProps) {
  const { day, modifiers, ...buttonProps } = props

  return (
    <DayPickerDayButton
      {...buttonProps}
      className={[
        'flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black focus-visible:outline-none',
        modifiers.selected
          ? 'sloty-green-surface-button text-white'
          : 'text-[var(--sloty-text-primary)] hover:bg-[var(--sloty-soft-mint)]',
        modifiers.outside || modifiers.disabled ? 'opacity-30' : '',
        modifiers.disabled ? 'cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
      day={day}
      modifiers={modifiers}
    >
      {day.date.getDate()}
    </DayPickerDayButton>
  )
}

/** Inline strip of the next 7 days, plus a calendar sheet for later days. */
export function DiscoveryDayPanel({ id, today, selectedDate, onSelectDate }: DiscoveryDayPanelProps) {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const minDate = formatDateInputValue(today)
  const maxDate = formatDateInputValue(addDays(today, DATE_WINDOW_DAYS - 1))
  const selected = selectedDate ? new Date(`${selectedDate}T00:00:00`) : undefined

  return (
    <div
      className="rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] p-3"
      data-testid="discovery-day-panel"
      id={id}
    >
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div className="flex min-w-max gap-2">
          {getRollingDateValues(today, 7).map((dateValue) => {
            const isSelected = selectedDate === dateValue

            return (
              <button
                aria-label={formatArabicDateWithWeekday(dateValue)}
                aria-pressed={isSelected}
                className={[
                  'flex h-[68px] min-w-16 flex-col items-center justify-center rounded-2xl border px-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/30',
                  isSelected
                    ? 'sloty-green-surface-button border-transparent text-white'
                    : 'border-[var(--sloty-border)] bg-[var(--sloty-bg)] text-[var(--sloty-text-primary)] hover:bg-[var(--sloty-soft-mint)]',
                ].join(' ')}
                data-date={dateValue}
                data-testid={`discovery-day-option-${dateValue}`}
                key={dateValue}
                onClick={() => onSelectDate(dateValue)}
                type="button"
              >
                <span className={`text-xs font-bold ${isSelected ? 'text-white/85' : 'text-[var(--sloty-text-muted)]'}`}>
                  {getDiscoveryDayName(dateValue, today)}
                </span>
                <span className="mt-0.5 text-xl font-black">
                  {formatArabicCompactDay(dateValue).day}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <button
        className="mt-1 min-h-11 text-sm font-bold text-[var(--sloty-primary)] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/30"
        onClick={() => setIsCalendarOpen(true)}
        type="button"
      >
        {courtDiscoveryCopy.otherDay}
      </button>

      <AppSheet
        isOpen={isCalendarOpen}
        onRequestClose={() => setIsCalendarOpen(false)}
        title={courtDiscoveryCopy.chooseDay}
      >
        <div className="p-4 sm:p-5" dir="rtl">
          <DayPicker
            classNames={{
              root: `${dayPickerClassNames.root} w-full`,
              months: `${dayPickerClassNames.months} w-full`,
              month: `${dayPickerClassNames.month} w-full`,
              month_caption: `${dayPickerClassNames.month_caption} mb-4`,
              caption_label: `${dayPickerClassNames.caption_label} text-base font-black text-[var(--sloty-text-primary)]`,
              nav: `${dayPickerClassNames.nav} flex items-center gap-1.5`,
              button_previous: `${dayPickerClassNames.button_previous} flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] text-[var(--sloty-primary)]`,
              button_next: `${dayPickerClassNames.button_next} flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] text-[var(--sloty-primary)]`,
              month_grid: `${dayPickerClassNames.month_grid} w-full table-fixed border-collapse`,
              weekday: `${dayPickerClassNames.weekday} h-9 text-center text-xs font-bold text-[var(--sloty-text-muted)]`,
              day: `${dayPickerClassNames.day} h-11 p-0 text-center align-middle`,
              chevron: `${dayPickerClassNames.chevron} fill-none text-[var(--sloty-primary)]`,
            }}
            components={{
              DayButton: CalendarDayButton,
              Chevron: ({ className, orientation, size }) =>
                orientation === 'right' ? (
                  <ChevronRight aria-hidden="true" className={className} size={size} />
                ) : (
                  <ChevronLeft aria-hidden="true" className={className} size={size} />
                ),
            }}
            defaultMonth={selected ?? today}
            dir="rtl"
            disabled={(date: Date) => {
              const value = formatDateInputValue(date)
              return value < minDate || value > maxDate
            }}
            fixedWeeks
            locale={arSA}
            mode="single"
            onSelect={(date: Date | undefined) => {
              if (!date) return
              setIsCalendarOpen(false)
              onSelectDate(formatDateInputValue(date))
            }}
            selected={selected}
          />
        </div>
      </AppSheet>
    </div>
  )
}
