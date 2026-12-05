/**
 * Education-loan EMI maths (pure functions, no I/O). Used by components/tools/EmiCalculator.tsx and scripts/test-emi.ts.
 * Nothing here rounds: callers round only for display.
 */
export const EMI_LIMITS = {
  amountMin: 10_000,
  amountMax: 50_000_000,
  rateMin: 1,
  rateMax: 30,
  tenorYearsMin: 1,
  tenorYearsMax: 30,
  tenorMonthsMin: 1,
  tenorMonthsMax: 360
} as const;

export type TenorUnit = 'years' | 'months';

export type EmiYear = { year: number; opening: number; principal: number; interest: number; closing: number };
export type EmiResult = {
  emi: number;
  months: number;
  totalPayment: number;
  totalInterest: number;
  /** Share of the total payment, 0-100. */
  principalShare: number;
  interestShare: number;
  years: EmiYear[];
};

/** EMI = P*r*(1+r)^n / ((1+r)^n - 1), r = annual/12/100; P/n when the rate is 0. */
export function monthlyEmi(principal: number, annualRatePercent: number, months: number): number {
  const r = annualRatePercent / 12 / 100;
  if (r === 0) return principal / months;
  const growth = Math.pow(1 + r, months);
  return (principal * r * growth) / (growth - 1);
}

export function computeEmi(principal: number, annualRatePercent: number, months: number): EmiResult {
  const r = annualRatePercent / 12 / 100;
  const emi = monthlyEmi(principal, annualRatePercent, months);
  const totalPayment = emi * months;
  const totalInterest = totalPayment - principal;

  const years: EmiYear[] = [];
  let balance = principal;
  let current: EmiYear | null = null;
  for (let month = 1; month <= months; month += 1) {
    if (!current) current = { year: Math.ceil(month / 12), opening: balance, principal: 0, interest: 0, closing: balance };
    const interest = balance * r;
    // The last month clears whatever is left, so floating-point drift never leaves a balance behind.
    const principalPart = month === months ? balance : emi - interest;
    balance = month === months ? 0 : balance - principalPart;
    current.principal += principalPart;
    current.interest += interest;
    current.closing = balance;
    if (month % 12 === 0 || month === months) {
      years.push(current);
      current = null;
    }
  }
  return {
    emi, months, totalPayment, totalInterest,
    principalShare: (principal / totalPayment) * 100,
    interestShare: (totalInterest / totalPayment) * 100,
    years
  };
}

export type EmiFieldErrors = { amount?: string; rate?: string; tenor?: string };
export type EmiParsed = { amount: number; rate: number; months: number };

function parseNumber(raw: string): number {
  const text = raw.trim();
  return text === '' ? Number.NaN : Number(text);
}

/** Validates the raw text of the three inputs. Nothing is clamped: an out-of-range value is an error. */
export function validateEmiInputs(rawAmount: string, rawRate: string, rawTenor: string, unit: TenorUnit): { errors: EmiFieldErrors; value: EmiParsed | null } {
  const errors: EmiFieldErrors = {};
  const amount = parseNumber(rawAmount);
  const rate = parseNumber(rawRate);
  const tenor = parseNumber(rawTenor);
  const inr = (n: number) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;

  if (!Number.isFinite(amount)) errors.amount = 'Enter the loan amount in rupees.';
  else if (amount < EMI_LIMITS.amountMin || amount > EMI_LIMITS.amountMax) errors.amount = `Loan amount must be between ${inr(EMI_LIMITS.amountMin)} and ${inr(EMI_LIMITS.amountMax)}.`;

  if (!Number.isFinite(rate)) errors.rate = 'Enter the annual interest rate in %.';
  else if (rate < EMI_LIMITS.rateMin || rate > EMI_LIMITS.rateMax) errors.rate = `Interest rate must be between ${EMI_LIMITS.rateMin}% and ${EMI_LIMITS.rateMax}% a year.`;

  const [min, max] = unit === 'years' ? [EMI_LIMITS.tenorYearsMin, EMI_LIMITS.tenorYearsMax] : [EMI_LIMITS.tenorMonthsMin, EMI_LIMITS.tenorMonthsMax];
  if (!Number.isFinite(tenor)) errors.tenor = `Enter the tenor in ${unit}.`;
  else if (!Number.isInteger(tenor)) errors.tenor = `Tenor must be a whole number of ${unit}.`;
  else if (tenor < min || tenor > max) errors.tenor = `Tenor must be between ${min} and ${max} ${unit}.`;

  if (errors.amount || errors.rate || errors.tenor) return { errors, value: null };
  return { errors, value: { amount, rate, months: unit === 'years' ? tenor * 12 : tenor } };
}

const inrNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** "₹12,34,568" (Indian digit grouping, rounded to whole rupees for display). */
export function formatInr(value: number): string {
  return `₹${inrNumber.format(Math.round(value))}`;
}

/** "12.50 lakh" / "1.25 crore" for amounts of a lakh or more, otherwise an empty string. */
export function lakhCroreText(value: number): string {
  const amount = Math.abs(value);
  const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, '');
  if (amount >= 10_000_000) return `${trim(value / 10_000_000)} crore`;
  if (amount >= 100_000) return `${trim(value / 100_000)} lakh`;
  return '';
}
