import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CourtPaymentMethod, CourtPaymentMethodDrafts } from '../../courts.types'
import { CourtPaymentMethodsSection } from './CourtPaymentMethodsSection'
import { buildPaymentMethodDrafts, getPaymentMethodChanges } from './courtPaymentMethods.helpers'

const wallet: CourtPaymentMethod = {
  id: 4,
  method_type: 'VODAFONE_CASH',
  receiver_number: '+201007654321',
  receiver_name: 'ملعب النصر',
  payment_link: '',
  is_active: true,
  created: '2026-12-05T10:00:00Z',
}

const oldInstapay: CourtPaymentMethod = {
  id: 2,
  method_type: 'INSTAPAY',
  receiver_number: '+201000000000',
  receiver_name: 'قديم',
  payment_link: '',
  is_active: false,
  created: '2026-12-01T10:00:00Z',
}

const onDraftsChange = vi.fn<(drafts: CourtPaymentMethodDrafts) => void>()

function latestDrafts(): CourtPaymentMethodDrafts | undefined {
  return onDraftsChange.mock.lastCall?.[0]
}

function Harness({
  initial,
  loadFailed = false,
}: {
  initial: CourtPaymentMethod[]
  loadFailed?: boolean
}) {
  const [drafts, setDrafts] = useState(() => buildPaymentMethodDrafts(initial))
  return (
    <CourtPaymentMethodsSection
      drafts={drafts}
      loadFailed={loadFailed}
      onChange={(type, draft) => {
        const next = { ...drafts, [type]: draft }
        onDraftsChange(next)
        setDrafts(next)
      }}
    />
  )
}

describe('CourtPaymentMethodsSection', () => {
  beforeEach(() => {
    onDraftsChange.mockClear()
  })

  it('shows one row per type with the active number or «مش متضاف»', () => {
    render(<Harness initial={[wallet, oldInstapay]} />)

    const walletRow = screen.getByTestId('court-payment-method-VODAFONE_CASH')
    expect(within(walletRow).getByText('+201007654321')).toBeInTheDocument()
    expect(within(walletRow).getByText('ملعب النصر')).toBeInTheDocument()
    expect(within(walletRow).getByRole('button', { name: 'تعديل فودافون كاش' })).toBeInTheDocument()

    const instapayRow = screen.getByTestId('court-payment-method-INSTAPAY')
    expect(within(instapayRow).getByText('مش متضاف')).toBeInTheDocument()
    expect(within(instapayRow).getByRole('button', { name: 'إضافة InstaPay' })).toBeInTheDocument()
  })

  it('adds a method to the draft only after valid values and «تمام»', async () => {
    const user = userEvent.setup()
    render(<Harness initial={[]} />)

    await user.click(screen.getByRole('button', { name: 'إضافة InstaPay' }))
    await user.click(screen.getByRole('button', { name: 'تمام' }))

    expect(screen.getByText('اكتب اسم صاحب الحساب')).toBeInTheDocument()
    expect(onDraftsChange).not.toHaveBeenCalled()

    await user.type(screen.getByRole('textbox', { name: 'رقم InstaPay' }), '01012345678')
    await user.type(screen.getByLabelText('اسم صاحب الحساب'), 'أحمد')
    await user.type(screen.getByLabelText('لينك الدفع (اختياري)'), 'http://bad')
    await user.click(screen.getByRole('button', { name: 'تمام' }))

    expect(screen.getByText('اللينك لازم يبدأ بـ https://')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('لينك الدفع (اختياري)'))
    await user.click(screen.getByRole('button', { name: 'تمام' }))

    expect(latestDrafts()?.INSTAPAY).toEqual({
      method_type: 'INSTAPAY',
      receiver_number: '+201012345678',
      receiver_name: 'أحمد',
      payment_link: '',
    })
    expect(
      within(screen.getByTestId('court-payment-method-INSTAPAY')).getByText('+201012345678'),
    ).toBeInTheDocument()
  })

  it('removes a method from the draft with «شيل»', async () => {
    const user = userEvent.setup()
    render(<Harness initial={[wallet]} />)

    await user.click(screen.getByRole('button', { name: 'تعديل فودافون كاش' }))
    await user.click(screen.getByRole('button', { name: 'شيل فودافون كاش' }))

    expect(latestDrafts()?.VODAFONE_CASH).toBeNull()
    expect(
      within(screen.getByTestId('court-payment-method-VODAFONE_CASH')).getByText('مش متضاف'),
    ).toBeInTheDocument()
  })

  it('shows a short error instead of the rows when the numbers failed to load', () => {
    render(<Harness initial={[]} loadFailed />)

    expect(screen.getByText('معرفناش نحمّل الأرقام. افتح الصفحة تاني.')).toBeInTheDocument()
    expect(screen.queryByTestId('court-payment-method-INSTAPAY')).not.toBeInTheDocument()
  })
})

describe('getPaymentMethodChanges', () => {
  it('returns nothing when the drafts match the active methods', () => {
    const saved = [wallet, oldInstapay]
    expect(getPaymentMethodChanges(saved, buildPaymentMethodDrafts(saved))).toEqual([])
  })

  it('creates changed or new methods and deactivates removed ones', () => {
    const drafts = buildPaymentMethodDrafts([wallet])
    drafts.VODAFONE_CASH = null
    drafts.INSTAPAY = {
      method_type: 'INSTAPAY',
      receiver_number: '+201012345678',
      receiver_name: 'أحمد',
      payment_link: '',
    }

    expect(getPaymentMethodChanges([wallet, oldInstapay], drafts)).toEqual([
      { kind: 'create', payload: drafts.INSTAPAY },
      { kind: 'deactivate', id: 4 },
    ])
  })
})
