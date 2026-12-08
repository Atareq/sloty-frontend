import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getApiErrorMessage } from '../../../core/api/apiError.helpers'
import { useAuth } from '../../../core/auth/useAuth'
import { canManagePricing, canManageWorkingHours } from '../../../core/auth/auth.types'
import { extractResults } from '../../../shared/api/pagination.helpers'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { formatMoneyAmount } from '../../../shared/utils/money'
import { listCourts } from '../courtsApi'
import { formatCourtPricingSummary } from '../courtPricing.helpers'
import type { Court } from '../courts.types'

export function SettingsCourtsPage() {
  const { role, selectedClubSlug } = useAuth()
  const [courts, setCourts] = useState<Court[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const canOpenSettings =
    canManagePricing(role) ||
    canManageWorkingHours(role)

  useEffect(() => {
    let isActive = true

    async function loadCourts(): Promise<void> {
      if (!selectedClubSlug || !canOpenSettings) {
        setCourts([])
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        let response = await listCourts(selectedClubSlug)
        const allCourts: Court[] = [...extractResults(response)]

        while (response.next) {
          response = await listCourts(selectedClubSlug, { nextUrl: response.next })
          allCourts.push(...extractResults(response))
        }

        if (isActive) {
          setCourts(allCourts)
        }
      } catch (error) {
        if (isActive) {
          setError(getApiErrorMessage(error, 'تعذر تحميل الملاعب'))
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadCourts()

    return () => {
      isActive = false
    }
  }, [canOpenSettings, selectedClubSlug])

  return (
    <div className="space-y-5">
      {!selectedClubSlug ? (
        <AppCard>
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
            اختر ناديًا أولًا لعرض إعدادات الملاعب
          </p>
        </AppCard>
      ) : null}

      {selectedClubSlug && !canOpenSettings ? (
        <AppCard>
          <p className="text-sm font-bold text-[var(--sloty-danger)]">
            ليس لديك صلاحية تعديل مواعيد العمل.
          </p>
        </AppCard>
      ) : null}

      {isLoading ? (
        <AppCard>
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
            جاري تحميل الملاعب...
          </p>
        </AppCard>
      ) : null}

      {error ? (
        <AppCard>
          <p className="text-sm font-bold text-[var(--sloty-danger)]">
            {error}
          </p>
        </AppCard>
      ) : null}

      {!isLoading && !error && courts.length > 0 ? (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {courts.map((court) => (
            <AppCard className="space-y-3" key={court.id}>
              <div>
                <h2 className="text-lg font-black text-[var(--sloty-text-primary)]">
                  {court.name}
                </h2>
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                  سعر الحجز: {formatCourtPricingSummary(court)}
                </p>
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                  الحد الأدنى للعربون: {formatMoneyAmount(court.minimum_deposit, { suffix: 'ج.م' })}
                </p>
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                  مهلة الاسترداد:{' '}
                  {court.cancellation_refund_notice_days === null
                    ? 'بدون مهلة'
                    : `${court.cancellation_refund_notice_days} يوم`}
                </p>
              </div>
              <Link to={`/settings/courts/${court.id}`}>
                <AppButton fullWidth variant="secondary">
                  إدارة الإعدادات
                </AppButton>
              </Link>
            </AppCard>
          ))}
        </section>
      ) : null}
    </div>
  )
}
