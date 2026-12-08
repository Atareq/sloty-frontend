/** Encouraging word beside the step counter (DESIGN.md Rule 5). */
export function getProgressEncouragement(
  currentStep: number,
  totalSteps: number,
): string | null {
  if (currentStep >= totalSteps) {
    return 'قربت تخلص'
  }
  if (totalSteps - currentStep === 1) {
    return 'فاضل خطوة'
  }
  return null
}
