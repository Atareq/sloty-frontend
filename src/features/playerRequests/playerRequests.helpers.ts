import { getApiErrorCode } from '../../core/api/apiError.helpers'
import { formatArabicDateWithWeekday } from '../../shared/utils/date'
import { APP_DISPLAY_LOCALE } from '../../shared/utils/locale'
import { formatMoneyAmount } from '../../shared/utils/money'
import { toCopyableAmount } from '../publicSchedule/playerBooking.helpers'
import { formatTime12Hour } from '../schedule/scheduleBoard.helpers'
import { decidedElsewhereCodes } from './playerRequests.copy'

const CAIRO = 'Africa/Cairo'

// "300.00" -> "300 ج.م"
export function formatDepositAmount(amount: string): string {
  return formatMoneyAmount(toCopyableAmount(amount))
}

// ISO instant -> Cairo "HH:MM" (24h), the input of SlotTimeRange.
export function toCairoTime24(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: CAIRO,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso))
}

export function formatRequestDay(iso: string): string {
  const cairoDate = new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO }).format(new Date(iso))
  return formatArabicDateWithWeekday(cairoDate)
}

export function formatRequestWeekday(iso: string): string {
  return new Intl.DateTimeFormat(APP_DISPLAY_LOCALE, {
    weekday: 'long',
    timeZone: CAIRO,
  }).format(new Date(iso))
}

export function formatRequestStartTime(iso: string): string {
  return formatTime12Hour(toCairoTime24(iso))
}

// Arabic counting: 1 and 2 have their own words, 3-10 take the plural.
function countPhrase(
  count: number,
  forms: { one: string; two: string; few: string; many: string },
): string {
  if (count === 1) return forms.one
  if (count === 2) return forms.two
  return `${count} ${count <= 10 ? forms.few : forms.many}`
}

export function formatPendingRequestsCount(count: number): string {
  return countPhrase(count, {
    one: 'طلب واحد مستنيك',
    two: 'طلبين مستنيينك',
    few: 'طلبات مستنياك',
    many: 'طلب مستنيك',
  })
}

// Staff can only watch: the requests wait for the owner, not for them.
export function formatOwnerPendingRequestsCount(count: number): string {
  return countPhrase(count, {
    one: 'طلب واحد مستني رد المالك',
    two: 'طلبين مستنيين رد المالك',
    few: 'طلبات مستنية رد المالك',
    many: 'طلب مستني رد المالك',
  })
}

export function formatPendingPlayerRequestsBanner(count: number): string {
  return countPhrase(count, {
    one: 'طلب لاعب مستنيك',
    two: 'طلبين لاعبين مستنيينك',
    few: 'طلبات لاعبين مستنياك',
    many: 'طلب لاعبين مستنيك',
  })
}

export function formatRatingsCount(count: number): string {
  return `(${countPhrase(count, { one: 'تقييم واحد', two: 'تقييمين', few: 'تقييمات', many: 'تقييم' })})`
}

export function formatSentAgo(createdIso: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(createdIso).getTime()) / 60_000)
  if (!(minutes >= 1)) {
    return 'اتبعت دلوقتي'
  }
  if (minutes < 60) {
    return `اتبعت من ${countPhrase(minutes, { one: 'دقيقة', two: 'دقيقتين', few: 'دقايق', many: 'دقيقة' })}`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `اتبعت من ${countPhrase(hours, { one: 'ساعة', two: 'ساعتين', few: 'ساعات', many: 'ساعة' })}`
  }
  const days = Math.floor(hours / 24)
  return `اتبعت من ${countPhrase(days, { one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم' })}`
}

// Typed amount -> decimal string above 0, or null. Accepts Arabic-Indic digits.
export function parseReceivedAmount(raw: string): string | null {
  const value = raw
    .trim()
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/\u066B/g, '.')
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) <= 0) {
    return null
  }
  return toCopyableAmount(value)
}

export function isDecidedElsewhereError(error: unknown): boolean {
  const code = getApiErrorCode(error)
  return code !== null && (decidedElsewhereCodes as readonly string[]).includes(code)
}

export function getPlayerInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
}
