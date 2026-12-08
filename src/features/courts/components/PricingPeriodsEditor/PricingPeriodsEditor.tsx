import { AlertCircle, Clock, Plus, Trash2 } from 'lucide-react'
import { AppButton } from '../../../../shared/components/AppButton/AppButton'
import { settingsCopy } from '../../../../shared/copy/appCopy'
import { normalizeTimeString } from '../CourtWorkingHoursSection/courtWorkingHours.helpers'

export interface PricingPeriodDraft {
  localId: string
  starts_at: string
  ends_at: string
  price: string
}

export interface PricingPeriodsEditorProps {
  disabled?: boolean
  errors?: Record<string, string>
  periods: PricingPeriodDraft[]
  onAdd: () => void
  onRemove: (localId: string) => void
  onUpdate: (
    localId: string,
    nextPeriod: Partial<Omit<PricingPeriodDraft, 'localId'>>,
  ) => void
  onSave?: () => void
  isSaving?: boolean
  canSave?: boolean
}

const inputClass =
  'h-11 w-full rounded-xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] px-3 text-base font-semibold sm:text-sm text-[var(--sloty-text-primary)] outline-none transition focus:border-[var(--sloty-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--sloty-primary)]/15 disabled:cursor-not-allowed disabled:opacity-50'

/**
 * Modernized presentational work-and-price period cards used inside Court settings.
 * API loading, validation orchestration, and save state stay owned by CourtWorkingHoursSection.
 */
export function PricingPeriodsEditor({
  canSave = true,
  disabled = false,
  errors = {},
  isSaving = false,
  onAdd,
  onRemove,
  onSave,
  onUpdate,
  periods,
}: PricingPeriodsEditorProps) {
  return (
    <div className="space-y-4">
      {periods.length === 0 ? (
        <p className="rounded-xl bg-[var(--sloty-bg)] px-3 py-2 text-sm font-bold text-[var(--sloty-text-muted)]">
          لا توجد فترات عمل لهذا اليوم.
        </p>
      ) : null}

      <div className="space-y-3">
        {periods.map((period, index) => {
          const hasError = Boolean(errors[period.localId])

          return (
            <div
              className={[
                'group relative space-y-3 rounded-2xl border bg-white p-3.5 shadow-2xs transition-shadow hover:shadow-xs sm:p-4',
                hasError
                  ? 'border-[var(--sloty-danger)] ring-1 ring-[var(--sloty-danger)]/20'
                  : 'border-[var(--sloty-border)]',
              ].join(' ')}
              key={period.localId}
            >
              {/* Period header: number + quiet delete (Rule 7: not a loud red block) */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-[var(--sloty-text-primary)]">
                  فترة {index + 1}
                </span>
                <button
                  aria-label="حذف الفترة"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 text-xs font-bold text-[var(--sloty-danger)] transition hover:bg-[var(--sloty-danger-soft)] disabled:opacity-50"
                  disabled={disabled}
                  onClick={() => onRemove(period.localId)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  حذف
                </button>
              </div>

              {/* Period Inputs Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block space-y-1.5 text-xs font-bold text-[var(--sloty-text-muted)]">
                  <span className="flex items-center gap-1.5 text-[var(--sloty-text-primary)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--sloty-text-muted)]" />
                    <span>من</span>
                  </span>
                  <input
                    aria-label={`فترة العمل ${index + 1} من`}
                    className={inputClass}
                    disabled={disabled}
                    id={`working-hours-period-${period.localId}-starts`}
                    onChange={(event) =>
                      onUpdate(period.localId, {
                        starts_at: event.target.value,
                      })
                    }
                    type="time"
                    value={period.starts_at}
                  />
                </label>

                <div>
                  <label className="block space-y-1.5 text-xs font-bold text-[var(--sloty-text-muted)]">
                    <span className="flex items-center gap-1.5 text-[var(--sloty-text-primary)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--sloty-text-muted)]" />
                      <span>إلى</span>
                    </span>
                    <input
                      aria-label={`فترة العمل ${index + 1} إلى`}
                      className={inputClass}
                      disabled={disabled}
                      id={`working-hours-period-${period.localId}-ends`}
                      onChange={(event) =>
                        onUpdate(period.localId, { ends_at: event.target.value })
                      }
                      type="time"
                      value={period.ends_at}
                    />
                  </label>
                  {normalizeTimeString(period.ends_at) === '00:00' ? (
                    <p className="mt-1 text-[11px] font-normal text-[var(--sloty-text-muted)]">
                      00:00 تعني نهاية اليوم
                    </p>
                  ) : null}
                </div>

                <label className="block space-y-1.5 text-xs font-bold text-[var(--sloty-text-muted)]">
                  <span className="flex items-center gap-1.5 text-[var(--sloty-text-primary)]">
                    <span>السعر</span>
                  </span>
                  <div className="relative">
                    <input
                      aria-label={`فترة العمل ${index + 1} السعر`}
                      className={`${inputClass} pl-10`}
                      disabled={disabled}
                      id={`working-hours-period-${period.localId}-price`}
                      min="0"
                      onChange={(event) =>
                        onUpdate(period.localId, {
                          price: event.target.value,
                        })
                      }
                      placeholder="0"
                      type="number"
                      value={period.price}
                    />
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-black text-[var(--sloty-text-muted)]">
                      ج.م
                    </span>
                  </div>
                </label>
              </div>

              {/* Period Validation Error */}
              {errors[period.localId] ? (
                <div className="flex items-center gap-2 rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-xs font-bold text-[var(--sloty-danger)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errors[period.localId]}</span>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <AppButton
          className="w-full sm:w-auto"
          disabled={disabled}
          onClick={onAdd}
          type="button"
          variant="secondary"
        >
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Plus aria-hidden="true" className="h-4 w-4" />
            {settingsCopy.addPricingPeriod}
          </span>
        </AppButton>
        {onSave ? (
          <AppButton
            className="w-full sm:w-auto"
            disabled={disabled || isSaving || !canSave}
            onClick={onSave}
            type="button"
            variant="primary"
          >
            {isSaving ? 'جاري الحفظ...' : 'حفظ'}
          </AppButton>
        ) : null}
      </div>
    </div>
  )
}
