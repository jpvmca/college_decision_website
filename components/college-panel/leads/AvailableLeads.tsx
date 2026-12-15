'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, RefreshCw, Unlock } from 'lucide-react';
import {
  LEAD_TABS, LEADS_BLOCKED_CODES, TAB_HINT, TAB_LABEL, credits, leadAge, place,
  type FilterOptions, type LeadTab, type MaskedLead, type TabCounts, type UnlockedLead
} from '../../../lib/college-leads-types';
import { BUY_CREDITS_HREF, COPY, ConfirmUnlock, ContactButtons, PriceTag, Toasts, VerifiedBadge, useToasts } from './LeadsUi';
import DemoLead from './DemoLead';
import { LeadApiError, leadsApi, leadsBase, qs } from './leads-client';

type Filters = { course_id: string; from: string; to: string; state_id: string; city_id: string; verified: 'all' | 'verified' | 'unverified' };
const EMPTY_FILTERS: Filters = { course_id: '', from: '', to: '', state_id: '', city_id: '', verified: 'all' };
const PER_PAGE = 20;
const POLL_MS = 15_000;

type ListResponse = { data: MaskedLead[]; meta: { total: number; page: number; per_page: number }; counts: TabCounts; filtered_counts: TabCounts; wallet_balance: number; wallet_frozen: boolean };
type UnlockResponse = { data: { lead: UnlockedLead; wallet_balance: number; already_unlocked: boolean } };
type AvailabilityResponse = { data: { available: number[]; unavailable: number[]; unlocked: number[] } };
type CardState = { kind: 'unlocked'; lead: UnlockedLead } | { kind: 'claimed' };

/** Tell the panel shell (sidebar chip) about a new balance / available total without a reload. */
function announce(detail: { balance?: number; availableDelta?: number }) {
  window.dispatchEvent(new CustomEvent('cpl-wallet', { detail }));
}

export default function AvailableLeads({ instituteId, initialTab, highlightId, filterOptions, initialBalance }: {
  instituteId: number; initialTab: LeadTab; highlightId: number | null; filterOptions: FilterOptions; initialBalance: number;
}) {
  const base = leadsBase(instituteId);
  const [tab, setTab] = useState<LeadTab>(initialTab);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [leads, setLeads] = useState<MaskedLead[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<TabCounts>({ self: 0, city: 0, state: 0, pan_india: 0 });
  const [filtered, setFiltered] = useState<TabCounts | null>(null);
  const [balance, setBalance] = useState(initialBalance);
  const [frozen, setFrozen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ text: string; blocked: boolean } | null>(null);
  const [cards, setCards] = useState<Record<number, CardState>>({});
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [confirm, setConfirm] = useState<MaskedLead | null>(null);
  const [busy, setBusy] = useState(false);
  const { toasts, push, dismiss } = useToasts();
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    setLoading(true);
    try {
      const res = await leadsApi<ListResponse>(`${base}/available${qs({ tab, ...filters, page, per_page: PER_PAGE })}`);
      if (seq !== loadSeq.current) return;
      setLeads(res.data); setTotal(res.meta.total); setCounts(res.counts); setFiltered(res.filtered_counts);
      setBalance(res.wallet_balance); setFrozen(res.wallet_frozen); setCards({}); setHidden(new Set()); setError(null);
      announce({ balance: res.wallet_balance });
    } catch (e) {
      if (seq !== loadSeq.current) return;
      const blocked = e instanceof LeadApiError && LEADS_BLOCKED_CODES.includes(e.code || '');
      setError({ text: e instanceof Error ? e.message : 'Could not load leads.', blocked });
      setLeads([]);
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [base, tab, filters, page]);

  useEffect(() => { void load(); }, [load]);

  // Keep ?tab= in the address bar (shareable / the alert email deep link uses ?tab=&lead=).
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    if (!highlightId) url.searchParams.delete('lead');
    window.history.replaceState(null, '', url.toString());
  }, [tab, highlightId]);

  // Scroll a deep-linked lead into view once (highlighted via CSS; never auto-unlocked, #67).
  useEffect(() => {
    if (!highlightId || loading) return;
    document.getElementById(`lead-${highlightId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlightId, loading]);

  const markClaimed = useCallback((ids: number[], autoHide: boolean) => {
    if (!ids.length) return;
    setCards((c) => { const next = { ...c }; for (const id of ids) if (!next[id]) next[id] = { kind: 'claimed' }; return next; });
    setCounts((c) => ({ ...c, [tab]: Math.max(0, c[tab] - ids.length) }));
    announce({ availableDelta: -ids.length });
    if (autoHide) setTimeout(() => setHidden((h) => { const n = new Set(h); ids.forEach((id) => n.add(id)); return n; }), 6000);
  }, [tab]);

  // #18 live check: every 15 s (tab visible) on City / State / Pan India, ask which visible cards were claimed meanwhile.
  const watchIds = useMemo(() => leads.filter((l) => !cards[l.id] && !hidden.has(l.id)).map((l) => l.id), [leads, cards, hidden]);
  useEffect(() => {
    if (tab === 'self' || !watchIds.length) return;
    let stopped = false;
    const check = async () => {
      if (document.hidden || stopped) return;
      try {
        const res = await leadsApi<AvailabilityResponse>(`${base}/availability-check?ids=${watchIds.join(',')}`);
        if (stopped) return;
        const gone = res.data.unavailable;
        if (gone.length) { push(COPY.claimed, 'warn'); markClaimed(gone, true); }
        if (res.data.unlocked.length) setHidden((h) => { const n = new Set(h); res.data.unlocked.forEach((id) => n.add(id)); return n; });
      } catch { /* next tick */ }
    };
    const timer = setInterval(check, POLL_MS);
    const onVisible = () => { if (!document.hidden) void check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [tab, watchIds, base, push, markClaimed]);

  const doUnlock = async (lead: MaskedLead) => {
    setBusy(true);
    try {
      const res = await leadsApi<UnlockResponse>(`${base}/${lead.id}/unlock`, { method: 'POST' });
      setCards((c) => ({ ...c, [lead.id]: { kind: 'unlocked', lead: res.data.lead } }));
      setBalance(res.data.wallet_balance);
      if (!res.data.already_unlocked) { setCounts((c) => ({ ...c, [tab]: Math.max(0, c[tab] - 1) })); announce({ balance: res.data.wallet_balance, availableDelta: -1 }); }
      else announce({ balance: res.data.wallet_balance });
      push(res.data.already_unlocked ? 'You had already unlocked this lead. No credits were charged.' : `Lead unlocked for ${credits(res.data.lead.price.final_price)} credits.`, 'ok');
      setConfirm(null);
    } catch (e) {
      const err = e instanceof LeadApiError ? e : null;
      if (err?.status === 409 || err?.code === 'LEAD_UNAVAILABLE') {
        setConfirm(null);
        push(COPY.claimed, 'warn');
        markClaimed([lead.id], false); // stays as "no longer available" until refresh (#17)
      } else if (err?.code === 'INSUFFICIENT_CREDITS') {
        const b = Number(err.body.balance);
        if (Number.isFinite(b)) { setBalance(b); announce({ balance: b }); }
        push(COPY.short, 'err');
      } else {
        setConfirm(null);
        push(e instanceof Error ? e.message : 'Could not unlock this lead.', 'err');
      }
    } finally {
      setBusy(false);
    }
  };

  const setFilter = (patch: Partial<Filters>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const cities = filters.state_id ? filterOptions.cities.filter((c) => String(c.state_id) === filters.state_id) : filterOptions.cities;
  const anyFilter = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS);
  const totalAvailable = LEAD_TABS.reduce((a, t) => a + counts[t], 0);
  const visible = leads.filter((l) => !hidden.has(l.id));
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  if (error?.blocked) {
    return <div className="cpn-card"><h2>Leads are not open for your college yet</h2><p className="muted">{error.text}</p><p className="muted">Once your claim is approved you get a credit wallet and can unlock student leads here.</p></div>;
  }

  return <div className="cpl-available">
    <Toasts toasts={toasts} dismiss={dismiss} />
    <div className="cpl-tabs" role="tablist" aria-label="Lead tabs">
      {LEAD_TABS.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => { setTab(t); setPage(1); }} title={TAB_HINT[t]}>
        {TAB_LABEL[t]} <span className="cpl-tab-count" aria-label={`${counts[t]} available`}>{counts[t]}</span>
      </button>)}
      <span className="cpl-balance-pill" title="Your credit balance">Balance: <strong>{credits(balance)}</strong> credits</span>
    </div>
    <p className="cpl-tab-hint muted small">{TAB_HINT[tab]} Newest first.{anyFilter && filtered ? ` ${filtered[tab]} match your filters.` : ''}</p>

    <div className="cpl-filters" aria-label="Filters">
      <label>Course
        <select value={filters.course_id} onChange={(e) => setFilter({ course_id: e.target.value })}>
          <option value="">All courses</option>
          {filterOptions.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>From<input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter({ from: e.target.value })} /></label>
      <label>To<input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter({ to: e.target.value })} /></label>
      <label>State
        <select value={filters.state_id} onChange={(e) => setFilter({ state_id: e.target.value, city_id: '' })}>
          <option value="">All states</option>
          {filterOptions.states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>City
        <select value={filters.city_id} onChange={(e) => setFilter({ city_id: e.target.value })}>
          <option value="">All cities</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Verification
        <select value={filters.verified} onChange={(e) => setFilter({ verified: e.target.value as Filters['verified'] })}>
          <option value="all">All</option>
          <option value="verified">Mobile verified</option>
          <option value="unverified">Not verified</option>
        </select>
      </label>
      <div className="cpl-filter-actions">
        {anyFilter ? <button type="button" className="cpn-btn small ghost" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}>Clear</button> : null}
        <button type="button" className="cpn-btn small ghost" onClick={() => void load()} aria-label="Refresh"><RefreshCw size={14} aria-hidden="true" /> Refresh</button>
      </div>
    </div>

    {frozen ? <div className="cpl-notice err">Your credit wallet is frozen, so leads cannot be unlocked. Please contact <Link href="/college/support">support</Link>.</div> : null}
    {error ? <div className="cpn-alert err">{error.text}</div> : null}

    <DemoLead balance={balance} defaultOpen={!loading && totalAvailable === 0} key={!loading && totalAvailable === 0 ? 'open' : 'closed'} />

    {loading ? <div className="cpl-grid">{[0, 1, 2].map((i) => <div key={i} className="cpl-card skeleton" aria-hidden="true" />)}</div>
      : visible.length ? <div className="cpl-grid">
        {visible.map((lead) => {
          const state = cards[lead.id];
          if (state?.kind === 'claimed') {
            return <article key={lead.id} id={`lead-${lead.id}`} className="cpl-card claimed" aria-live="polite">
              <p className="cpl-claimed-text">{COPY.noLonger}</p>
              <small className="muted">{lead.course.name} · {place(lead.city, lead.state)}</small>
            </article>;
          }
          const unlocked = state?.kind === 'unlocked' ? state.lead : null;
          return <article key={lead.id} id={`lead-${lead.id}`} className={`cpl-card${unlocked ? ' unlocked' : ''}${highlightId === lead.id ? ' highlight' : ''}`}>
            <div className="cpl-card-top">
              <div>
                <h3>{unlocked ? unlocked.name || lead.name : lead.name}</h3>
                <div className="cpl-card-badges"><VerifiedBadge verified={lead.is_verified} />{!unlocked && lead.offer ? <span className="cpl-badge offer" title={lead.offer.name || 'Offer'}>{lead.offer.name ? `${lead.offer.name} · ` : ''}{lead.offer.discount_percent}% off</span> : null}</div>
              </div>
              {unlocked ? <PriceTag base={unlocked.price.base_price} final={unlocked.price.final_price} /> : <PriceTag base={lead.original_price ?? lead.base_price} final={lead.final_price} discounted={Boolean(lead.offer)} />}
            </div>
            <dl className="cpl-facts">
              <div><dt>Course</dt><dd>{lead.course.name || '—'}</dd></div>
              <div><dt>Location</dt><dd>{place(lead.city, lead.state)}</dd></div>
              {lead.exam_name || lead.exam_score ? <div><dt>Exam &amp; score</dt><dd>{[lead.exam_name, lead.exam_score].filter(Boolean).join(' · ')}</dd></div> : null}
              <div><dt>Lead age</dt><dd>{leadAge(lead.created_at)}</dd></div>
              <div><dt>Phone</dt><dd>{unlocked ? unlocked.mobile || '—' : lead.phone_masked || '—'}</dd></div>
              <div><dt>Email</dt><dd className="cpl-break">{unlocked ? unlocked.email || '—' : lead.email_masked || '—'}</dd></div>
            </dl>
            <div className="cpl-card-actions">
              {unlocked ? <>
                <span className="cpl-ok"><Unlock size={15} aria-hidden="true" /> Unlocked</span>
                <ContactButtons mobile={unlocked.mobile} />
                <Link href="/college/leads/unlocked" className="small">Open in Unlocked Leads →</Link>
              </> : <button type="button" className="cpn-btn" disabled={frozen} onClick={() => setConfirm(lead)}><Lock size={15} aria-hidden="true" /> Unlock</button>}
            </div>
          </article>;
        })}
      </div>
      : <div className="cpn-card cpl-empty">
        <h2>No {TAB_LABEL[tab]} leads right now</h2>
        <p className="muted">{anyFilter ? 'No leads match these filters. Try clearing them.' : 'New leads appear here as students register for the courses you offer. Leads are listed only for courses that have a lead price.'}</p>
        {totalAvailable > 0 && counts[tab] === 0 ? <p className="muted">Other tabs have {totalAvailable} lead{totalAvailable === 1 ? '' : 's'} available.</p> : null}
      </div>}

    {pages > 1 ? <div className="cpl-pager">
      <button type="button" className="cpn-btn small ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Newer</button>
      <span className="muted small">Page {page} of {pages}</span>
      <button type="button" className="cpn-btn small ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Older →</button>
    </div> : null}

    {confirm ? <ConfirmUnlock price={confirm.final_price} balance={balance} busy={busy} onClose={() => !busy && setConfirm(null)} onConfirm={() => void doUnlock(confirm)} /> : null}
    <p className="muted small cpl-foot-note">Contact details stay hidden until you unlock a lead. <Link href={BUY_CREDITS_HREF}>Buy credits</Link></p>
  </div>;
}
