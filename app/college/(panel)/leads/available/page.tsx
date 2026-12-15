import type { Metadata } from 'next';
import AvailableLeads from '../../../../../components/college-panel/leads/AvailableLeads';
import { getLeadsDashboard, getPanelContext } from '../../../../../lib/college-panel';
import { LEAD_TABS, type LeadTab } from '../../../../../lib/college-leads-types';

export const metadata: Metadata = { title: 'Available Leads', robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ctx = (await getPanelContext())!;
  const dash = await getLeadsDashboard(ctx.college.id);
  const tabRaw = typeof sp.tab === 'string' ? sp.tab : 'self';
  const tab: LeadTab = (LEAD_TABS as string[]).includes(tabRaw) ? (tabRaw as LeadTab) : 'self';
  const leadId = typeof sp.lead === 'string' && /^\d{1,12}$/.test(sp.lead) ? Number(sp.lead) : null;
  return <>
    <div className="cpn-head"><div>
      <h1>Available Leads</h1>
      <p>Students interested in the courses {ctx.college.name} offers. Contact details are hidden until you unlock a lead with credits.</p>
    </div></div>
    <AvailableLeads
      instituteId={ctx.college.id}
      initialTab={tab}
      highlightId={leadId}
      initialBalance={dash.ok ? dash.data.wallet.balance : 0}
      filterOptions={dash.ok && dash.data.filter_options ? dash.data.filter_options : { courses: [], states: [], cities: [] }}
    />
  </>;
}
