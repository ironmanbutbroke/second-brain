export interface Currency {
  code: string
  symbol: string
  label: string
  /** IQD and similar run in thousands — no decimals, thousands separators */
  decimals: number
  /** symbol sits after the amount for some scripts */
  suffix?: boolean
}

export const CURRENCIES: Currency[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar', decimals: 2 },
  { code: 'IQD', symbol: 'د.ع', label: 'Iraqi Dinar', decimals: 0, suffix: true },
  { code: 'EUR', symbol: '€', label: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'Pound', decimals: 2 },
  { code: 'TRY', symbol: '₺', label: 'Turkish Lira', decimals: 2 },
  { code: 'SAR', symbol: '﷼', label: 'Riyal', decimals: 2 },
  { code: 'AED', symbol: 'د.إ', label: 'Dirham', decimals: 2, suffix: true },
  { code: 'INR', symbol: '₹', label: 'Rupee', decimals: 2 },
  { code: 'JPY', symbol: '¥', label: 'Yen', decimals: 0 },
]

export const currencyBySymbol = (symbol: string): Currency =>
  CURRENCIES.find((c) => c.symbol === symbol) ?? CURRENCIES[0]

/**
 * Format an amount in the given currency. Dinar amounts are large, so they
 * get thousands separators and no decimals — "د.ع 25,000", not "د.ع25000.00".
 */
export const fmtMoney = (amount: number, symbol: string, opts?: { compact?: boolean }): string => {
  const cur = currencyBySymbol(symbol)
  const n = Math.abs(amount)

  const body =
    opts?.compact && n >= 1_000_000
      ? `${(n / 1_000_000).toFixed(1)}M`
      : opts?.compact && n >= 10_000 && cur.decimals === 0
        ? `${Math.round(n / 1000)}k`
        : n.toLocaleString(undefined, {
            minimumFractionDigits: cur.decimals,
            maximumFractionDigits: cur.decimals,
          })

  const sign = amount < 0 ? '−' : ''
  return cur.suffix ? `${sign}${body} ${cur.symbol}` : `${sign}${cur.symbol}${body}`
}

/** Step size that makes sense for the currency when nudging amounts. */
export const moneyStep = (symbol: string): number =>
  currencyBySymbol(symbol).decimals === 0 ? 250 : 1
