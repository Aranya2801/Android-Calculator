// Offline fallback rates, units per 1 USD. These are rough mid-market numbers
// and only used when the live fetch fails (no network, API down). The UI says
// so when it falls back.
export const FALLBACK_DATE = '2025-11'

export interface Currency {
  code: string
  name: string
  flag: string
}

// prettier-ignore
export const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧' },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵' },
  { code: 'CNY', name: 'Chinese Yuan', flag: '🇨🇳' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺' },
  { code: 'CAD', name: 'Canadian Dollar', flag: '🇨🇦' },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭' },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬' },
  { code: 'HKD', name: 'Hong Kong Dollar', flag: '🇭🇰' },
  { code: 'NZD', name: 'New Zealand Dollar', flag: '🇳🇿' },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪' },
  { code: 'SAR', name: 'Saudi Riyal', flag: '🇸🇦' },
  { code: 'QAR', name: 'Qatari Riyal', flag: '🇶🇦' },
  { code: 'KWD', name: 'Kuwaiti Dinar', flag: '🇰🇼' },
  { code: 'BHD', name: 'Bahraini Dinar', flag: '🇧🇭' },
  { code: 'OMR', name: 'Omani Rial', flag: '🇴🇲' },
  { code: 'BDT', name: 'Bangladeshi Taka', flag: '🇧🇩' },
  { code: 'NPR', name: 'Nepalese Rupee', flag: '🇳🇵' },
  { code: 'LKR', name: 'Sri Lankan Rupee', flag: '🇱🇰' },
  { code: 'PKR', name: 'Pakistani Rupee', flag: '🇵🇰' },
  { code: 'KRW', name: 'South Korean Won', flag: '🇰🇷' },
  { code: 'TWD', name: 'New Taiwan Dollar', flag: '🇹🇼' },
  { code: 'THB', name: 'Thai Baht', flag: '🇹🇭' },
  { code: 'MYR', name: 'Malaysian Ringgit', flag: '🇲🇾' },
  { code: 'IDR', name: 'Indonesian Rupiah', flag: '🇮🇩' },
  { code: 'PHP', name: 'Philippine Peso', flag: '🇵🇭' },
  { code: 'VND', name: 'Vietnamese Dong', flag: '🇻🇳' },
  { code: 'SEK', name: 'Swedish Krona', flag: '🇸🇪' },
  { code: 'NOK', name: 'Norwegian Krone', flag: '🇳🇴' },
  { code: 'DKK', name: 'Danish Krone', flag: '🇩🇰' },
  { code: 'PLN', name: 'Polish Zloty', flag: '🇵🇱' },
  { code: 'CZK', name: 'Czech Koruna', flag: '🇨🇿' },
  { code: 'HUF', name: 'Hungarian Forint', flag: '🇭🇺' },
  { code: 'TRY', name: 'Turkish Lira', flag: '🇹🇷' },
  { code: 'ILS', name: 'Israeli Shekel', flag: '🇮🇱' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦' },
  { code: 'EGP', name: 'Egyptian Pound', flag: '🇪🇬' },
  { code: 'NGN', name: 'Nigerian Naira', flag: '🇳🇬' },
  { code: 'KES', name: 'Kenyan Shilling', flag: '🇰🇪' },
  { code: 'BRL', name: 'Brazilian Real', flag: '🇧🇷' },
  { code: 'MXN', name: 'Mexican Peso', flag: '🇲🇽' },
  { code: 'ARS', name: 'Argentine Peso', flag: '🇦🇷' },
  { code: 'CLP', name: 'Chilean Peso', flag: '🇨🇱' },
  { code: 'COP', name: 'Colombian Peso', flag: '🇨🇴' },
]

// prettier-ignore
export const FALLBACK_RATES: Record<string, number> = {
  USD: 1, INR: 88.7, EUR: 0.862, GBP: 0.76, JPY: 155.2, CNY: 7.11, AUD: 1.53, CAD: 1.40,
  CHF: 0.80, SGD: 1.30, HKD: 7.78, NZD: 1.76, AED: 3.6725, SAR: 3.75, QAR: 3.64, KWD: 0.307,
  BHD: 0.376, OMR: 0.3845, BDT: 122.2, NPR: 141.9, LKR: 304, PKR: 281.5, KRW: 1460, TWD: 31,
  THB: 32.4, MYR: 4.15, IDR: 16650, PHP: 58.9, VND: 26300, SEK: 9.5, NOK: 10.1, DKK: 6.44,
  PLN: 3.66, CZK: 20.9, HUF: 330, TRY: 42.4, ILS: 3.25, ZAR: 17.3, EGP: 47.3, NGN: 1440,
  KES: 129.2, BRL: 5.35, MXN: 18.4, ARS: 1450, CLP: 940, COP: 3800,
}

export const RATES_URL = 'https://open.er-api.com/v6/latest/USD'

export interface RateTable {
  rates: Record<string, number>
  updated: string // human readable date
  live: boolean
}

const CACHE_KEY = 'calc.rates.v1'
const MAX_AGE_MS = 6 * 60 * 60 * 1000

/** Live rates with a 6 hour localStorage cache. Falls back to the table above. */
export async function loadRates(signal?: AbortSignal): Promise<RateTable> {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as (RateTable & { fetchedAt: number }) | null
    if (cached && Date.now() - cached.fetchedAt < MAX_AGE_MS) return cached
  } catch {
    // storage blocked or corrupted, just refetch
  }
  try {
    const res = await fetch(RATES_URL, { signal })
    if (!res.ok) throw new Error(String(res.status))
    const body = (await res.json()) as { result: string; rates: Record<string, number>; time_last_update_utc: string }
    if (body.result !== 'success') throw new Error('bad payload')
    const table: RateTable = {
      rates: body.rates,
      updated: new Date(body.time_last_update_utc).toLocaleString(),
      live: true,
    }
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ...table, fetchedAt: Date.now() }))
    } catch {
      /* ignore quota errors */
    }
    return table
  } catch {
    return { rates: FALLBACK_RATES, updated: `offline estimate (${FALLBACK_DATE})`, live: false }
  }
}

export function convertCurrency(amount: number, from: string, to: string, rates: Record<string, number>): number {
  const a = rates[from]
  const b = rates[to]
  if (!a || !b) return NaN
  return (amount / a) * b
}
