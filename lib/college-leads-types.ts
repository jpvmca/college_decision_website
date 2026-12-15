/** College panel lead marketplace types + helpers (Phase 3). Shared by server pages and client components. */
export type LeadTab = 'self' | 'city' | 'state' | 'pan_india';
export const LEAD_TABS: LeadTab[] = ['self', 'city', 'state', 'pan_india'];
export const TAB_LABEL: Record<LeadTab, string> = { self: 'Self', city: 'City', state: 'State', pan_india: 'Pan India' };
export const TAB_HINT: Record<LeadTab, string> = {
  self: 'Students who applied to your college.',
  city: 'Students from your city.',
  state: 'Students from your state (other cities).',
  pan_india: 'Students from other states.'
};
export type TabCounts = Record<LeadTab, number>;
export type Ref = { id: number; name: string | null } | null;

export type MaskedLead = {
  id: number; tab: LeadTab; name: string; course: { id: number; name: string | null }; city: Ref; state: Ref;
  exam_name: string | null; exam_score: string | null; created_at: string; is_verified: boolean; verified_label: string;
  phone_masked: string | null; email_masked: string | null; base_price: number; final_price: number;
  offer: { id: number; discount_percent: number; name?: string | null } | null;
  /** Phase 5B: price before the offer (after the verified rule); final_price is what an unlock charges now. */
  original_price?: number;
};

export const CRM_STATUSES = ['new', 'called', 'interested', 'applied', 'admitted', 'not_interested'] as const;
export type CrmStatus = (typeof CRM_STATUSES)[number];
export const CRM_LABEL: Record<CrmStatus, string> = { new: 'New', called: 'Called', interested: 'Interested', applied: 'Applied', admitted: 'Admitted', not_interested: 'Not interested' };

export type UnlockedLead = {
  unlock_id: number; id: number; tab: LeadTab; name: string | null; mobile: string | null; email: string | null;
  is_verified: boolean; verified_label: string; course: { id: number; name: string | null }; city: Ref; state: Ref;
  exam_name: string | null; exam_score: string | null; lead_created_at: string; unlocked_at: string;
  price: { base_price: number; is_verified: boolean; unverified_percent: number; offer_id: number | null; offer_name?: string | null; offer_discount_percent: number; min_lead_price: number; final_price: number };
  crm: { status: CrmStatus; notes: string | null; follow_up_date: string | null };
  is_refunded: boolean;
  /** Phase 4 (#34-#39): refund request state. */
  refunded_at?: string | null;
  refund_id?: number | null;
  refund_status?: RefundStatus | null;
  refund_reason?: RefundReason | null;
  refund_college_note?: string | null;
  refund_admin_note?: string | null;
  refund_amount?: number | null;
  refund_requested_at?: string | null;
  refund_reviewed_at?: string | null;
  refund_window_expires_at?: string | null;
  can_request_refund?: boolean;
};

/** "Report invalid lead" reasons (exact UI copy, #35). */
export const REFUND_REASONS = ['fake_lead', 'test_lead', 'wrong_number', 'duplicate', 'other'] as const;
export type RefundReason = (typeof REFUND_REASONS)[number];
export const REFUND_REASON_LABEL: Record<RefundReason, string> = { fake_lead: 'Fake lead', test_lead: 'Test lead', wrong_number: 'Wrong number', duplicate: 'Duplicate', other: 'Other' };
export type RefundStatus = 'pending' | 'approved' | 'rejected';
export type RefundNotice = { refund_id: number; unlock_id: number; lead_id: number; status: 'approved' | 'rejected'; reason: RefundReason; admin_note: string | null; refund_amount: number | null; reviewed_at: string; student_name: string | null; course_name: string | null };

export type FilterOptions = { courses: Array<{ id: number; name: string }>; states: Array<{ id: number; name: string }>; cities: Array<{ id: number; name: string; state_id: number | null }> };

export type LeadsDashboard = {
  wallet: { balance: number; is_frozen: boolean; welcome_popup_seen_at: string | null; welcome_bonus_amount: number; low_balance: boolean; low_balance_threshold: number };
  month_spend: number; month_unlocks: number; unlocked_total: number; unlocked_by_tab: TabCounts; available_by_tab: TabCounts;
  verified_unlocks: number; unverified_unlocks: number; refunded_count: number;
  refund_pending_count?: number; refund_notices?: RefundNotice[];
  active_offer: { id: number; discount_percent: number; name?: string; lead_types?: string[]; starts_at?: string | null; ends_at?: string | null } | null;
  recent_unlocks: UnlockedLead[];
  filter_options?: FilterOptions;
};

/** Error codes from requireLeadAccess that mean "the marketplace is not open for this college yet". */
export const LEADS_BLOCKED_CODES = ['LEADS_NOT_ENABLED', 'NO_WALLET'];

export const credits = (n: number | null | undefined) => `${Number(n || 0).toLocaleString('en-IN')}`;

/** "5 min ago", "3 h ago", "2 days ago" (lead age, #80). */
export function leadAge(value: string | null | undefined, now = Date.now()) {
  if (!value) return '';
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return '';
  const min = Math.max(0, Math.round((now - t) / 60000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 60) return `${d} day${d === 1 ? '' : 's'} ago`;
  const mo = Math.round(d / 30);
  return `${mo} months ago`;
}

export function telHref(mobile: string | null) {
  if (!mobile) return null;
  const digits = mobile.replace(/[^\d+]/g, '');
  return `tel:${/^\d{10}$/.test(digits) ? `+91${digits}` : digits}`;
}

export function whatsappHref(mobile: string | null) {
  if (!mobile) return null;
  const digits = mobile.replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
}

export const place = (city: Ref, state: Ref) => [city?.name, state?.name].filter(Boolean).join(', ') || 'Location not shared';
