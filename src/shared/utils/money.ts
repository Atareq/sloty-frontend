export interface FormatMoneyAmountOptions {
  suffix?: string
}

/** "300.00" -> "300"; real decimals stay ("150.50"). */
export function stripZeroDecimals(value: string): string {
  return value.replace(/\.0*$/, '')
}

function formatNumericMoney(value: string): string {
  const [integerPart, decimalPart] = stripZeroDecimals(value).split('.')
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  return decimalPart !== undefined
    ? `${formattedInteger}.${decimalPart}`
    : formattedInteger
}

export function isNonZeroMoneyAmount(
  value: string | number | null | undefined,
): boolean {
  if (value === null || value === undefined || value === '') {
    return false
  }

  const numericValue = Number(value)

  return Number.isFinite(numericValue) && numericValue !== 0
}

export function formatMoneyAmount(
  value: string | number | null | undefined,
  options: FormatMoneyAmountOptions = {},
): string {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  const suffix = options.suffix ?? 'ج.م'
  const rawValue = String(value)
  const formattedValue =
    typeof value === 'number' && value === 0
      ? '0'
      : formatNumericMoney(rawValue)

  return suffix ? `${formattedValue} ${suffix}` : formattedValue
}
