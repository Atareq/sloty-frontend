import { getProgressEncouragement } from './appProgressSteps.helpers'

export interface AppProgressStepsProps {
  /** 1-based current step. */
  currentStep: number
  totalSteps: number
}

/**
 * Progress for multi-step flows: a thin bar in the selection color plus
 * "الخطوة X من Y" and an encouraging word. It never moves the main button.
 */
export function AppProgressSteps({ currentStep, totalSteps }: AppProgressStepsProps) {
  const safeStep = Math.min(Math.max(currentStep, 1), totalSteps)
  const encouragement = getProgressEncouragement(safeStep, totalSteps)
  const label = `الخطوة ${safeStep} من ${totalSteps}`

  return (
    <div className="space-y-1.5" data-testid="app-progress-steps">
      <p className="text-xs font-black text-[var(--sloty-text-primary)]">
        {label}
        {encouragement ? (
          <span className="font-bold text-[var(--sloty-primary)]">
            {' · '}
            {encouragement}
          </span>
        ) : null}
      </p>
      <div
        aria-label={label}
        aria-valuemax={totalSteps}
        aria-valuemin={1}
        aria-valuenow={safeStep}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sloty-border)]"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-[var(--sloty-primary)] transition-[width] duration-300"
          style={{ width: `${(safeStep / totalSteps) * 100}%` }}
        />
      </div>
    </div>
  )
}
