import Link from 'next/link';
import { redirect } from 'next/navigation';
import PanelNav, { CollegeSwitch, PanelSide, SignOut, WalletChip } from '../../../components/college-panel/PanelNav';
import WelcomeBonusPopup from '../../../components/college-panel/leads/WelcomeBonusPopup';
import LowBalanceNotice from '../../../components/college-panel/leads/LowBalanceNotice';
import { getLeadsDashboard, getPanelContext, panelFetch } from '../../../lib/college-panel';
import { instituteLogoUrl } from '../../../lib/api';

export const dynamic = 'force-dynamic';

type Overview = { data: { sections: Array<{ key: string; label: string; pending: number }> } };

export default async function CollegePanelLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getPanelContext();
  if (!ctx) redirect('/college/login');
  const [overview, support, dash] = await Promise.all([
    panelFetch<Overview>(`/institutes/${ctx.college.id}/overview`),
    panelFetch<{ data: { unread: number } }>(`/institutes/${ctx.college.id}/support/unread`),
    getLeadsDashboard(ctx.college.id)
  ]);
  // Lead marketplace (Phase 3): only for colleges with an approved claim + wallet; otherwise no Leads menu.
  const wallet = dash.ok ? dash.data.wallet : null;
  const leads = dash.ok ? { balance: dash.data.wallet.balance, available: Object.values(dash.data.available_by_tab).reduce((a, b) => a + Number(b || 0), 0) } : null;
  const showWelcome = Boolean(wallet && wallet.welcome_bonus_amount > 0 && !wallet.welcome_popup_seen_at);
  const pending = Object.fromEntries((overview.body?.data.sections || []).map((s) => [s.key, s.pending]));
  const logo = instituteLogoUrl(ctx.college.logo);
  return <main className="cpn-page"><div className="wrap">
    <div className="cpn-shell">
      <PanelSide alerts={Number(support.body?.data.unread || 0)}>
        <div className="cpn-side-college">
          {logo ? <img src={logo} alt="" width={40} height={40} /> : null}
          <div><strong>{ctx.college.name}</strong><small>{[ctx.college.city, ctx.college.state].filter(Boolean).join(', ')}</small></div>
        </div>
        <WalletChip leads={leads} />
        <PanelNav pending={pending} instituteId={ctx.college.id} supportUnread={Number(support.body?.data.unread || 0)} leads={leads} />
        <div className="cpn-side-foot">
          {ctx.college.slug && ctx.college.isPublished ? <Link href={`/colleges/${ctx.college.slug}`} target="_blank">View public profile ↗</Link> : null}
          <CollegeSwitch colleges={ctx.colleges.map((c) => ({ id: c.id, name: c.name }))} current={ctx.college.id} />
          <span>Signed in as {ctx.user.email}</span>
          <SignOut />
        </div>
      </PanelSide>
      <div className="cpn-main">
        {wallet && (wallet.low_balance || wallet.is_frozen) ? <LowBalanceNotice balance={wallet.balance} threshold={wallet.low_balance_threshold} frozen={wallet.is_frozen} /> : null}
        {children}
      </div>
      {showWelcome && wallet ? <WelcomeBonusPopup instituteId={ctx.college.id} amount={wallet.welcome_bonus_amount} /> : null}
    </div>
  </div></main>;
}
