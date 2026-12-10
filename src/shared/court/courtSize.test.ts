import { describe, expect, it } from 'vitest'

import { getCourtSizeLabel } from './courtSize'

describe('getCourtSizeLabel', () => {
  it('names the standard sizes', () => {
    expect(getCourtSizeLabel(10)).toBe('خماسي')
    expect(getCourtSizeLabel(12)).toBe('سداسي')
    expect(getCourtSizeLabel(14)).toBe('سباعي')
  })

  it('counts players for any other size', () => {
    expect(getCourtSizeLabel(16)).toBe('16 لاعب')
  })

  it('returns null for missing or invalid values', () => {
    expect(getCourtSizeLabel(undefined)).toBeNull()
    expect(getCourtSizeLabel(null)).toBeNull()
    expect(getCourtSizeLabel(0)).toBeNull()
    expect(getCourtSizeLabel(10.5)).toBeNull()
    expect(getCourtSizeLabel('10')).toBeNull()
  })
})
