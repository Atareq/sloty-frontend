import { describe, expect, it } from 'vitest'
import { getPlayerReturnTo, isSafePlayerReturnPath } from './playerReturnTo'

describe('playerReturnTo', () => {
  it('accepts only internal player destinations', () => {
    expect(isSafePlayerReturnPath('/public/a/courts/1/schedule?date=2026-12-11')).toBe(true)
    expect(isSafePlayerReturnPath('/my-bookings')).toBe(true)
    expect(isSafePlayerReturnPath('/schedule')).toBe(false)
    expect(isSafePlayerReturnPath('//evil.example/public/x')).toBe(false)
    expect(isSafePlayerReturnPath('https://evil.example')).toBe(false)
  })

  it('reads returnTo from router state safely', () => {
    expect(getPlayerReturnTo({ returnTo: '/my-bookings' })).toBe('/my-bookings')
    expect(getPlayerReturnTo({ returnTo: '/admin/clubs' })).toBeNull()
    expect(getPlayerReturnTo(null)).toBeNull()
    expect(getPlayerReturnTo({ guestReturnTo: '/public/x' })).toBeNull()
  })
})
