'use client';

import { useId, useMemo, useState } from 'react';
import { computeEmi, EMI_LIMITS, formatInr, lakhCroreText, validateEmiInputs, type TenorUnit } from '../../lib/tools/emi';
import type { ToolEngineProps } from '../../lib/tools/registry';

/**
 * Education loan EMI calculator. Runs entirely in the browser: nothing is stored or sent anywhere and no personal data is asked.
 * The first render happens on the server with the example values, so the result and the year-wise table are in the HTML.
 * Optional config (tool config in the admin): default_amount, default_rate, default_tenor_years (used only when inside the allowed range).
 */
const EXAMPLE = { amount: 1_000_000, rate: 10, years: 5 };

function numberFrom(config: Record<string, unknown> | null, key: string, fallback: number, min: number, max: number) {
  const value = config?.[key];
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}

export default function EmiCalculator({ config }: ToolEngineProps) {
  const id = useId();
  const [amount, setAmount] = useState(String(numberFrom(config, 'default_amount', EXAMPLE.amount, EMI_LIMITS.amountMin, EMI_LIMITS.amountMax)));
  const [rate, setRate] = useState(String(numberFrom(config, 'default_rate', EXAMPLE.rate, EMI_LIMITS.rateMin, EMI_LIMITS.rateMax)));
  const [tenor, setTenor] = useState(String(Math.round(numberFrom(config, 'default_tenor_years', EXAMPLE.years, EMI_LIMITS.tenorYearsMin, EMI_LIMITS.tenorYearsMax))));
  const [unit, setUnit] = useState<TenorUnit>('years');
  const [note, setNote] = useState('');
  const [edited, setEdited] = useState(false);

  const { errors, value } = useMemo(() => validateEmiInputs(amount, rate, tenor, unit), [amount, rate, tenor, unit]);
  const result = useMemo(() => (value ? computeEmi(value.amount, value.rate, value.months) : null), [value]);

  const tenorMax = unit === 'years' ? EMI_LIMITS.tenorYearsMax : EMI_LIMITS.tenorMonthsMax;
  const touch = () => { setEdited(true); setNote(''); };

  const switchUnit = (next: TenorUnit) => {
    if (next === unit) return;
    const current = Number(tenor);
    if (Number.isFinite(current) && current > 0) {
      if (next === 'months') setTenor(String(current * 12));
      else {
        // Months that are not a whole number of years cannot be shown exactly, so say so instead of changing it silently.
        const years = Math.round(current / 12) || 1;
        setTenor(String(years));
        if (current % 12 !== 0) setNote(`${current} months is not a whole number of years: shown as ${years} year${years === 1 ? '' : 's'}. Use months for an exact tenor.`);
      }
    }
    setUnit(next);
  };

  const field = (name: 'amount' | 'rate' | 'tenor') => ({ id: `${id}-${name}`, errId: `${id}-${name}-err`, error: errors[name] });
  const fAmount = field('amount');
  const fRate = field('rate');
  const fTenor = field('tenor');

  return <section className="tools-emi" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`} className="tools-emi-title">Education loan EMI calculator</h2>
    <p className="tools-emi-example" role="note">{edited ? 'Your values are used below.' : 'The values shown are examples only. Replace them with your own loan details.'}</p>

    <div className="tools-emi-grid">
      <form className="tools-emi-form" onSubmit={(event) => event.preventDefault()} noValidate aria-label="Loan details">
        <div className="tools-emi-field">
          <label htmlFor={fAmount.id}>Loan amount (₹)</label>
          <input id={fAmount.id} type="number" inputMode="decimal" min={EMI_LIMITS.amountMin} max={EMI_LIMITS.amountMax} step={1000} value={amount}
            aria-invalid={Boolean(fAmount.error)} aria-describedby={`${fAmount.errId} ${fAmount.id}-hint`}
            onChange={(event) => { setAmount(event.target.value); touch(); }} />
          <input type="range" aria-label="Loan amount slider" min={EMI_LIMITS.amountMin} max={EMI_LIMITS.amountMax} step={10_000}
            value={Math.min(Math.max(Number(amount) || EMI_LIMITS.amountMin, EMI_LIMITS.amountMin), EMI_LIMITS.amountMax)}
            onChange={(event) => { setAmount(event.target.value); touch(); }} />
          <small id={`${fAmount.id}-hint`}>{value ? `${formatInr(value.amount)}${lakhCroreText(value.amount) ? ` (${lakhCroreText(value.amount)})` : ''}` : `Between ${formatInr(EMI_LIMITS.amountMin)} and ${formatInr(EMI_LIMITS.amountMax)}`}</small>
          <small id={fAmount.errId} className="tools-error" role={fAmount.error ? 'alert' : undefined}>{fAmount.error}</small>
        </div>

        <div className="tools-emi-field">
          <label htmlFor={fRate.id}>Interest rate (% per year)</label>
          <input id={fRate.id} type="number" inputMode="decimal" min={EMI_LIMITS.rateMin} max={EMI_LIMITS.rateMax} step={0.05} value={rate}
            aria-invalid={Boolean(fRate.error)} aria-describedby={`${fRate.errId} ${fRate.id}-hint`}
            onChange={(event) => { setRate(event.target.value); touch(); }} />
          <input type="range" aria-label="Interest rate slider" min={EMI_LIMITS.rateMin} max={EMI_LIMITS.rateMax} step={0.1}
            value={Math.min(Math.max(Number(rate) || EMI_LIMITS.rateMin, EMI_LIMITS.rateMin), EMI_LIMITS.rateMax)}
            onChange={(event) => { setRate(event.target.value); touch(); }} />
          <small id={`${fRate.id}-hint`}>Between {EMI_LIMITS.rateMin}% and {EMI_LIMITS.rateMax}%. Use the rate from your own loan offer.</small>
          <small id={fRate.errId} className="tools-error" role={fRate.error ? 'alert' : undefined}>{fRate.error}</small>
        </div>

        <div className="tools-emi-field">
          <div className="tools-emi-tenor-head">
            <label htmlFor={fTenor.id}>Loan tenor ({unit})</label>
            <fieldset className="tools-emi-unit">
              <legend className="tools-sr-only">Tenor unit</legend>
              <label><input type="radio" name={`${id}-unit`} checked={unit === 'years'} onChange={() => switchUnit('years')} /> Years</label>
              <label><input type="radio" name={`${id}-unit`} checked={unit === 'months'} onChange={() => switchUnit('months')} /> Months</label>
            </fieldset>
          </div>
          <input id={fTenor.id} type="number" inputMode="numeric" min={1} max={tenorMax} step={1} value={tenor}
            aria-invalid={Boolean(fTenor.error)} aria-describedby={`${fTenor.errId} ${fTenor.id}-hint`}
            onChange={(event) => { setTenor(event.target.value); touch(); }} />
          <input type="range" aria-label="Loan tenor slider" min={1} max={tenorMax} step={1}
            value={Math.min(Math.max(Number(tenor) || 1, 1), tenorMax)}
            onChange={(event) => { setTenor(event.target.value); touch(); }} />
          <small id={`${fTenor.id}-hint`}>{unit === 'years' ? `1 to ${EMI_LIMITS.tenorYearsMax} years` : `1 to ${EMI_LIMITS.tenorMonthsMax} months`}{value ? ` (${value.months} monthly instalments)` : ''}</small>
          <small id={fTenor.errId} className="tools-error" role={fTenor.error ? 'alert' : undefined}>{fTenor.error}</small>
          {note ? <small className="tools-note" role="status">{note}</small> : null}
        </div>
      </form>

      <div className="tools-emi-results" aria-live="polite">
        {result && value ? <>
          <div className="tools-emi-main">
            <span>Monthly EMI</span>
            <strong>{formatInr(result.emi)}</strong>
          </div>
          <dl className="tools-emi-stats">
            <div><dt>Total interest</dt><dd>{formatInr(result.totalInterest)}{lakhCroreText(result.totalInterest) ? <small> ({lakhCroreText(result.totalInterest)})</small> : null}</dd></div>
            <div><dt>Total payment</dt><dd>{formatInr(result.totalPayment)}{lakhCroreText(result.totalPayment) ? <small> ({lakhCroreText(result.totalPayment)})</small> : null}</dd></div>
            <div><dt>Principal</dt><dd>{formatInr(value.amount)}</dd></div>
          </dl>
          <div className="tools-emi-split">
            <svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label={`Of every ₹100 you repay, about ₹${result.principalShare.toFixed(0)} is principal and ₹${result.interestShare.toFixed(0)} is interest`}>
              <rect x="0" y="0" width={result.principalShare} height="10" className="tools-emi-bar-principal" />
              <rect x={result.principalShare} y="0" width={result.interestShare} height="10" className="tools-emi-bar-interest" />
            </svg>
            <ul>
              <li><span className="tools-swatch tools-emi-bar-principal" aria-hidden="true" /> Principal {result.principalShare.toFixed(1)}%</li>
              <li><span className="tools-swatch tools-emi-bar-interest" aria-hidden="true" /> Interest {result.interestShare.toFixed(1)}%</li>
            </ul>
          </div>
        </> : <p className="tools-emi-invalid" role="status">Fix the highlighted fields to see your EMI.</p>}
      </div>
    </div>

    {result ? <div className="tools-emi-schedule">
      <h3>Year-wise repayment schedule</h3>
      <div className="tools-table-scroll" role="region" aria-label="Year-wise repayment schedule" tabIndex={0}>
        <table>
          <caption className="tools-sr-only">Opening balance, principal paid, interest paid and closing balance for each year of the loan</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Opening balance</th><th scope="col">Principal paid</th><th scope="col">Interest paid</th><th scope="col">Closing balance</th></tr></thead>
          <tbody>
            {result.years.map((row) => <tr key={row.year}>
              <th scope="row">{row.year}</th>
              <td>{formatInr(row.opening)}</td><td>{formatInr(row.principal)}</td><td>{formatInr(row.interest)}</td><td>{formatInr(row.closing)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </div> : null}

    <p className="tools-emi-disclaimer">This is an estimate. Your bank&apos;s actual EMI can differ because of processing fees, moratorium and rate changes. Nothing you enter here is stored or sent anywhere.</p>
  </section>;
}
