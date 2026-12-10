export const MIN_COST = 10000;
export const MAX_COST = 300000;
export const MAX_TERM_MONTHS = 24;
/** Upper bound for the down-payment slider, as a share of cost. */
export const MAX_FIRST_PAYMENT_SHARE = 0.8;

/** Inclusive: cost ≤ freeMax → 0 guarantors (legacy default: never free). */
export const DEFAULT_GUARANTOR_FREE_MAX = 0;
/** Inclusive: freeMax < cost ≤ oneMax → 1; above → 2. */
export const DEFAULT_GUARANTOR_ONE_MAX = 100000;

export type GuarantorsCount = 0 | 1 | 2;

export type GuarantorThresholds = {
  guarantorFreeMax: number;
  guarantorOneMax: number;
};

export type CalculatorTerm = {
  months: number;
  markupPercent: number;
  minDownPaymentPercent: number;
};

export const DEFAULT_CLOTHING_DISCOUNT_3 = 13;
export const DEFAULT_CLOTHING_DISCOUNT_6 = 20;

/** `clothing` is partner-only: see `calculateClothingInstallment`. */
export type CalculatorMode = "standard" | "clothing";

export type CalculatorCategory = {
  id: string;
  name: string;
  calcMode: CalculatorMode;
  /** Clothing mode: percent off the cash price for the installment company, per period. */
  clothingDiscount3: number;
  clothingDiscount6: number;
  includeFirstPaymentInMarkup: boolean;
  /** Inclusive product-cost bounds, in rubles. */
  amountMin: number;
  amountMax: number;
  guarantorFreeMax: number;
  guarantorOneMax: number;
  terms: CalculatorTerm[];
};

export type CategorySpotlight = {
  id: string;
  name: string;
  amountLabel: string;
  termLabel: string;
  downPaymentLabel: string;
};

export type CalculatorConfig = {
  scope: "global" | "partner";
  partnerId: string | null;
  partnerName: string | null;
  fallbackToGlobal: boolean;
  categories: CalculatorCategory[];
};

export const FALLBACK_CATEGORY_ID = "fallback";

/** Mirrors the server's seeded "Общая" category; used only when the API returns nothing. */
export function buildDefaultTerms(): CalculatorTerm[] {
  const terms: CalculatorTerm[] = [];
  for (let months = 3; months <= MAX_TERM_MONTHS; months += 1) {
    let minDownPaymentPercent = 0;
    if (months >= 24) minDownPaymentPercent = 50;
    else if (months >= 20) minDownPaymentPercent = 40;
    else if (months >= 13) minDownPaymentPercent = 30;
    else if (months >= 9) minDownPaymentPercent = 20;

    terms.push({
      months,
      markupPercent: Number((5 - (months - 3) * 0.1).toFixed(2)),
      minDownPaymentPercent,
    });
  }
  return terms;
}

export const FALLBACK_CATEGORY: CalculatorCategory = {
  id: FALLBACK_CATEGORY_ID,
  name: "Общая",
  calcMode: "standard",
  clothingDiscount3: DEFAULT_CLOTHING_DISCOUNT_3,
  clothingDiscount6: DEFAULT_CLOTHING_DISCOUNT_6,
  includeFirstPaymentInMarkup: true,
  amountMin: MIN_COST,
  amountMax: MAX_COST,
  guarantorFreeMax: DEFAULT_GUARANTOR_FREE_MAX,
  guarantorOneMax: DEFAULT_GUARANTOR_ONE_MAX,
  terms: buildDefaultTerms(),
};

function formatSpotlightNumber(value: number): string {
  return value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
}

function formatBound(min: number, max: number, format: (value: number) => string, suffix = ""): string {
  if (min === max) return `${format(min)}${suffix}`;
  return `${format(min)} – ${format(max)}${suffix}`;
}

/** Amount, term and minimum down-payment window for the first landing block. */
export function getCategorySpotlight(category: CalculatorCategory): CategorySpotlight {
  const amountMin = Number.isFinite(category.amountMin) ? category.amountMin : MIN_COST;
  const amountMax = Number.isFinite(category.amountMax) ? category.amountMax : MAX_COST;
  let termMin = category.terms[0]?.months ?? 0;
  let termMax = termMin;
  let downMin = category.terms[0]?.minDownPaymentPercent ?? 0;
  let downMax = downMin;

  for (const term of category.terms) {
    if (term.months < termMin) termMin = term.months;
    if (term.months > termMax) termMax = term.months;
    if (term.minDownPaymentPercent < downMin) downMin = term.minDownPaymentPercent;
    if (term.minDownPaymentPercent > downMax) downMax = term.minDownPaymentPercent;
  }

  return {
    id: category.id,
    name: category.name,
    amountLabel: formatBound(amountMin, amountMax, (value) => value.toLocaleString("ru-RU")),
    termLabel: formatBound(termMin, termMax, (value) => String(value), " мес."),
    downPaymentLabel: formatBound(downMin, downMax, formatSpotlightNumber, "%"),
  };
}

export type CalculationResult = {
  monthlyPayment: number;
  summaryPayment: number;
  monthlyAdditionalPayment: number;
  markupPercent: number;
};

export function getGuarantorsCount(
  cost: number,
  thresholds: GuarantorThresholds = {
    guarantorFreeMax: DEFAULT_GUARANTOR_FREE_MAX,
    guarantorOneMax: DEFAULT_GUARANTOR_ONE_MAX,
  },
): GuarantorsCount {
  if (!Number.isFinite(cost)) return 0;
  if (cost <= thresholds.guarantorFreeMax) return 0;
  if (cost <= thresholds.guarantorOneMax) return 1;
  return 2;
}

function formatRubles(value: number): string {
  return `${value.toLocaleString("ru-RU")} руб`;
}

/** Landing cards describing guarantor rules for a category. */
export function getGuarantorRequirementCards(category: CalculatorCategory): Array<{ title: string; text: string }> {
  const freeMax = Number.isFinite(category.guarantorFreeMax)
    ? category.guarantorFreeMax
    : DEFAULT_GUARANTOR_FREE_MAX;
  const oneMax = Number.isFinite(category.guarantorOneMax)
    ? category.guarantorOneMax
    : DEFAULT_GUARANTOR_ONE_MAX;
  const amountMin = Number.isFinite(category.amountMin) ? category.amountMin : MIN_COST;
  const amountMax = Number.isFinite(category.amountMax) ? category.amountMax : MAX_COST;
  const cards: Array<{ title: string; text: string }> = [];

  if (freeMax >= amountMin) {
    cards.push({
      title: "Без поручителей",
      text: `Если сумма до ${formatRubles(freeMax)} включительно, поручители не нужны.`,
    });
  }

  if (oneMax > freeMax) {
    const fromLabel =
      freeMax >= amountMin ? `свыше ${formatRubles(freeMax)} и ` : "";
    cards.push({
      title: "Один поручитель",
      text: `Если сумма ${fromLabel}до ${formatRubles(oneMax)} включительно, нужен один поручитель.`,
    });
  }

  if (oneMax < amountMax) {
    cards.push({
      title: "Два поручителя",
      text: `Если сумма свыше ${formatRubles(oneMax)}, нужны два поручителя.`,
    });
  }

  if (cards.length === 0) {
    const count = getGuarantorsCount(amountMin, { guarantorFreeMax: freeMax, guarantorOneMax: oneMax });
    if (count === 0) {
      cards.push({ title: "Без поручителей", text: "Для этой категории поручители не требуются." });
    } else if (count === 1) {
      cards.push({ title: "Один поручитель", text: "Для этой категории нужен один поручитель." });
    } else {
      cards.push({ title: "Два поручителя", text: "Для этой категории нужны два поручителя." });
    }
  }

  return cards;
}

export function roundToNearestHundred(value: number): number {
  return Math.round(value / 100) * 100;
}

export function roundToLowerHundred(value: number): number {
  return Math.floor(value / 100) * 100;
}

export function roundToUpperHundred(value: number): number {
  return Math.ceil(value / 100) * 100;
}

/** Minimum down payment in rubles, rounded up to a hundred so it always satisfies the server check. */
export function getMinFirstPayment(cost: number, minDownPaymentPercent: number): number {
  if (cost <= 0 || minDownPaymentPercent <= 0) return 0;
  return Math.min(roundToUpperHundred((cost * minDownPaymentPercent) / 100), cost);
}

export function getMaxFirstPayment(cost: number, minFirstPayment: number): number {
  return Math.max(roundToNearestHundred(cost * MAX_FIRST_PAYMENT_SHARE), minFirstPayment);
}

/** Closest available term to `months`; ties go to the longer term. */
export function snapToTerm(terms: CalculatorTerm[], months: number): CalculatorTerm {
  let best = terms[0];
  for (const term of terms) {
    const diff = Math.abs(term.months - months);
    const bestDiff = Math.abs(best.months - months);
    if (diff < bestDiff || (diff === bestDiff && term.months > best.months)) {
      best = term;
    }
  }
  return best;
}

export function costScaleMidpoint(minCost: number, maxCost: number): number {
  if (minCost === MIN_COST && maxCost === MAX_COST) return 150_000;
  return Math.round((minCost + maxCost) / 2);
}

export function sliderToCost(position: number, minCost = MIN_COST, maxCost = MAX_COST): number {
  if (minCost === MIN_COST && maxCost === MAX_COST) {
    if (position <= 50) {
      const raw = MIN_COST + (position / 50) * 140000;
      return Math.round(raw / 500) * 500;
    }

    const raw = 150000 + ((position - 50) / 50) * 150000;
    return Math.round(raw / 5000) * 5000;
  }

  const min = Math.min(minCost, maxCost);
  const max = Math.max(minCost, maxCost);
  if (position <= 0) return min;
  if (position >= 100) return max;

  const mid = min + (max - min) / 2;
  const raw = position <= 50 ? min + (position / 50) * (mid - min) : mid + ((position - 50) / 50) * (max - mid);
  const step = max - min >= 200_000 ? 5_000 : max - min >= 20_000 ? 500 : 100;
  return Math.min(max, Math.max(min, Math.round(raw / step) * step));
}

export function costToSlider(value: number, minCost = MIN_COST, maxCost = MAX_COST): number {
  if (minCost === MIN_COST && maxCost === MAX_COST) {
    if (value <= 150000) {
      return ((value - MIN_COST) / 140000) * 50;
    }

    return 50 + ((value - 150000) / 150000) * 50;
  }

  const min = Math.min(minCost, maxCost);
  const max = Math.max(minCost, maxCost);
  const clamped = Math.min(max, Math.max(min, value));
  const mid = min + (max - min) / 2;
  if (clamped <= mid) {
    const span = mid - min;
    return span <= 0 ? 0 : ((clamped - min) / span) * 50;
  }
  const span = max - mid;
  return span <= 0 ? 100 : 50 + ((clamped - mid) / span) * 50;
}

/** Same formula as murabaha_server/src/services/calculator.ts. */
export function calculateInstallment({
  cost,
  firstPayment,
  period,
  markupPercent,
  includeFirstPaymentInMarkup,
}: {
  cost: number;
  firstPayment: number;
  period: number;
  markupPercent: number;
  includeFirstPaymentInMarkup: boolean;
}): CalculationResult {
  if (cost <= 0 || period <= 0) {
    return { monthlyPayment: 0, summaryPayment: 0, monthlyAdditionalPayment: 0, markupPercent };
  }

  const markupBase = includeFirstPaymentInMarkup ? cost : Math.max(cost - firstPayment, 0);
  const markupAmount = markupBase * (markupPercent / 100) * period;

  // Round monthly DOWN so rounding loss is always on our side, never the user's
  const monthlyPayment = roundToLowerHundred((cost + markupAmount - firstPayment) / period);
  const summaryPayment = firstPayment + monthlyPayment * period;

  return {
    monthlyPayment,
    summaryPayment,
    monthlyAdditionalPayment: roundToLowerHundred(markupAmount / period),
    markupPercent,
  };
}

export const CLOTHING_MONTHS = [3, 6] as const;

export type ClothingMonths = (typeof CLOTHING_MONTHS)[number];

export function getClothingDiscount(category: CalculatorCategory, months: ClothingMonths): number {
  return months === 3 ? category.clothingDiscount3 : category.clothingDiscount6;
}

export type ClothingResult = {
  companyCost: number;
  discountPercent: number;
  monthlyPayment: number;
  summaryPayment: number;
};

export function roundDownTo50(value: number): number {
  return Math.floor(value / 50) * 50;
}

export function roundUpTo50(value: number): number {
  return Math.ceil(value / 50) * 50;
}

/**
 * Same formula as murabaha_server/src/services/calculator.ts.
 * The client pays the cash price with no markup; the down payment only shrinks the monthly part.
 */
export function calculateClothingInstallment({
  cashPrice,
  firstPayment,
  period,
  discountPercent,
}: {
  cashPrice: number;
  firstPayment: number;
  period: number;
  discountPercent: number;
}): ClothingResult {
  if (cashPrice <= 0) {
    return { companyCost: 0, discountPercent, monthlyPayment: 0, summaryPayment: 0 };
  }

  const paidUpfront = Math.min(Math.max(firstPayment, 0), cashPrice);
  const monthlyPayment = roundUpTo50((cashPrice - paidUpfront) / period);
  return {
    companyCost: roundDownTo50(cashPrice * (1 - discountPercent / 100)),
    discountPercent,
    monthlyPayment,
    summaryPayment: paidUpfront + monthlyPayment * period,
  };
}
