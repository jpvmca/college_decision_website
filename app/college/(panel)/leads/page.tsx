import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Coins, Inbox, RotateCcw, Unlock, Wallet } from 'lucide-react';
import { getLeadsDashboard, getPanelContext } from '../../../../lib/college-panel';
import { formatIst } from '../../../../lib/college-panel-types';
import { LEAD_TABS, TAB_LABEL, credits, place } from '../../../../lib/college-leads-types';

export const metadata: Metadata = { title: 'Leads dashboard', robots: { index: false, follow: false } };

/** #78 Leads dashboard: balance, this month's spend, unlocks (total + per tab), available per tab, verified vs not, refunds, offer, recent unlocks. */
const OFFER_TAB_LABEL: Record<string, string> = { self: 'Your college', city: 'City', state: 'State', pan_india: 'Pan India' };
function offerScope(types?: string[]) {
  if (!types?.length || types.length >= 4) return 'every lead unlock';
  return `${types.map((t) => OFFER_TAB_LABEL[t] || t).join(', ')} lead unlocks`;
}

export default async function Page() {
  const ctx = (await getPanelContext())!;
  const dash = await getLeadsDashboard(ctx.college.id);
  if (!dash.ok) {
    const blocked = dash.code === 'LEADS_NOT_ENABLED' || dash.code === 'NO_WALLET';
    return <>
      <div className="cpn-head"><div><h1>Leads dashboard</h1></div></div>
      <div className="cpn-card"><h2>{blocked ? 'Leads are not open for your college yet' : 'Could not load your leads dashboard'}</h2><p className="muted">{dash.error || 'Please refresh the page.'}</p></div>
    </>;
  }
  const d = dash.data;
  const availableTotal = LEAD_TABS.reduce((a, t) => a + d.available_by_tab[t], 0);
  return <>
    <div className="cpn-head">
      <div><h1>Leads dashboard</h1><p>Credits, unlocks and new leads for {ctx.college.name}.</p></div>
      <div className="cpl-head-actions"><Link className="cpn-btn" href="/college/leads/available">Available Leads</Link><Link className="cpn-btn ghost" href="/college/leads/unlocked">Unlocked Leads</Link><Link className="cpn-btn ghost" href="/college/leads/alerts">Lead alerts</Link></div>
    </div>

    {d.active_offer
      ? <div className="cpl-offer-banner" role="status">Offer live: {d.active_offer.name ? `${d.active_offer.name} · ` : ''}{d.active_offer.discount_percent}% off {offerScope(d.active_offer.lead_types)}{d.active_offer.ends_at ? ` until ${new Date(d.active_offer.ends_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} IST` : ''}.</div>
      : <div className="cpl-offer-slot" aria-hidden="true" data-slot="active-offer" />}

    <div className="cpl-stats">
      <div className="cpl-stat"><Wallet size={18} aria-hidden="true" /><span>Credit balance</span><strong>{credits(d.wallet.balance)}</strong>
        {d.wallet.low_balance ? <Link href="/college/credits" className="cpl-stat-cta">Buy credits</Link> : <Link href="/college/credits" className="cpl-stat-link">Buy credits →</Link>}</div>
      <div className="cpl-stat"><Coins size={18} aria-hidden="true" /><span>Spent this month</span><strong>{credits(d.month_spend)}</strong><small>{d.month_unlocks} unlock{d.month_unlocks === 1 ? '' : 's'} this month</small></div>
      <div className="cpl-stat"><Unlock size={18} aria-hidden="true" /><span>Leads unlocked</span><strong>{d.unlocked_total}</strong><small>all time</small></div>
      <div className="cpl-stat"><Inbox size={18} aria-hidden="true" /><span>Available now</span><strong>{availableTotal}</strong><small>across all tabs</small></div>
      <div className="cpl-stat"><BadgeCheck size={18} aria-hidden="true" /><span>Verified / not verified</span><strong>{d.verified_unlocks} / {d.unverified_unlocks}</strong><small>unlocked leads</small></div>
      <div className="cpl-stat"><RotateCcw size={18} aria-hidden="true" /><span>Refunded leads</span><strong>{d.refunded_count}</strong>{d.refund_pending_count ? <small>{d.refund_pending_count} refund request{d.refund_pending_count === 1 ? '' : 's'} pending</small> : null}</div>
    </div>

    {d.refund_notices?.length ? <section className="cpn-card cpl-refund-notices" aria-label="Refund updates">
      <h2>Refund updates</h2>
      <ul>{d.refund_notices.map((n) => <li key={n.refund_id} className={n.status}>
        {n.status === 'approved'
          ? <><span className="cpl-badge refunded">Refunded</span> {credits(n.refund_amount ?? 0)} credits have been refunded to your wallet. <span className="muted small">{n.student_name || 'Student'} · {n.course_name || ''} · {formatIst(n.reviewed_at)}</span></>
          : <><span className="cpl-badge rejected">Refund rejected</span> {n.student_name || 'Student'} · {n.course_name || ''}{n.admin_note ? <> — <em>{n.admin_note}</em></> : null} <span className="muted small">{formatIst(n.reviewed_at)}</span></>}
      </li>)}</ul>
      <p style={{ marginBottom: 0 }}><Link href="/college/leads/unlocked">View unlocked leads →</Link></p>
    </section> : null}

    <section className="cpn-card">
      <h2>By tab</h2>
      <table className="cpn-table cpl-tab-table">
        <thead><tr><th>Tab</th><th>Available now</th><th>Unlocked</th><th></th></tr></thead>
        <tbody>{LEAD_TABS.map((t) => <tr key={t}>
          <td><span className={`cpl-badge tab-${t}`}>{TAB_LABEL[t]}</span></td>
          <td>{d.available_by_tab[t]}</td>
          <td>{d.unlocked_by_tab[t]}</td>
          <td><Link href={`/college/leads/available?tab=${t}`}>View →</Link></td>
        </tr>)}</tbody>
      </table>
    </section>

    <section className="cpn-card">
      <h2>Recent unlocks</h2>
      {d.recent_unlocks.length ? <table className="cpn-table">
        <thead><tr><th>Student</th><th>Course</th><th>Location</th><th>Tab</th><th>Credits</th><th>Unlocked</th></tr></thead>
        <tbody>{d.recent_unlocks.map((r) => <tr key={r.unlock_id}>
          <td>{r.name || 'Student'}{r.is_refunded ? <> <span className="cpl-badge refunded">Refunded</span></> : null}</td>
          <td>{r.course.name || '—'}</td>
          <td>{place(r.city, r.state)}</td>
          <td><span className={`cpl-badge tab-${r.tab}`}>{TAB_LABEL[r.tab]}</span></td>
          <td>{credits(r.price.final_price)}</td>
          <td>{formatIst(r.unlocked_at)}</td>
        </tr>)}</tbody>
      </table> : <p className="muted">No unlocks yet. Open <Link href="/college/leads/available">Available Leads</Link> and try the free demo lead to see how it works.</p>}
      {d.recent_unlocks.length ? <p style={{ marginBottom: 0 }}><Link href="/college/leads/unlocked">All unlocked leads →</Link></p> : null}
    </section>
  </>;
}
