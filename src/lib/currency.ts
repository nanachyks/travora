/**
 * Static, illustrative FX rates to USD. Good enough to classify "is this
 * income/funds level strong, moderate, or weak" across currencies without
 * hardcoding one country's currency into the scoring logic.
 *
 * NOTE: these are approximate and NOT updated in real time. For production
 * accuracy, swap this for a live FX-rate API (e.g. exchangerate.host) and
 * cache the result.
 */
export const SUPPORTED_CURRENCIES = [
  "USD",
  "GBP",
  "EUR",
  "GHS",
  "NGN",
  "KES",
  "ZAR",
  "INR",
] as const

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number]

const USD_PER_UNIT: Record<SupportedCurrency, number> = {
  USD: 1,
  GBP: 1.27,
  EUR: 1.09,
  GHS: 1 / 14.5,
  NGN: 1 / 1550,
  KES: 1 / 129,
  ZAR: 1 / 18,
  INR: 1 / 83,
}

export function toUSD(amount: number, currency: SupportedCurrency): number {
  const rate = USD_PER_UNIT[currency] ?? 1
  return amount * rate
}

export function formatCurrency(amount: number, currency: SupportedCurrency): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}
