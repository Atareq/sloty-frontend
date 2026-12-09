import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BookingDetailTimeRange } from './BookingDetailTimeRange'
import { byTextContent } from '../../../../test/textContent'

describe('BookingDetailTimeRange', () => {
  it.each([
    ['midnight', '00:00', '01:00', '1:00 ص - 12:00 ص', 'منتصف الليل'],
    ['noon', '12:00', '13:00', '1:00 م - 12:00 م', 'ظهرًا'],
  ])(
    'renders %s context beside the protected end-start range',
    (_label, startTime, endTime, expectedRange, expectedClarification) => {
      render(
        <BookingDetailTimeRange
          endTime={endTime}
          fallbackText="fallback"
          startTime={startTime}
        />,
      )

      const range = screen.getByText(byTextContent(expectedRange))
      expect(range).toHaveAttribute('dir', 'ltr')
      expect(range.parentElement).toHaveAttribute('dir', 'rtl')
      expect(range.parentElement).toHaveClass(
        'flex',
        'w-full',
        'items-center',
        'justify-between',
      )
      expect(screen.getByText(expectedClarification).parentElement).toHaveClass(
        'shrink-0',
      )
    },
  )

  it('renders a normal range without a contextual label', () => {
    render(
      <BookingDetailTimeRange
        endTime="19:00"
        fallbackText="fallback"
        startTime="18:00"
      />,
    )

    expect(screen.getByText(byTextContent('7:00 م - 6:00 م'))).toBeInTheDocument()
    expect(screen.queryByText('منتصف الليل')).not.toBeInTheDocument()
    expect(screen.queryByText('ظهرًا')).not.toBeInTheDocument()
  })
})
