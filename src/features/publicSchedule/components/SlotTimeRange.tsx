import { formatTime12Hour } from '../../schedule/scheduleBoard.helpers'

export interface SlotTimeRangeProps {
  /** "HH:MM" 24-hour start. */
  startTime: string
  /** "HH:MM" 24-hour end. */
  endTime: string
  className?: string
}

/**
 * Canonical booking time range "10:00 م - 9:00 م" (start on the right in RTL
 * reading). Each time is bidi-isolated: mixing Arabic «ص/م» with digits in one
 * plain string makes the Unicode bidi algorithm reorder the numbers.
 */
export function SlotTimeRange({ startTime, endTime, className = '' }: SlotTimeRangeProps) {
  return (
    <p className={className} dir="ltr" style={{ textAlign: 'right' }}>
      <bdi dir="ltr">{formatTime12Hour(endTime)}</bdi>
      {' - '}
      <bdi dir="ltr">{formatTime12Hour(startTime)}</bdi>
    </p>
  )
}
