import { describe, expect, it } from 'vitest'
import {
  buildCourtScheduleShareUrl,
  buildPublicCourtSchedulePath,
  buildPublicCourtSchedulePathWithContext,
  buildPublicCourtScheduleUrl,
  findMatchingPublicScheduleHandoffSlotId,
  getPublicScheduleDateWindow,
  isDateInsidePublicScheduleWindow,
  isValidGuestReturnRoute,
  isValidPublicScheduleHandoffDate,
  isValidPublicScheduleHandoffTime,
  mapPublicAvailabilityToScheduleSlots,
  parsePublicScheduleHandoffSearch,
  PUBLIC_SCHEDULE_WINDOW_DAYS,
} from './publicSchedule.helpers'
import type { PublicCourtAvailabilityResponse } from './publicSchedule.types'

describe('publicSchedule.helpers', () => {
  describe('isValidGuestReturnRoute', () => {
    it('accepts canonical public court schedule paths', () => {
      expect(
        isValidGuestReturnRoute('/public/al-ahly/courts/12/schedule'),
      ).toBe(true)
      expect(
        isValidGuestReturnRoute('/public/club_123-abc/courts/1/schedule'),
      ).toBe(true)
    })

    it('rejects non-matching or arbitrary paths', () => {
      expect(isValidGuestReturnRoute('/schedule')).toBe(false)
      expect(isValidGuestReturnRoute('/dashboard')).toBe(false)
      expect(isValidGuestReturnRoute('/public/al-ahly/courts/schedule')).toBe(
        false,
      )
      expect(isValidGuestReturnRoute('/public/al-ahly/courts/abc/schedule')).toBe(
        false,
      )
      expect(
        isValidGuestReturnRoute('/public/al-ahly/courts/12/schedule/more'),
      ).toBe(false)
      expect(isValidGuestReturnRoute('https://evil.com')).toBe(false)
      expect(isValidGuestReturnRoute(null)).toBe(false)
      expect(isValidGuestReturnRoute(undefined)).toBe(false)
      expect(isValidGuestReturnRoute(123)).toBe(false)
    })
  })

  describe('getPublicScheduleDateWindow', () => {
    it('returns exactly 32 dates starting from yesterday and ending 30 days after today', () => {
      // 2026-06-15T12:00:00Z in Cairo is 2026-06-15
      const mockNow = new Date('2026-06-15T12:00:00Z')
      const window = getPublicScheduleDateWindow(mockNow)

      expect(window.dates).toHaveLength(PUBLIC_SCHEDULE_WINDOW_DAYS)
      expect(window.dates[0]).toBe('2026-06-14') // today - 1
      expect(window.dates[1]).toBe('2026-06-15') // today
      expect(window.dates[31]).toBe('2026-07-15') // today + 30
      expect(window.dateFrom).toBe('2026-06-14')
      expect(window.dateTo).toBe('2026-07-15')
    })
  })

  describe('isDateInsidePublicScheduleWindow', () => {
    const mockNow = new Date('2026-06-15T12:00:00Z')

    it('returns true for dates within [today - 1, today + 30]', () => {
      expect(isDateInsidePublicScheduleWindow('2026-06-14', mockNow)).toBe(true)
      expect(isDateInsidePublicScheduleWindow('2026-06-15', mockNow)).toBe(true)
      expect(isDateInsidePublicScheduleWindow('2026-07-01', mockNow)).toBe(true)
      expect(isDateInsidePublicScheduleWindow('2026-07-15', mockNow)).toBe(true)
    })

    it('returns false for dates outside the window', () => {
      expect(isDateInsidePublicScheduleWindow('2026-06-13', mockNow)).toBe(false)
      expect(isDateInsidePublicScheduleWindow('2026-07-16', mockNow)).toBe(false)
      expect(isDateInsidePublicScheduleWindow('2025-01-01', mockNow)).toBe(false)
    })
  })

  describe('mapPublicAvailabilityToScheduleSlots', () => {
    it('maps slots correctly with period and availability', () => {
      const mockResponse: PublicCourtAvailabilityResponse = {
        club: { id: 1, slug: 'al-ahly', name: 'Al Ahly' },
        court: { id: 5, name: 'Court 1' },
        date: '2026-06-15',
        is_closed: false,
        opens_at: '09:00',
        closes_at: '22:00',
        slot_duration_minutes: 60,
        slots: [
          {
            start_time: '09:00:00',
            end_time: '10:00:00',
            availability: 'AVAILABLE',
          },
          {
            start_time: '14:00',
            end_time: '15:00',
            availability: 'UNAVAILABLE',
          },
        ],
      }

      const mapped = mapPublicAvailabilityToScheduleSlots(mockResponse)

      expect(mapped).toHaveLength(2)
      expect(mapped[0]).toEqual({
        id: 'public-slot-2026-06-15-0900-1000',
        startTime: '09:00',
        endTime: '10:00',
        isAvailable: true,
        isPendingReview: false,
        price: null,
        period: 'am',
        raw: mockResponse.slots[0],
      })
      expect(mapped[1]).toEqual({
        id: 'public-slot-2026-06-15-1400-1500',
        startTime: '14:00',
        endTime: '15:00',
        isAvailable: false,
        isPendingReview: false,
        price: null,
        period: 'pm',
        raw: mockResponse.slots[1],
      })
    })
  })

  describe('buildPublicCourtSchedulePath, buildCourtScheduleShareUrl, and buildPublicCourtScheduleUrl', () => {
    it('builds canonical relative path for a court schedule without query when no handoff context is passed', () => {
      expect(buildPublicCourtSchedulePath('al-ahly', 5)).toBe(
        '/public/al-ahly/courts/5/schedule',
      )
      expect(buildPublicCourtSchedulePath('club-test', '12')).toBe(
        '/public/club-test/courts/12/schedule',
      )
      expect(buildPublicCourtSchedulePath('al-ahly', 5, { date: null, time: '18:00' })).toBe(
        '/public/al-ahly/courts/5/schedule',
      )
    })

    it('builds contextual relative path with date only or date + time when valid handoff context is passed', () => {
      expect(
        buildPublicCourtSchedulePath('al-ahly', 5, { date: '2026-10-09' }),
      ).toBe('/public/al-ahly/courts/5/schedule?date=2026-10-09')

      expect(
        buildPublicCourtSchedulePathWithContext('al-ahly', 5, {
          date: '2026-10-09',
          time: '18:00',
        }),
      ).toBe('/public/al-ahly/courts/5/schedule?date=2026-10-09&time=18%3A00')

      // Invalid time is ignored while valid date is preserved
      expect(
        buildPublicCourtSchedulePath('al-ahly', 5, {
          date: '2026-10-09',
          time: '99:99',
        }),
      ).toBe('/public/al-ahly/courts/5/schedule?date=2026-10-09')
    })

    it('builds canonical share URL with provided origin', () => {
      expect(
        buildCourtScheduleShareUrl({
          clubSlug: 'al-ahly',
          courtId: 5,
          origin: 'https://sloty.app',
        }),
      ).toBe('https://sloty.app/public/al-ahly/courts/5/schedule')
    })

    it('encodes special characters in club slug and court id properly', () => {
      expect(
        buildCourtScheduleShareUrl({
          clubSlug: 'النادي الأهلي',
          courtId: 'court #1',
          origin: 'https://sloty.baronlearning.com',
        }),
      ).toBe(
        'https://sloty.baronlearning.com/public/%D8%A7%D9%84%D9%86%D8%A7%D8%AF%D9%8A%20%D8%A7%D9%84%D8%A3%D9%87%D9%84%D9%8A/courts/court%20%231/schedule',
      )
    })

    it('builds absolute URL with provided or window origin via legacy alias', () => {
      expect(
        buildPublicCourtScheduleUrl('al-ahly', 5, 'https://sloty.app'),
      ).toBe('https://sloty.app/public/al-ahly/courts/5/schedule')
    })
  })

  describe('Phase 6 — Public Schedule handoff validation and slot matching', () => {
    const mockNow = new Date('2026-06-15T12:00:00Z') // window: 2026-06-14 .. 2026-07-15

    it('validates concrete YYYY-MM-DD dates and rejects malformed or impossible calendar dates', () => {
      expect(isValidPublicScheduleHandoffDate('2026-10-09')).toBe(true)
      expect(isValidPublicScheduleHandoffDate('2028-02-29')).toBe(true)

      expect(isValidPublicScheduleHandoffDate('2026-02-30')).toBe(false)
      expect(isValidPublicScheduleHandoffDate('2026-13-01')).toBe(false)
      expect(isValidPublicScheduleHandoffDate('not-a-date')).toBe(false)
      expect(isValidPublicScheduleHandoffDate('')).toBe(false)
      expect(isValidPublicScheduleHandoffDate(null)).toBe(false)
    })

    it('validates 24-hour HH:MM times and rejects invalid values', () => {
      expect(isValidPublicScheduleHandoffTime('00:00')).toBe(true)
      expect(isValidPublicScheduleHandoffTime('09:30')).toBe(true)
      expect(isValidPublicScheduleHandoffTime('18:00')).toBe(true)
      expect(isValidPublicScheduleHandoffTime('23:59')).toBe(true)

      expect(isValidPublicScheduleHandoffTime('24:00')).toBe(false)
      expect(isValidPublicScheduleHandoffTime('9:00')).toBe(false)
      expect(isValidPublicScheduleHandoffTime('18:60')).toBe(false)
      expect(isValidPublicScheduleHandoffTime('18:00:00')).toBe(false)
      expect(isValidPublicScheduleHandoffTime(null)).toBe(false)
    })

    it('parses search params safely, requiring a valid concrete date inside getPublicScheduleDateWindow before accepting date or time', () => {
      expect(parsePublicScheduleHandoffSearch('', mockNow)).toEqual({
        date: null,
        time: null,
      })
      // A: date == dateFrom (2026-06-14) -> accepted
      expect(
        parsePublicScheduleHandoffSearch('?date=2026-06-14', mockNow),
      ).toEqual({
        date: '2026-06-14',
        time: null,
      })
      // B: date == dateTo (2026-07-15) -> accepted
      expect(
        parsePublicScheduleHandoffSearch('?date=2026-07-15&time=18:00', mockNow),
      ).toEqual({
        date: '2026-07-15',
        time: '18:00',
      })
      // C & F: one day before dateFrom (2026-06-13) with valid time -> both ignored
      expect(
        parsePublicScheduleHandoffSearch('?date=2026-06-13&time=18:00', mockNow),
      ).toEqual({
        date: null,
        time: null,
      })
      // D & F: one day after dateTo (2026-07-16) with valid time -> both ignored
      expect(
        parsePublicScheduleHandoffSearch('?date=2026-07-16&time=18:00', mockNow),
      ).toEqual({
        date: null,
        time: null,
      })
      // Malformed / impossible date ignores both date and time
      expect(
        parsePublicScheduleHandoffSearch('?date=invalid&time=18:00', mockNow),
      ).toEqual({
        date: null,
        time: null,
      })
      expect(
        parsePublicScheduleHandoffSearch('?date=2026-06-31&time=18:00', mockNow),
      ).toEqual({
        date: null,
        time: null,
      })
      // Valid in-window date + invalid time keeps valid date and ignores invalid time
      expect(
        parsePublicScheduleHandoffSearch('?date=2026-06-20&time=bad', mockNow),
      ).toEqual({
        date: '2026-06-20',
        time: null,
      })
      // Valid time without date is ignored
      expect(
        parsePublicScheduleHandoffSearch('?time=18:00', mockNow),
      ).toEqual({
        date: null,
        time: null,
      })
    })

    it('matches standard and overnight full-datetime slots without midnight hacks', () => {
      const overnightResponse: PublicCourtAvailabilityResponse = {
        club: { id: 1, slug: 'al-ahly', name: 'Al Ahly' },
        court: { id: 5, name: 'Court 1' },
        date: '2026-10-09',
        is_closed: false,
        opens_at: '18:00',
        closes_at: '02:00',
        slot_duration_minutes: 60,
        slots: [
          {
            start_time: '2026-10-09T18:00:00+02:00',
            end_time: '2026-10-09T19:00:00+02:00',
            availability: 'AVAILABLE',
          },
          {
            start_time: '2026-10-09T23:00:00+02:00',
            end_time: '2026-10-10T00:00:00+02:00',
            availability: 'AVAILABLE',
          },
          {
            start_time: '2026-10-10T00:00:00+02:00',
            end_time: '2026-10-10T01:00:00+02:00',
            availability: 'AVAILABLE',
          },
        ],
      }

      const mappedSlots = mapPublicAvailabilityToScheduleSlots(overnightResponse)

      expect(
        findMatchingPublicScheduleHandoffSlotId(
          mappedSlots,
          '2026-10-09',
          '18:00',
          overnightResponse.date,
        ),
      ).toBe(mappedSlots[0]?.id)

      expect(
        findMatchingPublicScheduleHandoffSlotId(
          mappedSlots,
          '2026-10-09',
          '00:00',
          overnightResponse.date,
        ),
      ).toBe(mappedSlots[2]?.id)

      expect(
        findMatchingPublicScheduleHandoffSlotId(
          mappedSlots,
          '2026-10-09',
          '21:00',
          overnightResponse.date,
        ),
      ).toBeNull()
    })
  })
})
