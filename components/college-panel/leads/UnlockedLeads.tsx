'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { formatIst } from '../../../lib/college-panel-types';
import {
  CRM_LABEL, CRM_STATUSES, LEADS_BLOCKED_CODES, credits, place,
  type CrmStatus, type FilterOptions, type UnlockedLead
} from '../../../lib/college-leads-types';
import { ContactButtons, CrmEditor, TabBadge, Toasts, VerifiedBadge, useToasts, type CrmValue } from './LeadsUi';
import { LeadApiError, leadsApi, leadsBase, qs } from './leads-client';
import { RefundStatusBlock, ReportInvalidLeadModal } from './RefundReport';
import type { RefundReason } from '../../../lib/college-leads-types';

type Filters = { course_id: string; from: string; to: string; crm_status: '' | CrmStatus; verified: 'all' | 'verified' | 'unverified' };
const EMPTY: Filters = { course_id: '', from: '', to: '', crm_status: '', verified: 'all' };
const PER_PAGE = 20;
type ListResponse = { data: UnlockedLead[]; meta: { total: number }; wallet_balance: number };

/** #81 Unlocked Leads CRM: newest unlock first (#6), full contact, status / notes / follow-up date saved to the server. */
export default function UnlockedLeads({ instituteId, filterOptions }: { instituteId: number; filterOptions: FilterOptions }) {
  const base = leadsBase(instituteId);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<UnlockedLead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ text: string; blocked: boolean } | null>(null);
  const { toasts, push, dismiss } = useToasts();
  const seq = useRef(0);
  const [reporting, setReporting] = useState<UnlockedLead | null>(null);

  const load = useCallback(async () => {
    const my = ++seq.current;
    setLoading(true);
    try {
      const res = await leadsApi<ListResponse>(`${base}/unlocked${qs({ ...filters, page, per_page: PER_PAGE })}`);
      if (my !== seq.current) return;
      setRows(res.data); setTotal(res.meta.total); setError(null);
    } catch (e) {
      if (my !== seq.current) return;
      setError({ text: e instanceof Error ? e.message : 'Could not load leads.', blocked: e instanceof LeadApiError && LEADS_BLOCKED_CODES.includes(e.code || '') });
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [base, filters, page]);
  useEffect(() => { void load(); }, [load]);

  const save = async (row: UnlockedLead, v: CrmValue) => {
    const res = await leadsApi<{ data: { lead: UnlockedLead | null } }>(`${base}/unlocked/${row.unlock_id}`, {
      method: 'PATCH', body: { crm_status: v.status, crm_notes: v.notes, follow_up_date: v.follow_up_date }
    });
    const updated = res.data.lead;
    if (updated) setRows((list) => list.map((r) => (r.unlock_id === row.unlock_id ? updated : r)));
    push('Lead updated.', 'ok');
  };

  /** #34-#36 Report invalid lead -> refund request (one per unlock, within the refund window). */
  const report = async (row: UnlockedLead, reason: RefundReason, note: string) => {
    try {
      const res = await leadsApi<{ data: { lead: UnlockedLead | null }; message?: string }>(`${base}/unlocked/${row.unlock_id}/refund-request`, {
        method: 'POST', body: { reason, college_note: note || null }
      });
      const updated = res.data.lead;
      if (updated) setRows((list) => list.map((r) => (r.unlock_id === row.unlock_id ? updated : r)));
      setReporting(null);
      push('Refund requested. Our team will review it.', 'ok');
    } catch (e) {
      if (e instanceof LeadApiError && (e.code === 'REFUND_ALREADY_REQUESTED' || e.code === 'REFUND_WINDOW_CLOSED' || e.code === 'ALREADY_REFUNDED')) {
        setReporting(null); push(e.message, 'warn'); void load(); return;
      }
      throw e;
    }
  };

  const setFilter = (patch: Partial<Filters>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const anyFilter = JSON.stringify(filters) !== JSON.stringify(EMPTY);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  if (error?.blocked) return <div className="cpn-card"><h2>Leads are not open for your college yet</h2><p className="muted">{error.text}</p></div>;

  return <div className="cpl-unlocked">
    <Toasts toasts={toasts} dismiss={dismiss} />
    <div className="cpl-filters" aria-label="Filters">
      <label>Course
        <select value={filters.course_id} onChange={(e) => setFilter({ course_id: e.target.value })}>
          <option value="">All courses</option>
          {filterOptions.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Unlocked from<input type="date" value={filters.from} onChange={(e) => setFilter({ from: e.target.value })} /></label>
      <label>To<input type="date" value={filters.to} onChange={(e) => setFilter({ to: e.target.value })} /></label>
      <label>Status
        <select value={filters.crm_status} onChange={(e) => setFilter({ crm_status: e.target.value as Filters['crm_status'] })}>
          <option value="">All statuses</option>
          {CRM_STATUSES.map((s) => <option key={s} value={s}>{CRM_LABEL[s]}</option>)}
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
        {anyFilter ? <button type="button" className="cpn-btn small ghost" onClick={() => { setFilters(EMPTY); setPage(1); }}>Clear</button> : null}
        <button type="button" className="cpn-btn small ghost" onClick={() => void load()}><RefreshCw size={14} aria-hidden="true" /> Refresh</button>
      </div>
    </div>
    {error ? <div className="cpn-alert err">{error.text}</div> : null}
    <p className="muted small">{total} unlocked lead{total === 1 ? '' : 's'} · newest unlock first</p>

    {loading ? <div className="cpl-list">{[0, 1].map((i) => <div key={i} className="cpl-card skeleton" aria-hidden="true" />)}</div>
      : rows.length ? <div className="cpl-list">
        {rows.map((r) => <article key={r.unlock_id} className={`cpl-card cpl-unlocked-card${r.is_refunded ? ' refunded' : ''}`}>
          <div className="cpl-card-top">
            <div>
              <h3>{r.name || 'Student'}</h3>
              <div className="cpl-card-badges">
                <TabBadge tab={r.tab} /><VerifiedBadge verified={r.is_verified} />
                {r.is_refunded ? <span className="cpl-badge refunded">Refunded</span> : r.refund_status === 'pending' ? <span className="cpl-badge pending">Refund requested</span> : r.refund_status === 'rejected' ? <span className="cpl-badge rejected">Refund rejected</span> : null}
              </div>
            </div>
            <div className="cpl-unlock-meta">
              <span className="cpl-price"><strong>{credits(r.price.final_price)}</strong> <small>credits</small></span>
              <small className="muted">Unlocked {formatIst(r.unlocked_at)}</small>
            </div>
          </div>
          <dl className="cpl-facts">
            <div><dt>Phone</dt><dd>{r.mobile || '—'}</dd></div>
            <div><dt>Email</dt><dd className="cpl-break">{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : '—'}</dd></div>
            <div><dt>Course</dt><dd>{r.course.name || '—'}</dd></div>
            <div><dt>Location</dt><dd>{place(r.city, r.state)}</dd></div>
            {r.exam_name || r.exam_score ? <div><dt>Exam &amp; score</dt><dd>{[r.exam_name, r.exam_score].filter(Boolean).join(' · ')}</dd></div> : null}
            <div><dt>Price snapshot</dt><dd>{credits(r.price.base_price)} base · {r.price.is_verified ? 'verified 100%' : `unverified ${r.price.unverified_percent}%`}{r.price.offer_discount_percent ? ` · offer −${r.price.offer_discount_percent}%` : ''} → {credits(r.price.final_price)}</dd></div>
          </dl>
          <div className="cpl-card-actions"><ContactButtons mobile={r.mobile} /><RefundStatusBlock lead={r} onReport={() => setReporting(r)} /></div>
          <CrmEditor idPrefix={`u${r.unlock_id}`} value={r.crm} onSave={(v) => save(r, v)} key={`${r.unlock_id}-${r.crm.status}-${r.crm.follow_up_date}-${r.crm.notes?.length ?? 0}`} />
        </article>)}
      </div>
      : <div className="cpn-card cpl-empty">
        <h2>{anyFilter ? 'No unlocked leads match these filters' : 'No unlocked leads yet'}</h2>
        <p className="muted">Leads you unlock from <Link href="/college/leads/available">Available Leads</Link> appear here with the full phone and email, so you can call, WhatsApp and track them.</p>
      </div>}

    {reporting ? <ReportInvalidLeadModal lead={reporting} onClose={() => setReporting(null)} onSubmit={(reason, note) => report(reporting, reason, note)} /> : null}

    {pages > 1 ? <div className="cpl-pager">
      <button type="button" className="cpn-btn small ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Newer</button>
      <span className="muted small">Page {page} of {pages}</span>
      <button type="button" className="cpn-btn small ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Older →</button>
    </div> : null}
  </div>;
}
