import { describe, expect, it } from 'vitest'
import { formatMoneyAmount, stripZeroDecimals } from './money'

describe('money utils', () => {
  it('formats backend decimal strings without an all-zero decimal part', () => {
    expect(formatMoneyAmount('1200.00')).toBe('1,200 ج.م')
    expect(formatMoneyAmount('150.50')).toBe('150.50 ج.م')
    expect(formatMoneyAmount('-300.00')).toBe('-300 ج.م')
  })

  it('formats zero and empty values', () => {
    expect(formatMoneyAmount(0)).toBe('0 ج.م')
    expect(formatMoneyAmount('0.00')).toBe('0 ج.م')
    expect(formatMoneyAmount(null)).toBe('-')
    expect(formatMoneyAmount(undefined)).toBe('-')
    expect(formatMoneyAmount('')).toBe('-')
  })

  it('supports custom suffix values', () => {
    expect(formatMoneyAmount('1200.00', { suffix: '' })).toBe('1,200')
  })

  it('drops only an all-zero decimal part for inputs', () => {
    expect(stripZeroDecimals('300.00')).toBe('300')
    expect(stripZeroDecimals('150.50')).toBe('150.50')
    expect(stripZeroDecimals('300')).toBe('300')
  })
})
