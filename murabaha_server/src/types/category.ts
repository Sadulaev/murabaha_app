/** Max installment term supported by admin table / calculator. */
export const MAX_TERM_MONTHS = 24

/** Default product-amount window shown on the landing and used by the calculator. */
export const DEFAULT_AMOUNT_MIN = 10_000
export const DEFAULT_AMOUNT_MAX = 300_000
export const MAX_AMOUNT_LIMIT = 100_000_000

/**
 * Guarantor thresholds (inclusive upper bounds, rubles):
 * cost ≤ freeMax → 0, freeMax < cost ≤ oneMax → 1, cost > oneMax → 2.
 * Defaults preserve the historical rule: always ≥1, 2 above 100k.
 */
export const DEFAULT_GUARANTOR_FREE_MAX = 0
export const DEFAULT_GUARANTOR_ONE_MAX = 100_000

export type GuarantorsCount = 0 | 1 | 2

export interface GuarantorThresholds {
  /** Inclusive: cost ≤ freeMax requires 0 guarantors. */
  guarantorFreeMax: number
  /** Inclusive: freeMax < cost ≤ oneMax requires 1 guarantor. */
  guarantorOneMax: number
}

/** Required guarantor count for a product cost under category thresholds. */
export function getGuarantorsCount(
  cost: number,
  thresholds: GuarantorThresholds = {
    guarantorFreeMax: DEFAULT_GUARANTOR_FREE_MAX,
    guarantorOneMax: DEFAULT_GUARANTOR_ONE_MAX,
  },
): GuarantorsCount {
  if (!Number.isFinite(cost)) return 0
  if (cost <= thresholds.guarantorFreeMax) return 0
  if (cost <= thresholds.guarantorOneMax) return 1
  return 2
}

/**
 * `standard` — markup table by term.
 * `clothing` — partner-only: client pays the cash price split into 3 or 6 months,
 * the installment company buys the item at a discount from the partner.
 */
export type CategoryCalcMode = 'standard' | 'clothing'

export const CALC_MODES: readonly CategoryCalcMode[] = ['standard', 'clothing']

/** Clothing mode periods; the partner discount for each is stored per category. */
export const CLOTHING_MONTHS = [3, 6] as const
export const DEFAULT_CLOTHING_DISCOUNT_3 = 13
export const DEFAULT_CLOTHING_DISCOUNT_6 = 20

export interface ClothingDiscounts {
  /** Percent off the cash price the installment company pays for a 3-month plan. */
  clothingDiscount3: number
  /** Same for a 6-month plan. */
  clothingDiscount6: number
}

export function getClothingDiscount(discounts: ClothingDiscounts, months: number): number | null {
  if (months === 3) return discounts.clothingDiscount3
  if (months === 6) return discounts.clothingDiscount6
  return null
}

export function parseCalcMode(value: unknown): CategoryCalcMode | undefined {
  return typeof value === 'string' && (CALC_MODES as readonly string[]).includes(value)
    ? (value as CategoryCalcMode)
    : undefined
}

export interface CategoryTermSetting {
  /** Installment length in months (1..MAX_TERM_MONTHS). */
  months: number
  /**
   * Monthly markup percent for this term.
   * `null` = term is disabled and must not appear in the calculator.
   */
  markupPercent: number | null
  /**
   * Minimum down payment as percent of cost for this term.
   * Ignored by calculator when `markupPercent` is null.
   */
  minDownPaymentPercent: number | null
}

export interface ProductCategory extends ClothingDiscounts {
  id: string
  /** `null` = global (non-partner) catalog. */
  partnerId: string | null
  name: string
  sortOrder: number
  isActive: boolean
  /**
   * When true, markup is calculated from full `cost`.
   * When false, markup is calculated from `cost - firstPayment`.
   */
  includeFirstPaymentInMarkup: boolean
  /** Inclusive lower bound of the product cost, in rubles. */
  amountMin: number
  /** Inclusive upper bound of the product cost, in rubles. */
  amountMax: number
  /** Inclusive: cost ≤ this → 0 guarantors. */
  guarantorFreeMax: number
  /** Inclusive: freeMax < cost ≤ this → 1 guarantor; above → 2. */
  guarantorOneMax: number
  calcMode: CategoryCalcMode
  createdAt: string
  updatedAt: string
}

export interface ProductCategoryWithTerms extends ProductCategory {
  terms: CategoryTermSetting[]
}

export interface ProductCategoryInput {
  name: string
  partnerId?: string | null
  sortOrder?: number
  isActive?: boolean
  includeFirstPaymentInMarkup?: boolean
  amountMin?: number
  amountMax?: number
  guarantorFreeMax?: number
  guarantorOneMax?: number
  calcMode?: CategoryCalcMode
}

export interface ProductCategoryUpdateInput {
  name?: string
  sortOrder?: number
  isActive?: boolean
  includeFirstPaymentInMarkup?: boolean
  amountMin?: number
  amountMax?: number
  guarantorFreeMax?: number
  guarantorOneMax?: number
}

export interface CategorySettingsUpdateInput {
  name: string
  isActive: boolean
  includeFirstPaymentInMarkup: boolean
  amountMin: number
  amountMax: number
  guarantorFreeMax: number
  guarantorOneMax: number
  /** Omitted = keep the stored mode. */
  calcMode?: CategoryCalcMode
  /** Omitted = keep the stored value. */
  clothingDiscount3?: number
  clothingDiscount6?: number
  terms: CategoryTermSetting[]
}

/** Public calculator payload for one category (enabled terms only). */
export interface PublicCategoryConfig extends ClothingDiscounts {
  id: string
  name: string
  includeFirstPaymentInMarkup: boolean
  amountMin: number
  amountMax: number
  guarantorFreeMax: number
  guarantorOneMax: number
  calcMode: CategoryCalcMode
  terms: Array<{
    months: number
    markupPercent: number
    minDownPaymentPercent: number
  }>
}

export interface PublicCalculatorConfig {
  scope: 'global' | 'partner'
  partnerId: string | null
  partnerName: string | null
  /** True when partner had no categories and global catalog was used. */
  fallbackToGlobal: boolean
  categories: PublicCategoryConfig[]
}
