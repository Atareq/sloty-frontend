import { addDays, formatArabicCompactDay, formatDateInputValue } from '../../shared/utils/date'
import { courtDiscoveryCopy } from './publicDiscovery.copy'

/** «النهارده» / «بكرة» for the first two days, the weekday name after that. */
export function getDiscoveryDayName(dateValue: string, today: Date): string {
  if (dateValue === formatDateInputValue(today)) return courtDiscoveryCopy.today
  if (dateValue === formatDateInputValue(addDays(today, 1))) return courtDiscoveryCopy.tomorrow
  return formatArabicCompactDay(dateValue).weekday
}
